// Modèles typés du Carnet VI.
// Le catalogue (immuable, versionné) est séparé de la progression (modifiable, persistante).

export type Status = 'todo' | 'done' | 'wait' | 'verify';
/** Statut affiché : « progress » est dérivé (sous-objectifs partiellement cochés). */
export type DisplayStatus = Status | 'progress';
export type Priority = 'urgent' | 'important' | 'reward' | 'optional';
export type Missable = 'yes' | 'no' | 'unknown';
export type Reliability = 'confirmed' | 'single-source' | 'conflict' | 'unverified';
export type Character = 'Lucia' | 'Jason' | 'Lucia ou Jason' | 'Lucia et Jason';

/* ---------- Format brut de missions.json (schéma 1) ---------- */
export interface RawGroup { id: string; title: string; description: string; icon: string }
export interface RawSource { id: string; label: string; url: string }
export interface RawMission {
  g: string; id: string; title: string; status: Status; priority: Priority;
  where: string; steps: string[]; tip: string; reward: string; source: string[];
  sub?: string[]; medal?: boolean;
}
export interface RawCatalog {
  schemaVersion: number; game: string; chapter: number; locale: string; name: string;
  dataOrigin: string; historicalCompletedIds: number[];
  groups: RawGroup[]; sources: RawSource[]; missions: RawMission[];
}

/* ---------- Guide enrichi ---------- */
export type EquipLevel = 'required' | 'recommended' | 'optional';
export interface EquipmentItem {
  id: string;
  name: string;
  /** Quantité ou niveau, uniquement si confirmé. */
  qty?: string;
  /** Comment l'obtenir / où l'acheter. */
  how?: string;
  /** Pourquoi c'est utile. */
  why: string;
  /** Prix en dollars du jeu si connu. */
  cost?: string;
  verified: boolean;
}
export interface Plan {
  id: 'A' | 'B' | 'C';
  title: string;
  conditions?: string;
  steps: string[];
  advantages?: string[];
  risks?: string[];
  fallback?: string;
}
export interface Choice {
  moment: string;
  options: { label: string; outcome: string; best?: boolean }[];
  recommendation?: string;
}
export interface Spoiler { label: string; value: string; note?: string }
export interface MapPoint {
  n: number;
  kind: 'start' | 'scout' | 'route' | 'objective' | 'exit' | 'item';
  label: string;
  detail?: string;
  /** Position RELATIVE dans un schéma original (0–100), jamais des coordonnées de jeu. */
  x?: number; y?: number;
}
export interface Phase { title: 'Avant de partir' | 'Sur place' | 'Objectif' | 'Sortie / retour' | 'Après la mission'; steps: string[] }
export interface Verification {
  status: Reliability;
  date: string;
  sources: string[];
  notes?: string;
}

export interface Guide {
  englishTitle?: string;
  /** « C’est quoi ? » : description courte de la mission. */
  what?: string;
  /** Texte du marqueur sur la carte du jeu. */
  marker?: string;
  character?: Character;
  difficulty?: { level: 1 | 2 | 3 | 4 | 5; why: string };
  duration?: string;
  objectives?: string[];
  prerequisites?: string[];
  /** IDs de fiches dont dépend celle-ci (dépendances confirmées). */
  dependsOn?: string[];
  /** Dépendances recommandées mais non bloquantes. */
  softDependsOn?: string[];
  timeWindow?: string;
  conditions?: string;
  pointOfNoReturn?: string;
  missable?: Missable;
  missableNote?: string;
  locationDescription?: string;
  menuPath?: string;
  mapPoints?: MapPoint[];
  mapNote?: string;
  region?: string;
  noEquipment?: boolean;
  equipmentRequired?: EquipmentItem[];
  equipmentRecommended?: EquipmentItem[];
  equipmentOptional?: EquipmentItem[];
  budget?: string;
  vehicle?: string;
  plans?: Plan[];
  choices?: Choice[];
  phases?: Phase[];
  spoilerSolutions?: Spoiler[];
  commonMistakes?: string[];
  completionCriteria?: string[];
  rewardDetails?: string[];
  unlocks?: string[];
  uniqueReward?: boolean;
  extraSources?: RawSource[];
  verification?: Verification;
  /** « full » = fiche enrichie à partir de sources consultées ; « partial » = enrichie en partie ; « base » = données du carnet seules. */
  depth: 'full' | 'partial' | 'base';
}

/* ---------- Catalogue normalisé ---------- */
export interface SubObjective { id: string; label: string; index: number }
export interface Mission {
  id: string;
  group: string;
  chapter: number;
  order: number;
  title: string;
  status: Status; // statut initial du catalogue
  priority: Priority;
  where: string;
  steps: string[];
  tip: string;
  reward: string;
  source: string[];
  sub: SubObjective[];
  medal: boolean;
  /** Ancien numéro du carnet si l'ID d'origine est numérique (historique uniquement). */
  legacyNumber?: number;
  guide: Guide;
  custom?: boolean;
}
export interface Group { id: string; title: string; description: string; icon: string; chapter: number }
export interface Catalog {
  version: string;
  /** Chapitre affiché (vue) ; le catalogue complet contient tous les chapitres. */
  chapter: number;
  chapters: number[];
  name: string;
  dataOrigin: string;
  historicalCompletedIds: number[];
  groups: Group[];
  sources: RawSource[];
  missions: Mission[];
  byId: Record<string, Mission>;
}

/* ---------- Progression ---------- */
export interface MissionProgress {
  status: Status;
  subs: Record<string, boolean>;
  prep: Record<string, boolean>;
  note?: string;
  pinned?: boolean;
  updatedAt?: string;
}
export interface HistoryEntry { t: string; id: string; label: string; action: string }
export interface CustomMission {
  id: string; title: string; group: string; note?: string; status: Status;
  sub: { id: string; label: string }[]; createdAt: string;
}
export interface Settings { includeOptional: boolean; spoilers: boolean; chapter: number; noSpoil: boolean; onboarded: boolean; missionsView?: 'contact' | 'category' }
export interface ProgressState {
  app: 'carnet-vi';
  schema: 2;
  catalogVersion: string;
  createdAt: string;
  updatedAt: string;
  missions: Record<string, MissionProgress>;
  custom: CustomMission[];
  groupOrder: string[];
  collapsed: Record<string, boolean>;
  settings: Settings;
  lastViewed?: string;
  saveSlot?: string;
  generalNotes?: string;
  history: HistoryEntry[];
  /** Confirmations du joueur déjà appliquées (voir data/confirmations.json). */
  appliedConfirmations?: string[];
  /** Coffres déjà ouverts (ids de src/domain/safes.ts). */
  safesOpened?: Record<string, true>;
}
