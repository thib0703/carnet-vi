# Carnet VI — compagnon de progression GTA VI (chapitres 2 et 3)

Application mobile en français, hors ligne, sans compte, sans publicité, sans collecte de données. Ce n’est pas le jeu : c’est un carnet de route pour terminer le chapitre 2 sans rater les missions temporaires, les récompenses uniques et les bonus permanents. **Ce carnet n’est pas le compteur officiel du 100 % du jeu.**

## Nouveautés (01/12/2026)

- **Coffres et codes** (Carte → Coffres, ou raccourci sur l’accueil) : 35 coffres et claviers rangés par zone, avec emplacement, indice en jeu, code masqué, fiabilité (2 sources / 1 source / variable) et case « ouvert » sauvegardée. Sources : All Things How (maj. 26/11/2026), Beat Cop (19/11/2026), Beebom, PowerPyx.
- **« Dans cette mission »** en haut de chaque fiche : coffre éventuel (avec code masqué), récompenses et objets uniques, caractère manquable, nombre de choix et conseils.
- **Chapitre 3 (Vice City)** : 46 fiches classées de l’indispensable au facultatif (À ne pas rater → Histoire → Casse du cartel → Gros gains → Yago → Facultatif → Avant le chapitre 4), guides vérifiés (`data/missions-ch3.json`, `src/domain/guides/chapter3.ts`).
- **Vue joueur** : sélecteur de chapitre, carte « À faire maintenant », liste « À ne pas rater » à cocher directement, mode d’emploi au premier lancement, fiche en une seule page (En bref → À cocher → Comment faire → Tes choix → Codes → Repérage → Pièges → C’est fini quand… → détails repliables).
- **Mode sans spoil** (activé par défaut) : conséquences des choix et codes cachés jusqu’au toucher.

## Ce qui est livré

| Écran | Contenu |
|---|---|
| Accueil | % d’objectifs prioritaires (loisirs exclus par défaut), fait/restant, sous-objectifs, urgents, prochaine étape recommandée, prochain objectif d’histoire, progression Lucia/Jason, 6 véhicules Moses, grille des 24 médailles d’or, « Reprendre », fiches épinglées |
| Checklist | 13 catégories dépliables et réordonnables, recherche FR/EN/personnage/véhicule/récompense, filtres À faire · Terminée · En attente · À vérifier · Prioritaire · Urgent · Missable · Récompenses uniques · Facultatif. La case valide ; le nom ouvre le guide. Sous-objectifs dépliables |
| Fiche | statut, épingle, notes, préc./suiv., faits (personnage, difficulté justifiée, manquable…), sous-objectifs, onglets Infos · Préparer · Plans (A/B/C, choix, schéma) · Déroulé (codes masqués) · Récompenses · Sources (fiabilité + date) |
| Préparer | matériel Indispensable / Recommandé / Optionnel de la prochaine mission, cases de préparation séparées de la réussite |
| Plans | schémas tactiques originaux par mission, carte générale par zones (sans coordonnées), récap avant le chapitre 3 (non bloquant) |
| Bilan | stats, réglages, sauvegarde PS5 suivie, notes, Copier mon bilan, export/import JSON avec aperçu, fiches personnelles, historique, réinitialisation en deux étapes |

## Données

- `data/missions.json` : ton carnet d’origine, **non modifié** (103 fiches, 89 sous-objectifs, 23 terminées dont 21 sur 85 prioritaires).
- `src/domain/guides/*.ts` : enrichissement typé, séparé du catalogue. 59 fiches « Guide enrichi », 25 « partiel », 19 « de base » (dont 17 loisirs). Chaque fiche affiche son niveau, ses sources et la date de vérification (1er décembre 2026). Une info non trouvée reste « à vérifier ».
- Sous-objectifs : IDs stables `mission:slug` (ex. `range-market:maitre`), indépendants de l’ordre.
- Progression (schéma 2) séparée du catalogue ; statut du JSON utilisé seulement au premier lancement ; nouvelles fiches ajoutées sans toucher aux validations ; copie de secours automatique.

### Contradictions entre sources (signalées dans les fiches)
- Note de Linda : ~900 $ croissants (GTADb, GTA Base) contre 1 500 $ (GTA How To).
- Paiement de Kyle (produits chimiques) : 1 250–1 500 $ (gta6heists) contre 1 000 $ (GTA Base).
- Personnage de Mr. Mangrove : Jason (VGC) contre « celui des quêtes précédentes » (PowerPyx) ; ton carnet disait Lucia.
- Kingpin Bowling : coffre à la bombe collante (GTA Base) ou code 0300 (All Things How) ; manquable selon GTA How To, réapparaît au chapitre 3 selon GTA Base.
- Site de l’OVNI : près du pont des Shoeless Keys (GTA Base) contre bunker de Pelican Valley (ton carnet). Code du clavier propre à ta partie.

## Commandes

```bash
npm install          # react, react-dom, esbuild, typescript, playwright
npm run icons        # génère public/*.png (une fois)
npm run build        # → dist/ (index.html autonome + manifeste + service worker + icônes)
npm test             # 38 tests unitaires (bun) : compteurs, persistance, sous-objectifs, import, migration
npm run typecheck    # TypeScript strict sur domaine + stockage
npm run e2e          # 79 vérifications Playwright sur 320, 375 et 393 px + redémarrage
```

## Installer sur ton iPhone

**Option 1 — tout de suite :** ouvre le lien de l’aperçu publié dans Safari. Pratique pour essayer ; mais le stockage d’un aperçu intégré n’est pas garanti durablement → exporte ton JSON régulièrement.

**Option 2 — vraie app hors ligne (recommandé) :** héberger `dist/` en HTTPS, puis Safari → Partager → **Sur l’écran d’accueil**. L’app s’ouvre alors en plein écran, fonctionne sans réseau et garde sa progression.

```bash
# Test sur le Wi-Fi local (Windows : même réseau que l’iPhone)
npm run build && npm run serve       # puis http://<IP-du-PC>:8080 sur l’iPhone
```
Le service worker (hors ligne) exige HTTPS : en local en HTTP l’app marche mais sans cache hors ligne. Pour HTTPS, publie `dist/` sur un hébergement statique (par exemple GitHub Pages, comme pour tes autres projets) — **non fait ici sans ton autorisation**, car ce serait une publication publique.

> Sur iPhone, l’app installée sur l’écran d’accueil a un stockage séparé de Safari : choisis un seul endroit et utilise « Exporter JSON » / « Importer » pour transférer.

**Version native (App Store / TestFlight)** : non réalisée — l’environnement de développement n’avait pas d’accès réseau pour installer Expo. Le domaine (`src/domain`, `src/storage`) est en TypeScript pur, réutilisable tel quel dans un projet Expo : seule la couche `src/ui` serait à réécrire en React Native, et `browserKV` à remplacer par AsyncStorage.

## Limites et prochaines étapes d’enrichissement
- 19 fiches de base : 17 loisirs + « Vicki — danse spéciale » et « Chapeau de cowboy », introuvables dans les sources consultées.
- Pas de coordonnées de jeu ni de carte propriétaire : schémas relatifs d’après les descriptions (11 fiches), sinon description textuelle.
- Moteur testé : Chromium en émulation iPhone (WebKit indisponible dans l’environnement) — à valider sur l’appareil.
- À ajouter : chapitres 1 et 3 (`chapter` est un champ du catalogue ; ajouter un JSON + un fichier de guides suffit), schémas des effigies de Kirk, détail du combat Circles of Hell, montants de revente de Dunk.
