import type { Catalog, ProgressState } from '../domain/types';
import { initialProgress, reconcile } from '../domain/progress';
import { migrate } from '../domain/importExport';
import { applyConfirmations, applyImportanceOrder } from '../domain/confirmations';

/** Stockage clé/valeur minimal : localStorage dans l’app, mémoire dans les tests. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export const KEY = 'carnet-vi:progress:v2';
export const BACKUP_KEY = 'carnet-vi:progress:v2:backup';
export const LEGACY_KEYS = ['carnet-vi:progress', 'carnet:chapitre2', 'carnet-progress'];

export class MemoryKV implements KV {
  data = new Map<string, string>();
  failWrites = false;
  get(k: string) { return this.data.has(k) ? this.data.get(k)! : null; }
  set(k: string, v: string) { if (this.failWrites) throw new Error('QuotaExceededError'); this.data.set(k, v); }
  remove(k: string) { this.data.delete(k); }
}

export function browserKV(): KV | null {
  try {
    const ls = globalThis.localStorage;
    const probe = '__carnet_probe__';
    ls.setItem(probe, '1'); ls.removeItem(probe);
    return { get: (k) => ls.getItem(k), set: (k, v) => ls.setItem(k, v), remove: (k) => ls.removeItem(k) };
  } catch {
    return null;
  }
}

export type LoadOrigin = 'fresh' | 'stored' | 'backup' | 'migrated';
export interface LoadResult { state: ProgressState; origin: LoadOrigin; warning?: string }

/**
 * Charge la progression. Le statut initial du catalogue n’est utilisé qu’au premier lancement.
 * Si la sauvegarde principale est illisible, la copie de secours est utilisée.
 */
export function loadProgress(kv: KV | null, cat: Catalog): LoadResult {
  const r = loadRaw(kv, cat);
  return { ...r, state: applyImportanceOrder(applyConfirmations(r.state, cat), cat) };
}

function loadRaw(kv: KV | null, cat: Catalog): LoadResult {
  if (!kv) return { state: initialProgress(cat), origin: 'fresh', warning: 'Stockage local indisponible : la progression ne sera pas conservée. Exporte régulièrement ton JSON.' };
  const tryParse = (key: string) => {
    const txt = kv.get(key);
    if (!txt) return null;
    return migrate(JSON.parse(txt), cat);
  };
  try {
    const st = tryParse(KEY);
    if (st) return { state: reconcile(st, cat), origin: 'stored' };
  } catch {
    try {
      const b = tryParse(BACKUP_KEY);
      if (b) return { state: reconcile(b, cat), origin: 'backup', warning: 'La sauvegarde principale était illisible : la copie de secours a été restaurée.' };
    } catch { /* continue */ }
    return { state: initialProgress(cat), origin: 'fresh', warning: 'Sauvegarde illisible : progression réinitialisée depuis le catalogue. Importe un export JSON si tu en as un.' };
  }
  for (const k of LEGACY_KEYS) {
    try {
      const st = tryParse(k);
      if (st) return { state: st, origin: 'migrated', warning: 'Ancienne sauvegarde du carnet détectée et migrée.' };
    } catch { /* ignore */ }
  }
  return { state: initialProgress(cat), origin: 'fresh' };
}

/** Écrit la progression ; la version précédente devient la copie de secours. Retourne une erreur lisible. */
export function saveProgress(kv: KV | null, state: ProgressState): string | null {
  if (!kv) return 'Stockage local indisponible.';
  try {
    const prev = kv.get(KEY);
    const next = JSON.stringify(state);
    if (prev && prev !== next) kv.set(BACKUP_KEY, prev);
    kv.set(KEY, next);
    return null;
  } catch (e) {
    return `Sauvegarde impossible (${(e as Error).message || 'erreur inconnue'}). Exporte ton JSON pour ne rien perdre.`;
  }
}

export function clearProgress(kv: KV | null) {
  if (!kv) return;
  const cur = kv.get(KEY);
  if (cur) kv.set(BACKUP_KEY, cur); // on garde une dernière copie après réinitialisation
  kv.remove(KEY);
}
