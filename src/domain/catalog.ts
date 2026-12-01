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

export function buildCatalog(input: RawCatalog | RawCatalog[], guides: Record<string, Guide>, version: string): Catalog {
  const raws = Array.isArray(input) ? input : [input];
  for (const raw of raws) if (!raw || !Array.isArray(raw.missions) || !Array.isArray(raw.groups)) {
    throw new Error('Catalogue invalide : missions ou groupes manquants.');
  }
  const groupIds = new Set(raws.flatMap((r) => r.groups.map((g) => g.id)));
  if (groupIds.size !== raws.reduce((n, r) => n + r.groups.length, 0)) throw new Error('ID de groupe dupliqué entre chapitres');
  const seen = new Set<string>();
  let order = 0;
  const missions: Mission[] = raws.flatMap((raw) => raw.missions.map((m) => {
    if (seen.has(m.id)) throw new Error(`ID de mission dupliqué : ${m.id}`);
    seen.add(m.id);
    if (!groupIds.has(m.g)) throw new Error(`Groupe inconnu ${m.g} pour ${m.id}`);
    const legacy = /^\d+$/.test(m.id) ? Number(m.id) : undefined;
    return {
      id: m.id,
      group: m.g,
      chapter: raw.chapter,
      order: order++,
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
  }));
  const byId: Record<string, Mission> = {};
  for (const m of missions) byId[m.id] = m;
  const sources = new Map<string, Catalog['sources'][number]>();
  for (const r of raws) for (const src of r.sources) if (!sources.has(src.id)) sources.set(src.id, { ...src });
  return {
    version,
    chapter: raws[0].chapter,
    chapters: raws.map((r) => r.chapter),
    name: raws[0].name,
    dataOrigin: raws.map((r) => r.dataOrigin).join(' · '),
    historicalCompletedIds: raws.flatMap((r) => r.historicalCompletedIds),
    groups: raws.flatMap((r) => r.groups.map((g) => ({ ...g, chapter: r.chapter }))),
    sources: [...sources.values()],
    missions,
    byId,
  };
}

/** Vue d’un chapitre : missions et groupes filtrés, index complet conservé (dépendances inter-chapitres). */
export function chapterView(cat: Catalog, chapter: number): Catalog {
  const ch = cat.chapters.includes(chapter) ? chapter : cat.chapters[0];
  return { ...cat, chapter: ch, missions: cat.missions.filter((m) => m.chapter === ch), groups: cat.groups.filter((g) => g.chapter === ch) };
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
