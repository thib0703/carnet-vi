import type { Catalog, MissionProgress, ProgressState, Status } from './types';
import { STATUS_LABEL, displayStatus, initialProgress, now, reconcile, HISTORY_LIMIT } from './progress';
import { SAFES } from './safes';
import { computeStats, departureReport, nextStory, rankNext } from './stats';

const STATUSES: Status[] = ['todo', 'done', 'wait', 'verify'];
const isStatus = (x: unknown): x is Status => typeof x === 'string' && (STATUSES as string[]).includes(x);
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

export interface ExportDoc { app: 'carnet-vi'; kind: 'progress-export'; exportedAt: string; progress: ProgressState }

export function exportJson(state: ProgressState): string {
  const doc: ExportDoc = { app: 'carnet-vi', kind: 'progress-export', exportedAt: now(), progress: state };
  return JSON.stringify(doc, null, 2);
}

/* ------------------------------------------------------------ migration */

/**
 * Migre un état persistant vers le schéma 2.
 * Schéma « 1 » = ancien carnet stockant un objet { id: status } et des sous-objectifs par index.
 */
export function migrate(raw: unknown, cat: Catalog): ProgressState {
  if (!isObj(raw)) throw new Error('Format de sauvegarde inconnu.');
  if (raw.app === 'carnet-vi' && raw.schema === 2) return sanitize(raw as unknown as ProgressState, cat);
  const parsed = parseLegacy(raw, cat);
  if (!parsed) throw new Error('Format de sauvegarde inconnu.');
  const base = initialProgress(cat);
  return applyImport(cat, base, parsed, 'replace').state;
}

/** Nettoie un état schéma 2 : statuts invalides, sous-objectifs inconnus, champs manquants. */
export function sanitize(st: ProgressState, cat: Catalog): ProgressState {
  if (!isObj(st.missions)) throw new Error('Sauvegarde corrompue : missions absentes.');
  const missions: Record<string, MissionProgress> = {};
  const custom = Array.isArray(st.custom) ? st.custom.filter((c) => isObj(c) && typeof c.id === 'string' && c.id.startsWith('perso-')) : [];
  const known = new Set([...cat.missions.map((m) => m.id), ...custom.map((c) => c.id)]);
  for (const [id, p] of Object.entries(st.missions)) {
    if (!known.has(id) || !isObj(p)) continue;
    const subs: Record<string, boolean> = {};
    if (isObj(p.subs)) for (const [k, v] of Object.entries(p.subs)) if (v === true && k.startsWith(id + ':')) subs[k] = true;
    const prep: Record<string, boolean> = {};
    if (isObj(p.prep)) for (const [k, v] of Object.entries(p.prep)) if (v === true) prep[k] = true;
    missions[id] = {
      status: isStatus(p.status) ? p.status : 'todo',
      subs, prep,
      note: typeof p.note === 'string' ? p.note.slice(0, 5000) : undefined,
      pinned: p.pinned === true || undefined,
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : undefined,
    };
  }
  const base = initialProgress(cat);
  const merged: ProgressState = {
    ...base,
    createdAt: typeof st.createdAt === 'string' ? st.createdAt : base.createdAt,
    updatedAt: typeof st.updatedAt === 'string' ? st.updatedAt : base.updatedAt,
    catalogVersion: typeof st.catalogVersion === 'string' ? st.catalogVersion : base.catalogVersion,
    missions: { ...base.missions, ...missions },
    custom,
    groupOrder: Array.isArray(st.groupOrder) ? st.groupOrder.filter((g) => typeof g === 'string') : base.groupOrder,
    collapsed: isObj(st.collapsed) ? (st.collapsed as Record<string, boolean>) : {},
    settings: {
      includeOptional: !!st.settings?.includeOptional,
      spoilers: !!st.settings?.spoilers,
      chapter: typeof st.settings?.chapter === 'number' && cat.chapters.includes(st.settings.chapter) ? st.settings.chapter : 2,
      noSpoil: st.settings?.noSpoil !== false,
      onboarded: !!st.settings?.onboarded,
      missionsView: st.settings?.missionsView === 'category' ? 'category' : 'contact',
    },
    lastViewed: typeof st.lastViewed === 'string' ? st.lastViewed : undefined,
    saveSlot: typeof st.saveSlot === 'string' ? st.saveSlot : undefined,
    generalNotes: typeof st.generalNotes === 'string' ? st.generalNotes : undefined,
    appliedConfirmations: Array.isArray(st.appliedConfirmations) ? st.appliedConfirmations.filter((x) => typeof x === 'string') : undefined,
    safesOpened: cleanSafes(st.safesOpened),
    history: Array.isArray(st.history) ? st.history.filter(isObj).slice(0, HISTORY_LIMIT) as ProgressState['history'] : [],
  };
  return reconcile(merged, cat);
}

const SAFE_IDS = new Set(SAFES.map((x) => x.id));
function cleanSafes(x: unknown): Record<string, true> | undefined {
  if (!isObj(x)) return undefined;
  const out: Record<string, true> = {};
  for (const [k, v] of Object.entries(x)) if (v === true && SAFE_IDS.has(k)) out[k] = true;
  return Object.keys(out).length ? out : undefined;
}

/* ------------------------------------------------------------ import */

export interface ParsedImport {
  source: 'carnet-vi' | 'legacy-catalog' | 'status-map' | 'done-list';
  statuses: Record<string, Status>;
  subs: Record<string, Record<string, boolean>>;
  notes: Record<string, string>;
  full?: ProgressState;
  unknownIds: string[];
}

/** Reconnaît : export Carnet VI, missions.json / ancien carnet, { statuses|status: {id:statut} }, { done: [ids] }. */
export function parseImport(text: string, cat: Catalog): ParsedImport {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('Fichier illisible : ce n’est pas du JSON valide.'); }
  if (isObj(raw) && raw.app === 'carnet-vi') {
    const p = (raw.kind === 'progress-export' ? raw.progress : raw) as unknown;
    if (!isObj(p) || p.schema !== 2) throw new Error('Export Carnet VI d’une version inconnue.');
    const full = sanitize(p as unknown as ProgressState, cat);
    const statuses: Record<string, Status> = {};
    const subs: Record<string, Record<string, boolean>> = {};
    const notes: Record<string, string> = {};
    for (const [id, mp] of Object.entries(full.missions)) {
      statuses[id] = mp.status; subs[id] = mp.subs; if (mp.note) notes[id] = mp.note;
    }
    return { source: 'carnet-vi', statuses, subs, notes, full, unknownIds: [] };
  }
  const legacy = parseLegacy(raw, cat);
  if (!legacy) throw new Error('Format non reconnu. Formats acceptés : export Carnet VI, missions.json, { "statuses": {…} } ou { "done": [...] }.');
  return legacy;
}

function parseLegacy(raw: unknown, cat: Catalog): ParsedImport | null {
  const statuses: Record<string, Status> = {};
  const subs: Record<string, Record<string, boolean>> = {};
  const notes: Record<string, string> = {};
  const unknown: string[] = [];
  const known = (id: string) => { if (cat.byId[id]) return true; unknown.push(id); return false; };
  const subFromAny = (id: string, v: unknown) => {
    const m = cat.byId[id]; if (!m) return;
    const out: Record<string, boolean> = {};
    if (Array.isArray(v)) v.forEach((b, i) => { if (b === true && m.sub[i]) out[m.sub[i].id] = true; });
    else if (isObj(v)) for (const [k, b] of Object.entries(v)) {
      if (b !== true) continue;
      const byId = m.sub.find((s) => s.id === k || s.id === `${id}:${k}`);
      const byIdx = /^\d+$/.test(k) ? m.sub[Number(k)] : undefined;
      const byLabel = m.sub.find((s) => s.label === k);
      const hit = byId ?? byIdx ?? byLabel; if (hit) out[hit.id] = true;
    }
    if (Object.keys(out).length) subs[id] = out;
  };
  if (isObj(raw) && Array.isArray(raw.missions)) {
    for (const m of raw.missions) {
      if (!isObj(m) || typeof m.id !== 'string' || !known(m.id)) continue;
      if (isStatus(m.status)) statuses[m.id] = m.status;
      if (m.subDone !== undefined) subFromAny(m.id, m.subDone);
      if (typeof m.note === 'string' && m.note) notes[m.id] = m.note;
    }
    if (isObj(raw.subs)) for (const [id, v] of Object.entries(raw.subs)) if (known(id)) subFromAny(id, v);
    return { source: 'legacy-catalog', statuses, subs, notes, unknownIds: unknown };
  }
  const map = isObj(raw) ? (raw.statuses ?? raw.status ?? raw.state) : undefined;
  if (isObj(map)) {
    for (const [id, v] of Object.entries(map)) {
      if (!known(id)) continue;
      if (isStatus(v)) statuses[id] = v;
      else if (v === true) statuses[id] = 'done';
      else if (v === false) statuses[id] = 'todo';
    }
    if (isObj(raw) && isObj(raw.subs)) for (const [id, v] of Object.entries(raw.subs)) if (known(id)) subFromAny(id, v);
    if (isObj(raw) && isObj(raw.notes)) for (const [id, v] of Object.entries(raw.notes)) if (known(id) && typeof v === 'string') notes[id] = v;
    return { source: 'status-map', statuses, subs, notes, unknownIds: unknown };
  }
  if (isObj(raw) && Array.isArray(raw.done)) {
    for (const id of raw.done) if (typeof id === 'string' && known(id)) statuses[id] = 'done';
    return { source: 'done-list', statuses, subs, notes, unknownIds: unknown };
  }
  return null;
}

export interface ImportChange { id: string; title: string; from: string; to: string; regression: boolean }
export interface ImportResult { state: ProgressState; changes: ImportChange[]; regressions: ImportChange[] }

/**
 * mode « merge » : ne retire jamais une validation existante (aucune régression silencieuse).
 * mode « replace » : applique l’import tel quel (à confirmer par l’utilisateur si régressions).
 */
export function applyImport(cat: Catalog, current: ProgressState, imp: ParsedImport, mode: 'merge' | 'replace'): ImportResult {
  let next: ProgressState = mode === 'replace' && imp.full
    ? { ...imp.full, missions: { ...imp.full.missions }, history: current.history }
    : { ...current, missions: { ...current.missions } };
  const changes: ImportChange[] = [];
  const ids = new Set([...Object.keys(imp.statuses), ...Object.keys(imp.subs)]);
  for (const id of ids) {
    const cur = current.missions[id];
    if (!cur) continue;
    const title = cat.byId[id]?.title ?? id;
    const wantStatus = imp.statuses[id] ?? cur.status;
    const wantSubs = imp.subs[id] ?? (mode === 'replace' ? {} : cur.subs);
    const lost = Object.keys(cur.subs).filter((k) => cur.subs[k] && !wantSubs[k]).length;
    const regression = (cur.status === 'done' && wantStatus !== 'done') || lost > 0;
    let status = wantStatus;
    let subs = { ...wantSubs };
    if (mode === 'merge') {
      subs = { ...cur.subs, ...wantSubs };
      if (cur.status === 'done') status = 'done';
    }
    // Cohérence : tous les sous-objectifs cochés => terminée.
    const m = cat.byId[id];
    if (m && m.sub.length && m.sub.every((s) => subs[s.id])) status = 'done';
    const before = `${STATUS_LABEL[cur.status]}${Object.keys(cur.subs).length ? ` (${Object.keys(cur.subs).length} ss-obj.)` : ''}`;
    const after = `${STATUS_LABEL[status]}${Object.keys(subs).length ? ` (${Object.keys(subs).length} ss-obj.)` : ''}`;
    if (before !== after) changes.push({ id, title, from: before, to: after, regression: mode === 'replace' && regression });
    next.missions[id] = { ...(next.missions[id] ?? cur), status, subs };
  }
  for (const [id, note] of Object.entries(imp.notes)) {
    const cur = next.missions[id];
    if (!cur) continue;
    const merged = mode === 'merge' && cur.note && cur.note !== note ? `${cur.note}\n— importé —\n${note}` : note;
    next.missions[id] = { ...cur, note: merged };
  }
  if (mode === 'merge' && imp.full?.safesOpened) next = { ...next, safesOpened: { ...(current.safesOpened ?? {}), ...imp.full.safesOpened } };
  next = { ...next, updatedAt: now(), history: [{ t: now(), id: '-', label: `Import (${imp.source}, ${mode === 'merge' ? 'fusion' : 'remplacement'})`, action: `${changes.length} changement(s)` }, ...current.history].slice(0, HISTORY_LIMIT) };
  return { state: reconcile(next, cat), changes, regressions: changes.filter((c) => c.regression) };
}

/* ------------------------------------------------------------ bilan texte */

export function bilanText(cat: Catalog, s: ProgressState): string {
  const st = computeStats(cat, s);
  const story = nextStory(cat, s);
  const next = rankNext(cat, s).slice(0, 5);
  const dep = departureReport(cat, s);
  const L: string[] = [];
  L.push(`# Bilan Carnet VI — GTA VI, chapitre ${cat.chapter}`);
  L.push(`Généré le ${new Date().toLocaleString('fr-FR')}. Ce carnet n’est pas le compteur officiel du 100 % du jeu.`);
  if (s.saveSlot) L.push(`Sauvegarde PS5 suivie : ${s.saveSlot}`);
  L.push('');
  L.push(`- Objectifs prioritaires : ${st.priorityDone}/${st.priority} (${st.priorityPct} %)${s.settings.includeOptional ? ' — loisirs inclus' : ' — loisirs exclus'}`);
  L.push(`- Toutes les fiches : ${st.totalDone}/${st.total} (${st.globalPct} %)`);
  L.push(`- Sous-objectifs : ${st.subsDone}/${st.subs}`);
  L.push(`- Véhicules Moses : ${st.moses.done}/${st.moses.total} · Médailles d’or Rodgers Ranch : ${st.medals.done}/${st.medals.total}`);
  L.push(`- En attente : ${st.wait} · À vérifier : ${st.verify} · En cours : ${st.inProgress}`);
  L.push('');
  if (story) L.push(`Prochain objectif principal : ${story.title}${story.guide.englishTitle ? ` (${story.guide.englishTitle})` : ''}`);
  L.push('Prochaines étapes recommandées :');
  for (const n of next) L.push(`  • ${n.mission.title} — ${n.reasons.join(', ') || 'priorité'}`);
  L.push('');
  L.push(`Manquables encore ouverts (${dep.missableOpen.length}) : ${dep.missableOpen.map((m) => m.title).join(' ; ') || 'aucun'}`);
  L.push('');
  for (const g of cat.groups) {
    const list = cat.missions.filter((m) => m.group === g.id);
    L.push(`## ${g.title} (${st.byGroup[g.id].done}/${st.byGroup[g.id].total})`);
    for (const m of list) {
      const ds = displayStatus(cat, s, m.id);
      const mark = ds === 'done' ? '[x]' : ds === 'progress' ? '[~]' : ds === 'wait' ? '[…]' : ds === 'verify' ? '[?]' : '[ ]';
      const subTxt = m.sub.length ? ` (${m.sub.filter((x) => s.missions[m.id]?.subs[x.id]).length}/${m.sub.length})` : '';
      const note = s.missions[m.id]?.note ? ` — note : ${s.missions[m.id]!.note!.replace(/\n/g, ' ')}` : '';
      L.push(`${mark} ${m.title}${subTxt}${note}`);
    }
    L.push('');
  }
  if (s.custom.length) {
    L.push('## Fiches personnelles');
    for (const c of s.custom) L.push(`${s.missions[c.id]?.status === 'done' ? '[x]' : '[ ]'} ${c.title}`);
  }
  if (s.generalNotes) { L.push(''); L.push('Notes générales :'); L.push(s.generalNotes); }
  return L.join('\n');
}
