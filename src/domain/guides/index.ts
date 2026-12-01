import type { Guide } from '../types';
import { storyGuides } from './story';
import { mosesDunkKyleGuides } from './moses-dunk-kyle';
import { alvanFriendsGuides } from './alvan-friends';
import { secretsRangeGuides } from './secrets-range';
import { gangMotelGuides } from './gang-motel';
import { chapter3Guides } from './chapter3';
import { ver } from './helpers';
import { WHAT_IS } from './whatis';

const leisure = (note: string, extra: Partial<Guide> = {}): Guide => ({
  depth: 'base',
  missable: 'no',
  missableNote: 'GTA6 Collectibles Map : rien de la checklist 100 % n’est manquable ; ces loisirs restent accessibles après le chapitre 2.',
  verification: ver('single-source', ['collection'], note),
  ...extra,
});

const optionalGuides: Record<string, Guide> = {
  animal: leisure('Activité non détaillée par les sources consultées.'),
  boone: leisure('Boone Speedway compte pour la triche « Réparer le véhicule » (10 premières places sur 3 circuits, après l’histoire — Timesaver).'),
  'gellhorn-race': leisure('Non détaillé.'),
  drone: leisure('Non détaillé.'),
  golf: leisure('Non détaillé.'),
  fishing: leisure('Le défi de Cal s’ouvre au chapitre 1 ; les espèces « verrouillées » de ton carnet dépendent de ta carte.'),
  clubs: leisure('Non détaillé.'),
  'bret-decks': leisure('Débloqués par Veteran Hunted : 15 contrats (GTADb, GTA Base).', { dependsOn: ['bret1'] }),
  basket: leisure('Non détaillé.'),
  submarine: leisure('Plongées de Kenton ouvertes dès le chapitre 1 ; l’épave n’est pas nommée par la source.'),
  collections: leisure('Cartes et flamants : à ramasser au fil des trajets, non liés à un chapitre.'),
  scan: leisure('Scans et études d’animaux disponibles dès le début.'),
  shops: leisure('Revente de cartes aux prêteurs sur gages ouverte au chapitre 2 (Cultured Vultures, cité par la source).'),
  stunts: leisure('Non liés à un chapitre.'),
  'stunt-east': leisure('Déjà réalisée.'),
  'stunt-west': leisure('Déjà réalisée.'),
  'small-stores': leisure('Petits braquages de commerces : facultatifs dans ton parcours.'),
};

const MERGED: Record<string, Guide> = {
  ...storyGuides,
  ...mosesDunkKyleGuides,
  ...alvanFriendsGuides,
  ...secretsRangeGuides,
  ...gangMotelGuides,
  ...optionalGuides,
  ...chapter3Guides,
};

export const GUIDES: Record<string, Guide> = Object.fromEntries(
  [...new Set([...Object.keys(MERGED), ...Object.keys(WHAT_IS)])].map((id) => [id, { ...(MERGED[id] ?? { depth: 'base' as const }), ...WHAT_IS[id] }]),
);

export { EXTRA_SOURCES, VERIFIED_ON } from './helpers';
