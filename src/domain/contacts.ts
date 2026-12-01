/**
 * Vue « par personnage » : une section par contact du jeu, avec l’ordre conseillé.
 * Les conseils sont tirés des guides consultés (voir les fiches) ; rien n’est ajouté au catalogue.
 */
export interface Contact {
  id: string;
  chapter: number;
  name: string;
  role: string;
  img: string; // clé d’illustration (img/cat-<img>.webp)
  tips: string[];
  missions: string[];
}

export const CONTACTS: Contact[] = [
  /* ------------------------------------------------------------ CHAPITRE 2 */
  { id: 'c2-story', chapter: 2, name: 'Jason & Lucia — histoire', role: 'Les missions principales', img: 'story',
    tips: ['Course matinale → Pause café : ensuite tout s’ouvre (Billy, Bret, braquages, fourrière).', 'Réunis les 15 000 $ et fais Afternoon Delight.', 'Checking Out en tout dernier : c’est le point de non-retour du chapitre.'],
    missions: ['story1', 'story2', 'story3', 'story4', 'story5', 'story6', 'story7', '8', '9', 'savings', 'vicki-story', '138'] },
  { id: 'c2-linda', chapter: 2, name: 'Linda & le Starlet Motel', role: 'La gérante et les objets du motel', img: 'motel',
    tips: ['Paie Linda dès que tu as le liquide : la note augmente si tu attends.', 'Ramasse les 2 magazines et les 3 cartes avant Checking Out : le motel ferme ensuite.', 'Musculation de Jason et Lucia aux appareils près de la piscine.'],
    missions: ['rent', 'necklace', 'nurse', 'pills', 'gunpick', 'look', 'outfit', 'motel-mag1', 'motel-mag2', 'motel-card1', 'motel-card2', 'motel-card3', 'jason-gym', 'lucia-gym', 'hat'] },
  { id: 'c2-moses', chapter: 2, name: 'Moses', role: 'Le mécano : commandes de véhicules', img: 'moses',
    tips: ['Les 5 premières commandes se font dans l’ordre que tu veux.', 'La Nightblade arrive après : surveille ses SMS.', 'Ensuite récupère la Sultan dans le petit garage, puis enregistre-la.', 'Livre en bon état : les dégâts font baisser le paiement.'],
    missions: ['51', '52', '53', '54', '55', '56', '57', '58'] },
  { id: 'c2-dunk', chapter: 2, name: 'Dunk', role: 'Le receleur : planques à voler', img: 'dunk',
    tips: ['Lost Vista et Scattered Pines dans l’ordre que tu veux.', 'Revends les deux butins ensemble chez Dunk : ça peut débloquer la station 24/7.', 'La station 24/7 est gardée : arme prête.'],
    missions: ['43a', '43b', '43c', '43d', '43e'] },
  { id: 'c2-kyle', chapter: 2, name: 'Kyle', role: 'Le fermier pilote', img: 'kyle',
    tips: ['Ferme McKittrick → Produits dangereux.', 'Choisis « Donner une garantie » : c’est gratuit et ça rapporte.', 'Mange la fraise tout de suite : elle peut disparaître si tu reviens plus tard.', 'Sa dernière mission arrive au chapitre 3.'],
    missions: ['27', '28', '29'] },
  { id: 'c2-heists', chapter: 2, name: 'Braquages de Lucia & Jason', role: 'Débloqués par Pause café', img: 'gang',
    tips: ['Kingpin Bowling : prépare bombe collante, 5 Zombix et gilet avant d’y aller.', 'Avery Pawn : demande le code du coffre au vendeur, il change.', 'Fourrière : Scooter Bros évite la poursuite (100 $ + distance).', 'Avery Pawn et la fourrière expirent après Checking Out (GTA How To).'],
    missions: ['kingpin', 'kingpin-watch', 'kingpin-gun', 'avery', 'impound', 'small-stores'] },
  { id: 'c2-billy', chapter: 2, name: 'Billy', role: 'Le motard du Mud Club', img: 'yago',
    tips: ['Thrillbillies d’abord (battre au moins un pilote de Billy suffit).', 'Twist Wrist, Smash, Grab arrive par SMS quelques heures plus tard.', 'La suite (Mall Rats) est au chapitre 3.'],
    missions: ['billy1', 'billy2'] },
  { id: 'c2-bret', chapter: 2, name: 'Bret Vogel', role: 'Le chasseur (Jason)', img: 'friends',
    tips: ['Après Pause café, joue Jason seul pour recevoir son SMS.', 'Un seul tir au cœur ou à la tête pour une carcasse parfaite.', 'Débloque les 15 contrats de chasse.'],
    missions: ['bret1', 'bret-decks'] },
  { id: 'c2-kirk', chapter: 2, name: 'Kirk', role: 'Le chasseur de Skunk Ape', img: 'friends',
    tips: ['Fais ses 3 missions avec le même personnage.', 'Effigies : de nuit, elles brillent en orange.', 'Mr. Mangrove : de nuit seulement ; sauvegarde avant le choix final.'],
    missions: ['kirk1', 'kirk2', 'kirk3'] },
  { id: 'c2-alvan', chapter: 2, name: 'Alvan West', role: 'L’enquête des touristes disparus', img: 'alvan',
    tips: ['Lis une affiche « disparus », puis fouille le bâtiment au nord de chez Moses.', 'Les 3 corps dans l’ordre que tu veux, signale chacun.', 'Reviens SEUL à la salle des trophées pour la version complète.'],
    missions: ['alvan1', 'alvan2', 'alvan3', 'alvan4', 'alvan5', 'alvan6'] },
  { id: 'c2-others', chapter: 2, name: 'Wyman & Vicki', role: 'Rencontres du motel', img: 'motel',
    tips: ['Wyman : aide-le sur le parking tant qu’il y est.', 'Les voitures de Wyman ne concernent que l’édition Ultimate.'],
    missions: ['check-wyman', 'wyman-ultimate', 'vicki'] },
  { id: 'c2-gangs', chapter: 2, name: 'Repaires de gangs', role: 'Opérations illégales', img: 'heist',
    tips: ['Prends tous les objets de valeur : sinon le repaire ne compte pas.', 'Farm Fix après la mission de Kyle : c’est le même endroit.', 'Enregistre les véhicules gagnés pour ne pas les perdre.'],
    missions: ['fishing-shacks', 'fishing-rifle', 'exotic', 'sunrise', 'brooks', 'farmfix'] },
  { id: 'c2-range', chapter: 2, name: 'Rodgers Ranch', role: 'Stand de tir : 24 médailles d’or', img: 'range',
    tips: ['Achète le laissez-passer (5 $) : les épreuves apparaissent ensuite.', 'Market en premier : pistolet partout, la vitesse compte plus que la précision.', 'Chaque épreuve tentée augmente déjà un peu ta concentration.', 'Nightmare KZ-59 après les 24 ors (2 630 $).'],
    missions: ['range-access', 'range-market', 'range-zombie', 'range-hunt', 'range-saloon', 'range-cops', 'range-alien', 'nightmare'] },
  { id: 'c2-secrets', chapter: 2, name: 'Secrets & bonus permanents', role: 'Santé, endurance, concentration', img: 'secrets',
    tips: ['OVNI : les 3 parties avec le même personnage.', 'Final Flush ne donne le bonus qu’à un personnage (GTA Base suggère Lucia).', 'Méditations : chaque lieu, une fois avec chaque personnage.'],
    missions: ['ufo1', 'ufo2', 'ufo3', 'hell', 'flush', 'mushroom', 'meditation'] },
  { id: 'c2-leisure', chapter: 2, name: 'Loisirs & collections', role: 'Facultatif, sans urgence', img: 'leisure',
    tips: ['Rien ne presse : ces activités restent disponibles après le chapitre 2.'],
    missions: ['animal', 'boone', 'gellhorn-race', 'drone', 'golf', 'fishing', 'clubs', 'basket', 'submarine', 'collections', 'scan', 'shops', 'stunts', 'stunt-east', 'stunt-west'] },
  { id: 'c2-final', chapter: 2, name: 'Avant de partir', role: 'Contrôle avant Checking Out', img: 'final',
    tips: ['Vérifie les sabliers, puis fais une sauvegarde manuelle séparée.'],
    missions: ['33', 'pre-depart'] },

  /* ------------------------------------------------------------ CHAPITRE 3 */
  { id: 'c3-story-ct', chapter: 3, name: 'Jason & Lucia — histoire', role: 'Missions principales à Vice City', img: 'story',
    tips: ['Welcome to Vice City d’abord : ça donne l’appartement.', 'Here, Kitty Kitty arrive après la partie 1 de Dubious Provenance.', 'Boobie Time débloque les bijouteries de Yasmani.'],
    missions: ['c3-s01', 'c3-s02', 'c3-s03', 'c3-s04', 'c3-s04b', 'c3-s05', 'c3-s06', 'c3-s07', 'c3-s08', 'c3-s09', 'c3-s10', 'c3-s11', 'c3-s12', 'c3-s13', 'c3-s14', 'c3-s15', 'c3-s16', 'c3-s17', 'c3-s18', 'c3-s19', 'c3-s20', 'c3-s21', 'c3-s22'] },
  { id: 'c3-apt', chapter: 3, name: 'L’appartement de Bayside', role: 'À faire dès ton arrivée', img: 'urgent',
    tips: ['Ordinateur de la chambre → garage de Del Rio Boulevard : Growler gratuite.', 'Ramasse les 2 magazines.', 'Ouvre le post « 1010 Murals » dès qu’il apparaît.', 'Tout disparaît quand tu quittes l’appartement (début du chapitre 4).'],
    missions: ['c3-laptop', 'c3-mags', 'c3-murals'] },
  { id: 'c3-raul', chapter: 3, name: 'Raul — le casse du cartel', role: 'Préparatifs puis casse final', img: 'heist',
    tips: ['Les préparatifs s’enchaînent dans l’ordre de la liste.', 'Ne lance The Cartel Heist qu’après le contrôle de l’appartement.'],
    missions: ['c3-h01', 'c3-h02', 'c3-h03', 'c3-h04', 'c3-h05', 'c3-h06', 'c3-h07', 'c3-h08'] },
  { id: 'c3-yasmani-ct', chapter: 3, name: 'Yasmani', role: 'Bijouteries : 20 000 $', img: 'money',
    tips: ['Casa de Empeño en premier (pas de porte arrière).', 'Livre le bijou tout de suite : tu reçois le Snap Gun.', 'Puis Richardson et Donovan Banks par la porte arrière.', 'Ne meurs pas avec le butin : tout serait perdu.'],
    missions: ['c3-yasmani'] },
  { id: 'c3-tyrone', chapter: 3, name: 'Tyrone', role: 'Labos de Kitty Litter', img: 'gang',
    tips: ['Détruis les labos au fur et à mesure (2 000 à 2 500 $ chacun).', 'Spin On This se débloque quand tu en as détruit assez.'],
    missions: ['c3-kittylabs', 'c3-spin'] },
  { id: 'c3-yago-ct', chapter: 3, name: 'Yago', role: 'Le pilote (Jason)', img: 'yago',
    tips: ['Join a Street Race → Bumper to Bumper.', 'Attends le SMS, puis fonce : Race Against Yago est limitée dans le temps.', 'Brother to Brother arrive quelques jours après.'],
    missions: ['c3-yago1', 'c3-yago2', 'c3-yago3', 'c3-yago4'] },
  { id: 'c3-kyle', chapter: 3, name: 'Kyle', role: 'Fin de sa quête', img: 'kyle',
    tips: ['Sauvegarde avant d’y aller : le choix final change la récompense.'],
    missions: ['c3-buddy'] },
  { id: 'c3-billy', chapter: 3, name: 'Billy', role: 'Braquage au centre commercial', img: 'money',
    tips: ['Viens seul et bien armé, derrière le Malibu (Ocean Beach).'],
    missions: ['c3-mallrats'] },
  { id: 'c3-extra', chapter: 3, name: 'Facultatif', role: 'Utile, sans urgence', img: 'leisure',
    tips: ['Project Rumba : sauvegarde avant de t’asseoir sur la chaise.'],
    missions: ['c3-wheels', 'c3-rumba'] },
  { id: 'c3-final-ct', chapter: 3, name: 'Avant le chapitre 4', role: 'Contrôle avant Ocean Beach', img: 'final',
    tips: ['Vérifie les sabliers et fais une sauvegarde manuelle séparée.'],
    missions: ['c3-sablier', 'c3-pre'] },
];
