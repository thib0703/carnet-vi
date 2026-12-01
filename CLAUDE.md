# Projet : Carnet VI — compagnon de progression GTA VI

## Objectif
Développe une vraie application mobile en français, utilisable sur iPhone (et idéalement Android), pour accompagner ma partie PS5 de Grand Theft Auto VI. Ce n'est pas le jeu lui-même, mais un guide interactif pour terminer intelligemment chaque chapitre sans manquer les missions temporaires, récompenses uniques, véhicules, secrets, armes et améliorations permanentes.

Commence par le chapitre 2. Le fichier missions.json contient les 103 fiches du carnet actuel, 89 sous-objectifs et les états de départ connus. Utilise ce fichier comme base réelle de données, pas de fausses données de démonstration. Ne modifie pas les identifiants stables ni les validations déjà connues. Conserve les anciens numéros comme historique, sans attribuer arbitrairement un ancien numéro à une nouvelle mission. Ce carnet n'est pas le compteur officiel du 100 % du jeu.

## Stack et réalisation
- Inspecte le dépôt existant et ses conventions avant de toucher aux fichiers. Si c'est un projet vide, crée une app Expo / React Native avec TypeScript, adaptée iOS et Android (ou une stack déjà en place si elle est pertinente).
- Architecture modulaire : écrans, composants réutilisables, catalogue JSON, couche de persistance locale, modèles typés, logique de progression indépendante de l'UI.
- Fonctionnement hors ligne pour la checklist et tous les guides intégrés ; connexion seulement pour consulter des sources externes ou mises à jour explicites.
- Aucune inscription, aucune publicité, aucune collecte de données ; pas besoin de lier le PSN.
- Prépare une navigation mobile, états vides, chargement, erreurs de sauvegarde, accessibilité, zones tactiles confortables, support encoche et tailles iPhone.
- Ne recrée pas l'interface propriétaire du jeu : identité originale d'application compagnon, esthétique nocturne tropicale premium, fonds sombres, accents rose/violet/cyan, icônes lisibles. Pas de logos ou d'assets de jeu non autorisés.
- Implémente réellement l'application, les données, la navigation et la sauvegarde. Ne t'arrête pas à un plan ou à des maquettes. Lance les tests et donne les commandes exactes pour la lancer sur mon iPhone, puis la compiler selon le contexte de mon environnement.

## Navigation et écrans
1. **Accueil / tableau de bord** : pourcentage d'objectifs prioritaires (distinct du 100 % officiel), fait/restant, sous-objectifs, étapes urgentes, prochaine mission recommandée, progression par personnage, 6 véhicules Moses, 24 médailles de tir. Bouton reprendre la dernière fiche.
2. **Checklist** : catégories dépliables et réordonnables si utile, recherche instantanée par nom FR/EN, personnage, véhicule ou récompense ; filtres À faire, Terminée, En attente, À vérifier, Prioritaire, Missable, Récompenses uniques, Facultatif. La case valide la fiche ; toucher le nom ouvre le guide, sans cocher par erreur. Sous-objectifs individuels et états partiels.
3. **Fiche de mission détaillée** (voir spécification ci-dessous) : accessible en un toucher, navigation précédente/suivante, fiche épinglable, commentaires personnels.
4. **Préparation / inventaire** : liste du matériel nécessaire pour la prochaine mission, matériel conseillé, voiture adaptée, armes/munitions/protection/consommables si pertinents et vérifiés ; cases de préparation distinctes des cases de réussite. Ne pas supposer que le joueur possède déjà un objet. Ne jamais rendre obligatoire une amélioration facultative.
5. **Carte / plans** : repères et schémas tactiques originaux, lieux à visiter, point de départ, objectif, itinéraire, emplacement du véhicule/objet, sortie/retour. Ajouter vues par mission et carte générale lorsque des positions fiables existent. Utiliser uniquement des ressources fournies/autorisées ou des schémas originaux ; ne pas inventer des coordonnées ou reproduire une carte propriétaire. Si localisation inconnue : indiquer « repère à confirmer » et donner une description textuelle fiable.
6. **Progression et sauvegarde** : historique, statistiques, notes, exporter/importer JSON, bouton « Copier mon bilan » qui génère un texte clair pour ChatGPT ou Claude. Support importer une sauvegarde JSON de mon ancien carnet si compatible ; ne pas écraser les validations sans confirmation. Réinitialisation avec confirmation.

## Une fiche de mission doit être un VRAI guide
Chaque mission comporte les éléments pertinents ci-dessous, pas seulement 2 ou 3 conseils généraux. Préférer une fiche structurée lisible à une longue page de texte.

### Informations
- Titre officiel en français et anglais si confirmé ; catégorie/personnage, chapitre, statut, récompenses.
- Difficulté estimée avec justification, durée estimée seulement si fiable.
- Objectifs de la mission et sous-objectifs exacts, conditions d'accès, prérequis, personnage jouable, heure/conditions particulières, point de non-retour.
- Ce qui peut être manqué définitivement, et différence entre indispensable, recommandé, et facultatif.
- Où aller : zone, nom du repère, marquage carte et chemin dans le menu. Coordonnées seulement si vérifiées.

### Préparation : matériel obligatoire et recommandé
- Distinguer visuellement « Indispensable », « Recommandé » et « Optionnel ».
- Armes adaptées dans le jeu, munitions, protection, consommables, équipement de mission, véhicule (voiture, moto, bateau selon les besoins), budget en dollars du jeu si connu, outils ou objets uniques.
- Pour chaque objet : quantité ou niveau si confirmé, comment l'obtenir, où l'acheter, et pourquoi il est utile. Si aucun matériel n'est requis, l'indiquer explicitement ; si inconnu, marquer à vérifier.
- Liste à cocher de préparation, utilisable avant de partir, et pas de conseil artificiel applicable à toutes les missions.
- Matériel/commandes dans le contexte du jeu PS5 uniquement. Aucun conseil de mise en œuvre dans le monde réel.

### Plans et variantes de réussite
- **Plan A — recommandé** : approche la plus simple/fiable pour terminer, avec déroulé étape par étape.
- **Plan B — alternatif** : approche discrète ou approche directe selon ce que permet réellement la mission, avantages, risques et conditions. Pour une mission à choix forcé, préciser qu'il n'y a pas d'alternative connue plutôt que l'inventer.
- **Plan C — secours** : quoi faire si détecté, véhicule perdu, objectif manqué, santé faible, échec du mini-jeu, poursuite, code non trouvé ou autre problème pertinent.
- Affiche un onglet ou des cartes « Plans » pour passer d'une approche à l'autre. Ajoute, lorsque pertinent et fiable, un plan schématique original avec points numérotés et légende : départ, repérage, chemin recommandé, objectif, retour/issue. Montrer les étapes et repères du jeu, sans fausse précision.
- Détailler les choix de dialogue et décisions de jeu : payer ou négocier, aider ou non, prendre/libérer/laisser un objet, conséquences et récompenses connues. Indiquer clairement le choix optimal pour mon objectif : ne rien rater et obtenir les bonus rares.

### Déroulement, conseils et validation
- Découper en « Avant de partir », « Sur place », « Objectif », « Sortie / retour », « Après la mission » si applicable.
- Chaque étape contient une action claire ; possibilité de cocher les sous-objectifs utiles sans valider toute la mission.
- Codes de coffre, énigmes, objets cachés et commandes PS5 : fournir uniquement des valeurs exactes et confirmées. Bouton « Afficher la solution » pour les spoilers facultatifs (code ou énigme).
- Erreurs fréquentes, points de vigilance, risques de perdre une récompense, astuces en cas de difficulté.
- Critère de réussite explicite : quel message, quel indicateur ou quel objet reçu permet de savoir que la mission est réellement terminée.
- Récompense : argent dans le jeu, arme, véhicule unique, bonus permanent, déblocages ou mission suivante, si confirmé.
- Afficher les sources consultables, date de vérification et niveau de fiabilité. Une information inconnue reste « À vérifier » ; ne jamais inventer un emplacement, un code, une récompense, un prérequis, un itinéraire ni prétendre avoir vérifié une source inaccessible.

## Organisation du chapitre 2
Utilise toutes les catégories déjà définies dans missions.json. Elles incluent : choses à ne pas manquer, Moses, Dunk, Kyle, histoire, Alvan West, personnages secondaires, bonus permanents et secrets, stand de tir Rodgers Ranch, braquages importants, motel et objets rares, loisirs et collections facultatifs, contrôle final avant le chapitre 3.

- Moses : à ce stade le carnet contient 5 véhicules sur 6 validés et Nightblade en attente. Conserve les états existants, ne simule pas une nouvelle progression.
- Dunk : Scattered Pines déjà signalé terminé. Conserver les autres états tels qu'ils sont dans le catalogue.
- Kyle : distinguer choix, missions et amélioration permanente si vérifiée.
- Rodgers Ranch : 6 parcours de 4 niveaux = 24 médailles d'or, chacune peut être cochée individuellement. Guide adapté au type de cible/parcours, arme et difficulté s'ils sont confirmés. Récompense unique à suivre séparément.
- Histoire : préserver les 7 fiches confirmées et différencier le prochain objectif principal du reste.
- Loisirs (courses, golf, pêche, basket, clubs, etc.) : visibles mais désactivables dans la progression prioritaire ; je préfère les missions et récompenses utiles, sans être forcé de faire les activités répétitives.
- Départ chapitre 3 : récapitulatif des objectifs sensibles au temps, état des vérifications et avertissement non bloquant. Ne pas affirmer qu'une activité est réellement missable si ce n'est pas vérifié.

## Données, structure et enrichissement
missions.json est la base du catalogue (schéma 1) :
- groups : id, title, description, icon
- missions : id, g (identifiant groupe), title, status (todo/done/wait/verify), priority (urgent/important/reward/optional), where, steps[], tip, reward, source[] ; sub[] et medal facultatifs
- sources : id, label, url
- historicalCompletedIds : ancien suivi dont les correspondances ne sont pas toutes connues.

Normalise les données, garde les IDs et toutes les informations existantes. Sépare catalogue (immuable, versionné) et progression de la personne (modifiable, persistante). Ajoute progressivement des champs typés :
chapter, englishTitle?, character?, difficulty?, duration?, prerequisites[], timeWindow?, missable (yes/no/unknown), locationDescription, mapPoints[], equipmentRequired[], equipmentRecommended[], equipmentOptional[], plans[{id,title,conditions,steps[],advantages[],risks[],fallback}], choices[], spoilerSolutions[], commonMistakes[], completionCriteria[], rewardDetails[], unlocks[], verification {status,date,sources,notes}. Pour les sous-objectifs, attribue des IDs stables plutôt que de dépendre d'un index.

Lis le catalogue entier et enrichis les fiches par lot à partir de sources véritablement consultées. Si accès web disponible, vérifier les guides cités et chercher des sources plus fiables (avec date et URL exactes) en cas de doute ; respecter la fidélité réelle au jeu et rédiger les conseils avec tes propres mots. Si inaccessible, conserver les données existantes comme base non garantie et signaler les éléments à vérifier. Pas de plans génériques répétés ou de fausses coordonnées. Ne jamais faire passer une fiche non enrichie pour une fiche complète. Prioriser les objectifs temporaires, puis Moses, Dunk, Kyle, missions restantes, tir et secrets, avant les loisirs. Concevoir le format de façon à ajouter les chapitres 1, 3 et suivants sans réécrire l'application.

## Logique de progression
- Statut initial fourni par le JSON uniquement au premier lancement. Préserver les données de l'utilisateur lors des mises à jour.
- Une mission avec sous-objectifs est terminée lorsque tous les sous-objectifs sont cochés (une action explicite peut tout cocher). Décocher un sous-objectif remet automatiquement la mission en cours. La mise en attente ne doit jamais effacer les coches partielles.
- Note, favoris, matériel préparé, sauvegarde choisie, progression et dernière fiche consultée persistent même après fermeture et redémarrage de l'app.
- Compter les missions distinctes et les sous-objectifs distinctement. Aucun double comptage. Le pourcentage principal ignore les loisirs facultatifs ; afficher aussi le total global séparément. N'attribuer aucun pourcentage officiel GTA VI au carnet.
- Permettre l'ajout personnel de missions/notes sans modifier le catalogue original.
- Ajouter une fonction « prochaine étape » basée sur les dépendances confirmées, l'expiration et les missions prioritaires, et non uniquement sur l'ordre arbitraire du catalogue.

## Critères d'acceptation avant de livrer
- 103 fiches importées exactement une fois, 89 sous-objectifs initiaux, 23 fiches déjà marquées terminées dont 21 sur 85 priorités ; les états incertains restent distincts.
- Chaque fiche est ouvrable, inclut ses informations actuelles, ses plans et catégories d'équipement lorsque fiables, et ne masque pas les informations absentes.
- Recherche / filtres / navigation / statut / sous-objectifs / préparation / notes / export-import fonctionnent.
- Les coches restent après redémarrage et n'affectent pas d'autres missions ; les données importées sont validées et une sauvegarde ne peut pas écraser silencieusement les données.
- Tester le déroulé sur petite largeur iPhone : aucun débordement horizontal, détails scrollables, boutons faciles à toucher, compteurs cohérents.
- Tests unitaires de calcul des compteurs, persistance, sous-objectifs, import et migration ; test manuel de l'ouverture d'une fiche et du redémarrage.
- Rendu visuel mobile soigné et pas une simple page web statique.
- Fournir README, procédure de lancement sur iPhone, commandes de build/test, limites des guides et prochaines étapes d'enrichissement. Ne pas publier sur l'App Store ou un service public sans autorisation.
