import list from '../../data/confirmations.json';
import type { Catalog, ProgressState } from './types';
import { HISTORY_LIMIT, now } from './progress';
import { defaultGroupOrder } from './stats';

/** Confirmations données par le joueur après l’import initial. Appliquées une seule fois, jamais en régression. */
export interface Confirmation { id: string; date: string; note: string; done: string[]; notes?: Record<string, string> }
export const CONFIRMATIONS = list as Confirmation[];

export function applyConfirmations(state: ProgressState, cat: Catalog, items: Confirmation[] = CONFIRMATIONS): ProgressState {
  const applied = new Set(state.appliedConfirmations ?? []);
  let s = state;
  for (const c of items) {
    if (applied.has(c.id)) continue;
    const missions = { ...s.missions };
    const history = [...s.history];
    for (const id of c.done) {
      const m = cat.byId[id];
      const p = missions[id];
      if (!m || !p || p.status === 'done') continue;
      const subs: Record<string, boolean> = { ...p.subs };
      for (const sub of m.sub) subs[sub.id] = true;
      missions[id] = { ...p, status: 'done', subs, updatedAt: now() };
      history.unshift({ t: now(), id, label: m.title, action: 'Confirmé par toi → Terminée' });
    }
    for (const [id, text] of Object.entries(c.notes ?? {})) {
      const p = missions[id];
      if (!p || p.note?.includes(text)) continue;
      missions[id] = { ...p, note: p.note ? `${p.note}\n${text}` : text };
    }
    applied.add(c.id);
    s = { ...s, missions, history: history.slice(0, HISTORY_LIMIT), appliedConfirmations: [...applied], updatedAt: now() };
  }
  return s;
}

/** Applique une seule fois le nouvel ordre par importance aux sauvegardes existantes (l’utilisateur peut ensuite réorganiser). */
export function applyImportanceOrder(state: ProgressState, cat: Catalog): ProgressState {
  const key = 'order-importance-v1';
  if (state.appliedConfirmations?.includes(key)) return state;
  return { ...state, groupOrder: defaultGroupOrder(cat), appliedConfirmations: [...(state.appliedConfirmations ?? []), key] };
}
