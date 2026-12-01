import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Catalog, ProgressState } from '../domain/types';
import { CATALOG } from '../domain/data';
import { browserKV, loadProgress, saveProgress, clearProgress } from '../storage/storage';
import { initialProgress } from '../domain/progress';
import { chapterView } from '../domain/catalog';
import { applyConfirmations } from '../domain/confirmations';

interface Store {
  /** Vue du chapitre choisi. */
  cat: Catalog;
  /** Catalogue complet (tous chapitres). */
  full: Catalog;
  setChapter: (n: number) => void;
  state: ProgressState;
  update: (fn: (s: ProgressState, cat: Catalog) => ProgressState) => void;
  replace: (s: ProgressState) => void;
  reset: () => void;
  saveError: string | null;
  loadWarning?: string;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('Store absent');
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const kv = useMemo(() => browserKV(), []);
  const first = useMemo(() => loadProgress(kv, CATALOG), [kv]);
  const [state, setState] = useState<ProgressState>(first.state);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastMsg, setToast] = useState<string | null>(null);
  const pending = useRef<ProgressState | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    if (!pending.current) return;
    setSaveError(saveProgress(kv, pending.current));
    pending.current = null;
  }, [kv]);

  useEffect(() => {
    pending.current = state;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 250);
  }, [state, flush]);

  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    // Demande un stockage persistant quand le navigateur le permet (iOS 15.2+ en mode app).
    try { navigator.storage?.persist?.().catch(() => undefined); } catch { /* ignoré */ }
    return () => { window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onHide); };
  }, [flush]);

  const toastTimer = useRef<number | undefined>(undefined);
  const toast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const view = useMemo(() => chapterView(CATALOG, state.settings.chapter), [state.settings.chapter]);
  const store: Store = {
    cat: view,
    full: CATALOG,
    setChapter: (n) => setState((s) => ({ ...s, settings: { ...s.settings, chapter: n } })),
    state,
    update: (fn) => setState((s) => fn(s, CATALOG)),
    replace: (s) => setState(s),
    reset: () => { clearProgress(kv); setState(applyConfirmations(initialProgress(CATALOG), CATALOG)); },
    saveError,
    loadWarning: first.warning,
    toast,
    toastMsg,
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/* ------------------------------------------------------------ routage par hash (#nom simple) */
export type Route = { name: 'accueil' | 'checklist' | 'preparer' | 'plans' | 'bilan' } | { name: 'fiche'; id: string };
export function parseHash(h: string, cat: Catalog, s: ProgressState): Route {
  const x = h.replace(/^#/, '');
  if (x.startsWith('fiche-')) {
    const id = x.slice(6);
    if (cat.byId[id] || s.custom.some((c) => c.id === id)) return { name: 'fiche', id };
  }
  if (x === 'checklist' || x === 'preparer' || x === 'plans' || x === 'bilan') return { name: x };
  if (x === 'coffres') return { name: 'plans' };
  return { name: 'accueil' };
}
export const go = (hash: string) => { if (location.hash !== '#' + hash) location.hash = hash; else window.dispatchEvent(new HashChangeEvent('hashchange')); };
export const openMission = (id: string) => go('fiche-' + id);
