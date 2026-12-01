/**
 * Coffres et claviers à code connus (vérifié le 2026-12-01).
 * Règle : on ne garde que ce que disent les sources ; un emplacement non précisé reste « non précisé ».
 */

export type SafeKind = 'gang' | 'mission' | 'cache' | 'variable';
export type SafeReliability = 'two' | 'one' | 'variable';

export interface SafeEntry {
  id: string;
  name: string;
  zone: string;
  kind: SafeKind;
  /** Où se trouve le coffre (ou le clavier). */
  where?: string;
  /** Où trouver l'indice dans le jeu (pour l'ouvrir sans regarder le code). */
  clue?: string;
  code?: string;
  extra?: string;
  /** Fiche du carnet liée, si elle existe. */
  missionId?: string;
  reliability: SafeReliability;
  sources: string[];
}

export const SAFE_SOURCES: Record<string, { label: string; url: string }> = {
  ath: { label: 'All Things How · GTA 6 Safe Codes (maj. 26/11/2026)', url: 'https://allthings.how/gta-6-robbery-safe-codes/' },
  beat: { label: 'Beat Cop · All Known GTA 6 Safe Codes (19/11/2026, maj. déc. 2026)', url: 'https://beatcopgame.com/?p=76106' },
  beebom: { label: 'Beebom · How to Get Safe Codes in GTA 6', url: 'https://beebom.com/gta-6-safe-codes/' },
  pp: { label: 'PowerPyx · Afternoon Delight', url: 'https://www.powerpyx.com/?p=369780' },
  gb: { label: 'GTA Base · Hit Kingpin Bowling', url: 'https://www.gtabase.com/gta-6/missions/hit-kingpin-bowling' },
};

export const SAFE_ZONES = [
  'Port Gellhorn',
  'Grassrivers et campagne',
  'Hamlet, Pelican Valley et Key Lento',
  'Vice City — missions',
  'Vice City — Little Cuba',
  'Vice City — La Perle',
  'Vice City — Balsero et Waxman Island',
  'Vice City — Watson Bay',
  'Vice City — autres caches',
  'Zone non précisée',
  'Code variable',
] as const;

export const SAFES: SafeEntry[] = [
  // ---------- Port Gellhorn (Kolt & Associates, chapitre 2)
  { id: 'kingpin', name: 'Kingpin Bowling', zone: 'Port Gellhorn', kind: 'gang', where: 'Bureau du fond, côté est.', clue: 'Carte murale de Brooks Boatworks.', code: '0300', extra: 'Tape bien le 0 du début. Sinon : bombe collante.', missionId: 'kingpin', reliability: 'two', sources: ['ath', 'beat'] },
  { id: 'brooks', name: 'Brooks Boatworks', zone: 'Port Gellhorn', kind: 'gang', where: 'À l’étage du bâtiment principal.', clue: 'Carte murale du petit bâtiment est, dans la cour.', code: '6823', extra: 'Un second coffre sans code est mentionné dans la fiche.', missionId: 'brooks', reliability: 'two', sources: ['ath', 'beat'] },
  { id: 'cascara', name: 'La Cascara Motel', zone: 'Port Gellhorn', kind: 'gang', where: 'Chambre grillagée, dernier étage.', clue: 'Carte murale de Brooks Boatworks.', code: '6969', reliability: 'two', sources: ['ath', 'beat'] },

  // ---------- Grassrivers et campagne
  { id: 'sunrise', name: 'Aire de camping-cars Sunrise (Kingfishers)', zone: 'Grassrivers et campagne', kind: 'gang', where: 'Cabane du quai (dockhouse).', clue: 'Note adressée à « Rhett » dans le camp.', code: '6769', missionId: 'sunrise', reliability: 'one', sources: ['ath'] },
  { id: 'farmfix', name: 'Complexe rural Farm Fix (labo de méth)', zone: 'Grassrivers et campagne', kind: 'gang', where: 'Bureau à l’étage.', clue: 'Bloc-notes dans la pièce du fond, au rez-de-chaussée.', code: '2121', missionId: 'farmfix', reliability: 'one', sources: ['ath'] },

  // ---------- Hamlet, Pelican Valley, Key Lento
  { id: 'nova', name: 'Casse Nova Auto (Hamlet)', zone: 'Hamlet, Pelican Valley et Key Lento', kind: 'gang', where: 'Emplacement exact non précisé.', clue: 'Écrit sur le mur en face du coffre.', code: '7777', reliability: 'two', sources: ['ath', 'beat', 'beebom'] },
  { id: 'cottonmouth', name: 'Caravane de Cottonmouth Lake (au sud de Hamlet)', zone: 'Hamlet, Pelican Valley et Key Lento', kind: 'cache', where: 'Dans la caravane (emplacement exact non précisé).', clue: 'Photos et cartes postales au mur de la caravane.', code: '44017', extra: 'Contient de l’argent et une carte à collectionner. Code à 5 chiffres.', reliability: 'two', sources: ['ath', 'beat', 'beebom'] },
  { id: 'crab', name: 'Poste de recherche sur les crabes (Pelican Valley)', zone: 'Hamlet, Pelican Valley et Key Lento', kind: 'cache', where: 'Emplacement exact non précisé.', clue: 'Liste de courses « SAFE CODE = DOUBLE SUCCESS » : double le numéro du test (0036).', code: '0072', reliability: 'two', sources: ['ath', 'beat'] },
  { id: 'crab-pc', name: 'Poste aux crabes — ordinateur', zone: 'Hamlet, Pelican Valley et Key Lento', kind: 'cache', where: 'Ordinateur du poste.', code: 'CLEAVES', extra: 'Mot de passe en lettres.', reliability: 'one', sources: ['beat'] },
  { id: 'crab-dock', name: 'Pelican Valley — clavier du bâtiment du quai', zone: 'Hamlet, Pelican Valley et Key Lento', kind: 'cache', where: 'Porte du bâtiment du quai.', clue: 'Trouvé à l’intérieur du coffre du poste aux crabes.', code: '0212', reliability: 'one', sources: ['beat'] },

  // ---------- Vice City — missions
  { id: 'delights', name: 'Delights Cabaret (Afternoon Delight)', zone: 'Port Gellhorn', kind: 'mission', where: 'Coffre du bureau de Frankie.', code: '2008', extra: 'Mission de l’histoire du chapitre 2. Si 2008 est refusé, ta partie utilise un autre code.', missionId: 'vicki-story', reliability: 'two', sources: ['ath', 'pp'] },
  { id: 'empeno', name: 'Casa de Empeño (bijoux de Yasmani)', zone: 'Vice City — missions', kind: 'mission', where: 'Petit bureau du fond.', code: '1680', missionId: 'c3-yasmani', reliability: 'one', sources: ['ath'] },
  { id: 'richardson', name: 'Richardson Jewelry & Diamonds (bijoux de Yasmani)', zone: 'Vice City — missions', kind: 'mission', where: 'Angle nord-est de la salle centrale (d’après la fiche).', code: '6815', missionId: 'c3-yasmani', reliability: 'one', sources: ['ath'] },
  { id: 'donovan', name: 'Donovan Banks & Co. (bijoux de Yasmani)', zone: 'Vice City — missions', kind: 'mission', where: 'À mi-chemin du long couloir (d’après la fiche).', code: '0104', missionId: 'c3-yasmani', reliability: 'one', sources: ['ath'] },
  { id: 'moonstone', name: 'Moonstone Boutique — porte du labo (Lab Fees)', zone: 'Vice City — missions', kind: 'mission', where: 'Clavier de la porte du labo.', code: '0420', reliability: 'two', sources: ['ath', 'beat', 'beebom'] },
  { id: 'brian', name: 'Box de Brian (Lab Fees et après)', zone: 'Vice City — missions', kind: 'mission', where: 'Porte du box (icône verte sur la carte selon Beat Cop).', code: '7700', reliability: 'two', sources: ['ath', 'beat', 'beebom'] },
  { id: 'kitty', name: 'Garage-labo Kitty Litter (Balsero)', zone: 'Vice City — missions', kind: 'mission', where: 'Garage.', code: '1999', missionId: 'c3-kittylabs', reliability: 'one', sources: ['ath'] },
  { id: 'sundown', name: 'Hangar de l’aérodrome privé Sundown', zone: 'Vice City — missions', kind: 'cache', where: 'Emplacement exact non précisé.', code: '3718', reliability: 'one', sources: ['ath'] },

  // ---------- Little Cuba
  { id: 'guardia', name: 'Casa Guardia', zone: 'Vice City — Little Cuba', kind: 'gang', clue: 'Note avec trois codes Guardia (ligne « Meetup Spot »).', code: '1965', reliability: 'one', sources: ['ath'] },
  { id: 'saber-fac', name: 'Saber Shipping — bâtiment', zone: 'Vice City — Little Cuba', kind: 'gang', clue: 'Même note (ligne « Oficina »).', code: '1122', reliability: 'one', sources: ['ath'] },
  { id: 'saber-yard', name: 'Saber Shipping — cour', zone: 'Vice City — Little Cuba', kind: 'gang', clue: 'Même note (ligne « Botas »).', code: '8046', reliability: 'one', sources: ['ath'] },

  // ---------- La Perle
  { id: 'sneaker', name: 'Trafic de baskets (La Perle)', zone: 'Vice City — La Perle', kind: 'gang', where: 'À l’étage du bâtiment en face, de l’autre côté de la ruelle : troisième porte en partant de la droite.', clue: 'Note dans la boutique.', code: '4124', reliability: 'one', sources: ['ath'] },
  { id: 'janjak', name: 'Garage JanJak’s (La Perle)', zone: 'Vice City — La Perle', kind: 'gang', where: 'Pièce à côté du bureau.', clue: 'Post-it sur le frigo du bureau.', code: '4444', reliability: 'one', sources: ['ath'] },
  { id: 'pawnstash', name: 'Pawn Stash (La Perle)', zone: 'Vice City — La Perle', kind: 'cache', clue: 'Post-it vert sur le bureau, à côté du téléphone.', code: '3681', reliability: 'one', sources: ['ath'] },

  // ---------- Balsero et Waxman Island
  { id: 'carrier', name: 'Entrepôt Leonida Carrier (Balsero)', zone: 'Vice City — Balsero et Waxman Island', kind: 'gang', where: 'Bureau du fond, accès par la trappe du toit.', code: '9256', reliability: 'one', sources: ['ath'] },
  { id: 'eagle', name: 'Entrepôt Black Eagle (Balsero)', zone: 'Vice City — Balsero et Waxman Island', kind: 'gang', code: '031462', extra: 'Le clavier de la porte du bureau est 789987 : ce n’est pas le code du coffre.', reliability: 'one', sources: ['ath'] },
  { id: 'chatfield', name: 'Chatfield Storage & Logistics (Waxman Island)', zone: 'Vice City — Balsero et Waxman Island', kind: 'gang', code: '5800', reliability: 'one', sources: ['ath'] },

  // ---------- Watson Bay
  { id: 'palmer', name: 'Entrepôt Palmer Fishing (Watson Bay)', zone: 'Vice City — Watson Bay', kind: 'gang', where: 'À l’étage.', clue: 'E-mail sur l’ordinateur sous l’escalier.', code: '1886', reliability: 'one', sources: ['ath'] },
  { id: 'watson-house', name: 'Planque de Watson Bay', zone: 'Vice City — Watson Bay', kind: 'gang', where: 'Cuisine.', clue: 'Dernière ligne d’un e-mail sur l’ordinateur de la cuisine.', code: '1819', reliability: 'one', sources: ['ath'] },

  // ---------- Autres caches de Vice City
  { id: 'marbelle', name: 'Marbelle Hotel (Crosstown)', zone: 'Vice City — autres caches', kind: 'cache', clue: 'Note sur le toit.', code: '955214', reliability: 'one', sources: ['ath'] },
  { id: 'stormy', name: 'Arrière-salle du Stormy', zone: 'Vice City — autres caches', kind: 'cache', clue: 'E-mail qui donne le code.', code: '7869', reliability: 'one', sources: ['ath'] },
  { id: 'laundry', name: 'Laverie abandonnée (Belville)', zone: 'Vice City — autres caches', kind: 'cache', code: '62412', reliability: 'one', sources: ['ath'] },

  // ---------- Zone non précisée
  { id: 'biker', name: 'Repaire des motards (bar Thirsty Wolf)', zone: 'Zone non précisée', kind: 'gang', where: 'Arrière-salle.', clue: 'Drapeau noir Final Chapter près de la sortie de l’arrière-salle.', code: '1982', reliability: 'one', sources: ['ath'] },

  // ---------- Codes variables
  { id: 'avery', name: 'Avery Pawn (Port Gellhorn)', zone: 'Code variable', kind: 'variable', extra: 'Pas de code fixe : menace le vendeur et choisis « Safe Code? ». 6943 et 6499 ont été vus selon les parties.', missionId: 'avery', reliability: 'variable', sources: ['ath'] },
  { id: 'stores', name: 'Magasins et banques en jeu libre', zone: 'Code variable', kind: 'variable', extra: 'Code tiré au hasard à chaque braquage, et différent si tu reviens. Demande « Safe Code? » à un employé proche, fouille un garde à terre, ou fais sauter le coffre à la bombe collante (police et réputation).', reliability: 'variable', sources: ['ath', 'beat'] },
];

export const SAFE_RELIABILITY_LABEL: Record<SafeReliability, string> = {
  two: 'Confirmé par 2 sources',
  one: '1 source — à confirmer en jeu',
  variable: 'Code variable',
};
