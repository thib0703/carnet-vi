import type { Catalog, Mission, ProgressState } from './types';
import { checkedCount, displayStatus } from './progress';

export const MOSES_VEHICLES = ['51', '52', '53', '54', '55', '56'];
/** Groupes qui portent l’histoire principale, par chapitre. */
export const STORY_GROUPS = ['story', 'final', 'c3-story', 'c3-heist', 'c3-final'];
/** Fiches de contrôle avant départ (jamais « prochaine mission »). */
export const CHECK_IDS = ['pre-depart', 'c3-pre'];
/** Dernière mission de chapitre (point de non-retour). */
export const CHAPTER_ENDS = ['138', 'c3-h08'];

export const isDone = (s: ProgressState, id: string) => s.missions[id]?.status === 'done';
export const isLeisure = (m: Mission) => m.priority === 'optional';

export interface Stats {
  total: number; totalDone: number;
  priority: number; priorityDone: number; priorityPct: number;
  globalPct: number;
  subs: number; subsDone: number;
  urgentOpen: number;
  verify: number; wait: number; inProgress: number;
  moses: { done: number; total: number };
  medals: { done: number; total: number };
  byCharacter: { name: string; done: number; total: number }[];
  byGroup: Record<string, { done: number; total: number }>;
  custom: { done: number; total: number };
}

/** Compte les fiches distinctes et les sous-objectifs séparément : aucun double comptage. */
export function computeStats(cat: Catalog, s: ProgressState): Stats {
  const ms = cat.missions;
  const pri = ms.filter((m) => s.settings.includeOptional || !isLeisure(m));
  const done = (m: Mission) => isDone(s, m.id);
  const subs = ms.reduce((n, m) => n + m.sub.length, 0);
  const subsDone = ms.reduce((n, m) => n + checkedCount(cat, s, m.id), 0);
  const medalMs = ms.filter((m) => m.medal);
  const chars = ['Lucia', 'Jason'];
  const byCharacter = chars.map((name) => {
    const list = ms.filter((m) => !isLeisure(m) && (m.guide.character === name));
    return { name, done: list.filter(done).length, total: list.length };
  });
  const shared = ms.filter((m) => !isLeisure(m) && m.guide.character && !chars.includes(m.guide.character));
  byCharacter.push({ name: 'Les deux', done: shared.filter(done).length, total: shared.length });
  const byGroup: Stats['byGroup'] = {};
  for (const g of cat.groups) {
    const list = ms.filter((m) => m.group === g.id);
    byGroup[g.id] = { done: list.filter(done).length, total: list.length };
  }
  const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 1000) / 10);
  const priorityDone = pri.filter(done).length;
  const totalDone = ms.filter(done).length;
  return {
    total: ms.length,
    totalDone,
    priority: pri.length,
    priorityDone,
    priorityPct: pct(priorityDone, pri.length),
    globalPct: pct(totalDone, ms.length),
    subs, subsDone,
    urgentOpen: ms.filter((m) => m.priority === 'urgent' && !done(m)).length,
    verify: ms.filter((m) => s.missions[m.id]?.status === 'verify').length,
    wait: ms.filter((m) => s.missions[m.id]?.status === 'wait').length,
    inProgress: ms.filter((m) => displayStatus(cat, s, m.id) === 'progress').length,
    moses: { done: MOSES_VEHICLES.filter((id) => isDone(s, id)).length, total: MOSES_VEHICLES.length },
    medals: {
      done: medalMs.reduce((n, m) => n + checkedCount(cat, s, m.id), 0),
      total: medalMs.reduce((n, m) => n + m.sub.length, 0),
    },
    byCharacter,
    byGroup,
    custom: { done: s.custom.filter((c) => s.missions[c.id]?.status === 'done').length, total: s.custom.length },
  };
}

/* ------------------------------------------------------------ prochaine étape */

export interface NextStep { mission: Mission; score: number; reasons: string[] }

export function blockers(cat: Catalog, s: ProgressState, m: Mission): Mission[] {
  return (m.guide.dependsOn ?? []).map((id) => cat.byId[id]).filter((d): d is Mission => !!d && !isDone(s, d.id));
}

/**
 * Classement basé sur : dépendances confirmées (bloquantes), caractère manquable,
 * priorité, statut. L’ordre du catalogue ne sert qu’à départager.
 */
export function rankNext(cat: Catalog, s: ProgressState): NextStep[] {
  const out: NextStep[] = [];
  for (const m of cat.missions) {
    const st = s.missions[m.id]?.status;
    if (!st || st === 'done' || isLeisure(m)) continue;
    if (blockers(cat, s, m).length > 0) continue;
    const reasons: string[] = [];
    let score = { urgent: 60, important: 40, reward: 30, optional: 0 }[m.priority];
    if (m.guide.missable === 'yes') { score += 40; reasons.push('Manquable'); }
    if (CHAPTER_ENDS.includes(m.id)) {
      // Le départ ne doit être proposé qu’en tout dernier.
      const others = cat.missions.filter((x) => x.id !== m.id && !isLeisure(x) && x.guide.missable === 'yes' && !isDone(s, x.id));
      score = others.length ? -100 : 5;
      reasons.push('Point de non-retour');
    }
    if (CHECK_IDS.includes(m.id)) score -= 30;
    if (STORY_GROUPS.includes(m.group) && !CHECK_IDS.includes(m.id)) { score += 15; reasons.push('Histoire'); }
    if ((m.guide.unlocks?.length ?? 0) > 0) { score += 8; reasons.push('Débloque la suite'); }
    if (st === 'wait') { score -= 35; reasons.push('En attente d’un déclencheur'); }
    if (st === 'verify') { score -= 25; reasons.push('À vérifier'); }
    if (displayStatus(cat, s, m.id) === 'progress') { score += 10; reasons.push('Déjà commencée'); }
    if (m.priority === 'urgent') reasons.unshift('Urgent');
    if (m.guide.uniqueReward) { score += 5; reasons.push('Récompense unique'); }
    out.push({ mission: m, score: score - m.order / 1000, reasons });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Prochain objectif principal de l’histoire (dépendances satisfaites). */
export function nextStory(cat: Catalog, s: ProgressState): Mission | undefined {
  return cat.missions.find((m) => STORY_GROUPS.includes(m.group) && !isDone(s, m.id) && blockers(cat, s, m).length === 0 && !CHECK_IDS.includes(m.id));
}

/** Récapitulatif avant le chapitre 3 (avertissement non bloquant). */
export function departureReport(cat: Catalog, s: ProgressState) {
  const open = cat.missions.filter((m) => !CHAPTER_ENDS.includes(m.id) && !isDone(s, m.id) && !isLeisure(m));
  return {
    missableOpen: open.filter((m) => m.guide.missable === 'yes'),
    unknownOpen: open.filter((m) => (m.guide.missable ?? 'unknown') === 'unknown'),
    verify: cat.missions.filter((m) => s.missions[m.id]?.status === 'verify'),
    uniqueOpen: open.filter((m) => m.guide.uniqueReward),
  };
}

/* ------------------------------------------------------------ ordre d’importance et chronologique */

/** Ordre des catégories, de la plus importante à la moins importante (le contrôle final reste en dernier). */
export const IMPORTANCE_ORDER = [
  'urgent', 'story', 'motel', 'gang', 'moses', 'dunk', 'kyle', 'friends', 'alvan', 'secrets', 'range', 'optional', 'final',
  'c3-urgent', 'c3-story', 'c3-heist', 'c3-money', 'c3-yago', 'c3-optional', 'c3-final',
];

export function defaultGroupOrder(cat: Catalog): string[] {
  const known = IMPORTANCE_ORDER.filter((g) => cat.groups.some((x) => x.id === g));
  return [...known, ...cat.groups.map((g) => g.id).filter((g) => !known.includes(g))];
}

/** Profondeur dans la chaîne des prérequis (0 = disponible sans prérequis), calculée sur le catalogue complet. */
export function chronoDepth(cat: Catalog): Record<string, number> {
  const memo: Record<string, number> = {};
  const depth = (id: string, seen = new Set<string>()): number => {
    if (memo[id] !== undefined) return memo[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const m = cat.byId[id];
    const deps = [...(m?.guide.dependsOn ?? []), ...(m?.guide.softDependsOn ?? [])].filter((d) => cat.byId[d] && cat.byId[d].chapter === m?.chapter);
    memo[id] = deps.length ? 1 + Math.max(...deps.map((d) => depth(d, seen))) : 0;
    return memo[id];
  };
  for (const m of cat.missions) depth(m.id);
  return memo;
}

const PRIO_RANK = { urgent: 0, important: 1, reward: 2, optional: 3 } as const;

/**
 * Tri d’une liste : d’abord ce qui reste à faire, dans l’ordre chronologique
 * (prérequis avant la suite, puis ordre du carnet) ; à profondeur égale, le plus important d’abord.
 * Les fiches terminées passent à la fin.
 */
export function sortChrono(cat: Catalog, s: ProgressState, list: Mission[]): Mission[] {
  const d = chronoDepth(cat);
  return [...list].sort((a, b) =>
    Number(isDone(s, a.id)) - Number(isDone(s, b.id))
    || (d[a.id] ?? 0) - (d[b.id] ?? 0)
    || (STORY_GROUPS.includes(a.group) ? 0 : PRIO_RANK[a.priority] - PRIO_RANK[b.priority])
    || a.order - b.order);
}
