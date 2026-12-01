import { defaultGroupOrder } from './stats';
import type {
  Catalog, CustomMission, DisplayStatus, Mission, MissionProgress, ProgressState, Status,
} from './types';

export const HISTORY_LIMIT = 400;
export const now = () => new Date().toISOString();

const freshMission = (m: Mission): MissionProgress => ({ status: m.status, subs: {}, prep: {} });

/** Premier lancement : seuls les statuts du catalogue sont repris. */
export function initialProgress(cat: Catalog, at = now()): ProgressState {
  const missions: Record<string, MissionProgress> = {};
  for (const m of cat.missions) missions[m.id] = freshMission(m);
  return {
    app: 'carnet-vi',
    schema: 2,
    catalogVersion: cat.version,
    createdAt: at,
    updatedAt: at,
    missions,
    custom: [],
    groupOrder: defaultGroupOrder(cat),
    collapsed: {},
    settings: { includeOptional: false, spoilers: false, chapter: 2, noSpoil: true, onboarded: false },
    history: [],
  };
}

/**
 * Mise à jour du catalogue : ajoute uniquement les nouvelles fiches/groupes,
 * sans jamais toucher aux validations existantes.
 */
export function reconcile(state: ProgressState, cat: Catalog): ProgressState {
  let changed = false;
  const missions = { ...state.missions };
  for (const m of cat.missions) {
    if (!missions[m.id]) { missions[m.id] = freshMission(m); changed = true; }
  }
  const order = state.groupOrder.filter((g) => cat.groups.some((x) => x.id === g));
  for (const g of cat.groups) if (!order.includes(g.id)) { order.push(g.id); changed = true; }
  if (order.length !== state.groupOrder.length) changed = true;
  if (!changed && state.catalogVersion === cat.version) return state;
  return { ...state, missions, groupOrder: order, catalogVersion: cat.version };
}

/* ------------------------------------------------------------ dérivés */

export function subsOf(cat: Catalog, state: ProgressState, id: string): { id: string; label: string }[] {
  const m = cat.byId[id];
  if (m) return m.sub;
  return state.custom.find((c) => c.id === id)?.sub ?? [];
}

export function checkedCount(cat: Catalog, state: ProgressState, id: string): number {
  const p = state.missions[id];
  if (!p) return 0;
  return subsOf(cat, state, id).filter((s) => p.subs[s.id]).length;
}

export function displayStatus(cat: Catalog, state: ProgressState, id: string): DisplayStatus {
  const p = state.missions[id];
  if (!p) return 'todo';
  if (p.status === 'todo' && checkedCount(cat, state, id) > 0) return 'progress';
  return p.status;
}

/* ------------------------------------------------------------ actions */

function touch(state: ProgressState, id: string, mp: MissionProgress, action: string, label: string): ProgressState {
  const t = now();
  const history = [{ t, id, label, action }, ...state.history].slice(0, HISTORY_LIMIT);
  return { ...state, updatedAt: t, missions: { ...state.missions, [id]: { ...mp, updatedAt: t } }, history };
}

function titleOf(cat: Catalog, state: ProgressState, id: string) {
  return cat.byId[id]?.title ?? state.custom.find((c) => c.id === id)?.title ?? id;
}

export function setStatus(cat: Catalog, state: ProgressState, id: string, status: Status): ProgressState {
  const p = state.missions[id];
  if (!p || p.status === status) return state;
  const subs = subsOf(cat, state, id);
  // Valider une fiche à sous-objectifs passe par checkAllSubs (action explicite).
  if (status === 'done' && subs.length > 0 && checkedCount(cat, state, id) < subs.length) {
    return checkAllSubs(cat, state, id, true);
  }
  // La mise en attente / à vérifier ne touche jamais aux coches partielles.
  return touch(state, id, { ...p, status }, `Statut → ${STATUS_LABEL[status]}`, titleOf(cat, state, id));
}

export function toggleSub(cat: Catalog, state: ProgressState, id: string, subId: string): ProgressState {
  const p = state.missions[id];
  const subs = subsOf(cat, state, id);
  if (!p || !subs.some((s) => s.id === subId)) return state;
  const next = { ...p.subs, [subId]: !p.subs[subId] };
  if (!next[subId]) delete next[subId];
  const all = subs.every((s) => next[s.id]);
  let status: Status = p.status;
  if (all) status = 'done';
  else if (p.status === 'done') status = 'todo'; // devient « en cours » via displayStatus
  const label = subs.find((s) => s.id === subId)!.label;
  return touch(state, id, { ...p, subs: next, status }, `${next[subId] ? 'Coché' : 'Décoché'} : ${label}`, titleOf(cat, state, id));
}

export function checkAllSubs(cat: Catalog, state: ProgressState, id: string, value: boolean): ProgressState {
  const p = state.missions[id];
  if (!p) return state;
  const subs: Record<string, boolean> = {};
  if (value) for (const s of subsOf(cat, state, id)) subs[s.id] = true;
  const status: Status = value ? 'done' : p.status === 'done' ? 'todo' : p.status;
  return touch(state, id, { ...p, subs, status }, value ? 'Tout coché' : 'Tout décoché', titleOf(cat, state, id));
}

/** Case principale de la checklist. */
export function toggleDone(cat: Catalog, state: ProgressState, id: string): ProgressState {
  const p = state.missions[id];
  if (!p) return state;
  const hasSubs = subsOf(cat, state, id).length > 0;
  if (p.status === 'done') {
    return hasSubs ? checkAllSubs(cat, state, id, false) : setStatus(cat, state, id, 'todo');
  }
  return hasSubs ? checkAllSubs(cat, state, id, true) : setStatus(cat, state, id, 'done');
}

export function togglePrep(state: ProgressState, id: string, itemId: string): ProgressState {
  const p = state.missions[id];
  if (!p) return state;
  const prep = { ...p.prep, [itemId]: !p.prep[itemId] };
  if (!prep[itemId]) delete prep[itemId];
  return { ...state, updatedAt: now(), missions: { ...state.missions, [id]: { ...p, prep } } };
}

export function setNote(state: ProgressState, id: string, note: string): ProgressState {
  const p = state.missions[id];
  if (!p) return state;
  return { ...state, updatedAt: now(), missions: { ...state.missions, [id]: { ...p, note: note || undefined } } };
}

export function togglePin(state: ProgressState, id: string): ProgressState {
  const p = state.missions[id];
  if (!p) return state;
  return { ...state, updatedAt: now(), missions: { ...state.missions, [id]: { ...p, pinned: !p.pinned || undefined } } };
}

export function addCustom(state: ProgressState, title: string, group: string, subs: string[], note?: string): ProgressState {
  const id = `perso-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const c: CustomMission = {
    id, title: title.trim(), group, note, status: 'todo', createdAt: now(),
    sub: subs.filter((s) => s.trim()).map((label, i) => ({ id: `${id}:s${i + 1}`, label: label.trim() })),
  };
  return {
    ...state,
    custom: [...state.custom, c],
    missions: { ...state.missions, [id]: { status: 'todo', subs: {}, prep: {}, note } },
    updatedAt: now(),
    history: [{ t: now(), id, label: c.title, action: 'Fiche personnelle ajoutée' }, ...state.history].slice(0, HISTORY_LIMIT),
  };
}

export function removeCustom(state: ProgressState, id: string): ProgressState {
  if (!id.startsWith('perso-')) return state; // le catalogue n’est jamais modifié
  const missions = { ...state.missions };
  delete missions[id];
  return { ...state, custom: state.custom.filter((c) => c.id !== id), missions, updatedAt: now() };
}

export const STATUS_LABEL: Record<DisplayStatus, string> = {
  todo: 'À faire', progress: 'En cours', done: 'Terminée', wait: 'En attente', verify: 'À vérifier',
};
export const PRIORITY_LABEL = { urgent: 'Urgent', important: 'Important', reward: 'Récompense', optional: 'Facultatif' } as const;

/** Coche / décoche un coffre ouvert (indépendant des missions). */
export function toggleSafe(state: ProgressState, safeId: string): ProgressState {
  const cur = { ...(state.safesOpened ?? {}) };
  if (cur[safeId]) delete cur[safeId]; else cur[safeId] = true;
  return { ...state, updatedAt: now(), safesOpened: cur };
}
