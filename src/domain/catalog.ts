import type { Catalog, Guide, Mission, RawCatalog, SubObjective } from './types';

/** Normalise un texte pour la recherche (minuscules, sans accents ni ponctuation typographique). */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`]/g, "'")
    .toLowerCase();
}

export function slugify(s: string): string {
  return fold(s)
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'item';
}

/**
 * IDs stables des sous-objectifs : `<missionId>:<slug du libellé>`.
 * Ils ne dépendent pas de l'index : réordonner la liste ne casse pas la progression.
 * En cas de libellés identiques, un suffixe -2, -3… est ajouté dans l'ordre d'apparition.
 */
export function subIds(missionId: string, labels: string[]): SubObjective[] {
  const seen = new Map<string, number>();
  return labels.map((label, index) => {
    const base = slugify(label);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { id: `${missionId}:${n === 1 ? base : `${base}-${n}`}`, label, index };
  });
}

const BASE_GUIDE: Guide = { depth: 'base' };

export function buildCatalog(raw: RawCatalog, guides: Record<string, Guide>, version: string): Catalog {
  if (!raw || !Array.isArray(raw.missions) || !Array.isArray(raw.groups)) {
    throw new Error('Catalogue invalide : missions ou groupes manquants.');
  }
  const groupIds = new Set(raw.groups.map((g) => g.id));
  const seen = new Set<string>();
  const missions: Mission[] = raw.missions.map((m, order) => {
    if (seen.has(m.id)) throw new Error(`ID de mission dupliqué : ${m.id}`);
    seen.add(m.id);
    if (!groupIds.has(m.g)) throw new Error(`Groupe inconnu ${m.g} pour ${m.id}`);
    const legacy = /^\d+$/.test(m.id) ? Number(m.id) : undefined;
    return {
      id: m.id,
      group: m.g,
      chapter: raw.chapter,
      order,
      title: m.title,
      status: m.status,
      priority: m.priority,
      where: m.where,
      steps: [...m.steps],
      tip: m.tip,
      reward: m.reward,
      source: [...m.source],
      sub: subIds(m.id, m.sub ?? []),
      medal: !!m.medal,
      legacyNumber: legacy,
      guide: guides[m.id] ?? BASE_GUIDE,
    };
  });
  const byId: Record<string, Mission> = {};
  for (const m of missions) byId[m.id] = m;
  return {
    version,
    chapter: raw.chapter,
    name: raw.name,
    dataOrigin: raw.dataOrigin,
    historicalCompletedIds: [...raw.historicalCompletedIds],
    groups: raw.groups.map((g) => ({ ...g })),
    sources: raw.sources.map((s) => ({ ...s })),
    missions,
    byId,
  };
}

/** Texte de recherche : titre FR/EN, personnage, lieu, récompense, sous-objectifs, groupe. */
export function searchText(m: Mission, groupTitle: string): string {
  const g = m.guide;
  return fold(
    [
      m.title, g.englishTitle, g.character, m.where, m.reward, g.vehicle, groupTitle,
      ...(g.rewardDetails ?? []), ...m.sub.map((s) => s.label), m.id,
    ]
      .filter(Boolean)
      .join(' · '),
  );
}
