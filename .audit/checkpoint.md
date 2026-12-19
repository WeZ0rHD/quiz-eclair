# Checkpoint audit — Quiz Éclair v11.1.0 (2026-12-15, BASTION « Outillage d'équilibrage »)

## V11.1

- **Simulation d'équilibrage** (`tools/simulate.js`, `npm run balance`) : rejoue
  des expéditions seedées de bout en bout dans jsdom avec une politique de
  référence, et rapporte victoires, taux, étage moyen et kills par héros et par
  ascension. Arguments : runs par case et ascension maximale.
- Baseline mesurée (ascension 0, 6 runs/héros) : 0/18 victoires, étage moyen
  1,0–1,8. Le bot est simple (il ne commerce pas, choisit la première
  récompense) : c'est un plancher de comparaison, pas une mesure humaine.
- Aucun réglage de balance n'a été appliqué à l'aveugle : on mesure d'abord.
- `npm test` vérifie aussi la syntaxe de l'outil.

## V11 (retour : « fait absolument tout intégralement... jusqu'à complétion totale finale »)

- **Mods JSON complets** : `{cards, enemies, events}` locaux, validation stricte
  et atomique (rien n'est appliqué si un élément est invalide), intégration aux
  pools de combat, au codex et aux salles ; ré-import du même pack supporté.
- **Accessibilité** : mode daltonien (palette bleu/orange) et plafond 30/60 fps
  dans les réglages, en plus de texte large et contraste.
- **Game feel** : hit-stop bref sur les impacts (gel des animations CSS + flash).
- **Reliques d'archétype** : Serpent de jade (+2 Poison), Marteau de guerre
  (+2 dégâts à 2⚡+), Cape du renard (+1 blocage), Rune de forge (2 cartes
  améliorées) → 19 reliques.
- **Optimisation** : la boucle 3D ne tourne plus du tout quand l'onglet est
  masqué ou les animations réduites, et respecte un plafond fps explicite.
- **Robustesse des sauvegardes** : au chargement, les cartes/reliques/potions/
  ennemis inconnus sont purgés (pack de mods retiré ailleurs), les récompenses
  et salles incohérentes réparées, un combat invalide est abandonné sans perdre
  l'expédition.
- **Tests** : smoke vérifie mods complets et rejets, reliques d'archétype,
  hit-stop, daltonien, plafond fps, purge de sauvegarde obsolète.

## V10 (retour : « reprend, continu termine et fait tous intégralement totalement prod ready »)

- **Contenu** : 44 cartes (+10), 26 ennemis (+10), 15 reliques (+5),
  12 événements (+5), 5 boss (hydre, titan) et nouveaux élites.
- **Collection** : `CARD_UNLOCKS` verrouille 10 rares par exploits (victoires,
  boss, sièges, étage, ascension) ; pools de récompense filtrés ; codex affiche
  la condition de chaque carte verrouillée.
- **Bénédictions du bastion** : 60 💎 au départ d'une run pour l'un des 5 bonus
  (PV, or, potion, relique, deux améliorations), choix déterministe par graine,
  désactivé en défi du jour et en arène.
- **Mode infini** : débloqué par la première victoire ; après l'étage 3, chaque
  boss repousse la limite au lieu de terminer la run ; profondeur et graine
  archivées, nouveau bouton d'accueil et bouton sur l'écran de victoire.
- **Tableau de bord local** : `meta.heroStats` (runs/victoires/meilleur étage
  par héros), taux global, étage moyen des 8 dernières runs. Aucune donnée
  envoyée ; dérivé de l'historique pour les anciennes sauvegardes.
- **Arène d'entraînement** : combat sandbox sans récompense, sans statistiques
  ni historique ; héros restauré à la fin, abandon propre.
- **Musique procédurale** : pad WebAudio quatre accords, optionnel (coupé par
  défaut), coupure à l'onglet masqué.
- **Accessibilité** : ciblage clavier `←`/`→` + `Entrée`/`Échap`, navigation
  de la carte aux flèches, en plus du clic ; texte large, contraste, focus,
  `aria-live`.
- **Mods JSON (cartes)** : import/export local d'un pack `{cards:{...}}`,
  validation stricte (identifiants, types, coûts, rareté, effets, statuts, noms
  sans HTML), ajout au codex/récompenses/boutiques, suppression complète.
  Les cartes de base ne peuvent pas être écrasées et l'import est bloqué pendant
  une expédition.
- **Robustesse** : normalisation heroStats/history/endless/sandbox/blessing,
  dérivation des stats manquantes depuis l'historique, pools et conditions
  validés par `npm test`.
- **Tests** : logic-check vérifie 44 cartes, 26 ennemis, 15 reliques, 12
  événements, les unlocks, les bénédictions, les marqueurs v10 et le budget ;
  smoke couvre bénédiction payée, ciblage clavier, dashboard, unlocks, mode
  infini et arène. Vérifié : `npm test` + smoke V10.

## V9 (retour : « continue et termine tous intégralement prod ready »)

- **Graines déterministes** : PRNG mulberry32 dont l'état (`run.rngState`) est
  sauvegardé ; carte, ennemis, butin, boutiques, événements et tirages de combat
  passent par `nextRand`/`randIntR`/`pickR`/`shuffle(..., nextRand)`. Une même
  graine rejoue exactement la même expédition, y compris après rechargement.
- **Défi du jour** : graine UTC (`DAAAAMMJJ`), équipement normalisé (forge et
  ascension ignorées), partage et historique marqués.
- **Partage** : lien `#r=GRAINE` qui ouvre directement le choix du héros, résumé
  de run copiable (héros, étage, kills, ascension, graine, URL), bouton sur les
  écrans de victoire/défaite.
- **Historique** : 8 dernières expéditions dans `meta.history`, panneau + overlay,
  graine rejouable (y compris en défi du jour) et lien copiable.
- **Ascension réelle 0–10** : table cumulative (PV/ATQ ennemis, or de départ,
  potions, soin après boss), rang figé dans la run ; 11 entrées testées.
- **Marchand** : services améliorer / transformer / dupliquer en plus de purge,
  cartes et potions ; une utilisation par service et par marchand.
- **Lisibilité et game feel** : `calcDmgInfo` (base, Force, Faiblesse,
  Vulnérabilité), ligne de calcul, nombres flottants DOM en repli 2D, secousses,
  flashs, sons ; `prefers-reduced-motion` respecté.
- **Contenu** : 6 rares d'archétype (Peste, Forteresse, Berserk, Faucheuse,
  Orage, Quitte ou double), soit 34 cartes.
- **Affichage** : texte large et contraste élevé persistés ; `applyDisplaySettings`
  centralisé ; la 3D peut démarrer après coup si on réactive les animations.
- **Perf 3D** : qualité adaptative (pixel ratio 2 → 1 si < 38 fps), pause onglet
  masqué, rendu toujours optionnel.
- **Robustesse** : normalisation des anciennes sauvegardes (seed/history/settings),
  `SAVE_VERSION` conservé à 2 pour ne pas casser les sauvegardes existantes.
- **Tests** : logic-check vérifie la table d'ascension, les constantes, les
  marqueurs de la v9 et la syntaxe ; smoke étendu (graine UI, RNG rejouable,
  services, réglages, historique, résumé, ascension, défi du jour, deep link).
  Vérifié : `npm test` (34 cartes, 16 ennemis, payload ~810 Ko) et smoke OK.

## V8 (retour : « continue tout, il manque plein de choses »)

- **Condition de victoire** : le donjon n'avait pas de fin ; conquérir les 3 paliers
  termine l'expédition, débloque l'Ascension suivante et ajoute un succès « Couronne ».
- **Son procédural WebAudio** (clics, coups, cartes, victoire, défaite), vibrations,
  interrupteur dans les réglages ; zéro asset audio.
- **Export / import de sauvegarde** en JSON (copie presse-papier et restauration),
  avec normalisation et migration à l'import.
- **Onboarding** premier lancement + aide (❔) et **barre de mise à jour PWA**
  (service worker en attente) + indicateur hors-ligne.
- **Accessibilité** : gestion du focus des overlays (ouverture/restauration),
  Échap protégé pendant les récompenses, labels des boutons.
- **Tests** : smoke étendu (intro, codex, son, prestige, potions, événement de
  forge différée, export/import, victoire). 11 succès vérifiés.

## V7 (retour : « je veux du 3D, des animations, du design, une vraie application »)

- **Three.js r149 vendorisé** (`vendor/three.min.js`, 608 Ko, hors-ligne via le SW) :
  couche 3D optionnelle, isolée dans `<script id="fx">`, branchée par un helper
  défensif `fx(...)` ; le jeu reste jouable si WebGL est indisponible.
- **Carte de donjon 3D cliquable** (raycasting) : joyaux par type de salle,
  arêtes, chemin parcouru, pion du héros animé ; liste compacte en dessous.
- **Arène de combat 3D** : créatures low-poly par ennemi, oscillation, impact,
  riposte, mort en dissolution, épée animée ; nombres de dégâts flottants.
- **Siège 3D** : voies, monstres qui avancent, tours et spire de mage,
  projectiles, particules de mort, cristal de noyau coloré par ses PV, secousses.
- **Bastion 3D ambiant** : îlot, donjon, tours, torches animées, cristaux en orbite.
- **Interfaces** : Codex (cartes/reliques/potions/ennemis/succès), inclinaison 3D
  des cartes au survol, réglage « réduire les animations » respecté par la 3D.
- **Tests** : le test d'intégration est maintenant versionné (`test/smoke.js`) ;
  le check de logique extrait les scripts par id, vérifie la syntaxe de la couche 3D
  et le budget de payload avec Three.js.

## V6 (retour : « trop basique »)

- **Carte de donjon ramifiée (DAG)** 7×4 générée par palier, arêtes SVG, chemin parcouru,
  nœuds disponibles ; remplace les deux portes aléatoires.
- **3 héros** (Lame/Ombre/Arcaniste) avec paquets de départ et passifs distincts.
- **Contenu** : 28 cartes (Épuisement, soin, énergie, Épines, Métal…), 16 ennemis (intentions
  poison/affaiblissement), **phases de boss** à 50 % de PV, 10 reliques, 6 potions.
- **Événements pilotés par les données** (7), effets structurés sérialisables, étapes et
  amélioration de carte différée, sauvegarde possible en cours d'événement.
- **Méta** : succès (10), réglages (animations, réinitialisation), ascension, stats étendues.
- **Migration de sauvegarde v1 → v2** (progression conservée, run incompatible abandonné).
- **Siège enrichi** : monstres blindés et soigneurs, renforcement des tours pendant le siège.
- Tests : logique (28 cartes, 16 ennemis, 5 bâtiments) + smoke complet (héros, carte, combat,
  boutique, événement, phase de boss, reprise, siège, migration) + captures.

## V5 (retour : « les mêmes jeux un peu nuls »)

- Bastion complet : roguelike de cartes + donjon + tower defense + idle, en un fichier.

## État

- Cœur de jeu remplacé : **Blitz 30 s** — viser l'emoji cible parmi des leurres,
  combos ×1→×5, erreur = −2 s, difficulté par progression (3×3 quelconque →
  3×3 même famille → 4×4 expert), bonus +1 s / 10 cibles d'affilée.
- Séquence déterministe par graine : blitz du jour (par date) et liens de défi
  `#b=SEED` rejouent exactement la même séquence pour tous les joueurs.
- Boucle virale en un tap : le partage contient le lien de défi ; l'arrivée
  affiche une bannière « Jouer le défi » (plus de code à recopier).
- Quiz emojis conservé en secondaire ; survie, défi quiz quotidien et saisie
  manuelle de code retirés de l'accueil (simplification).

## État

- Produit : jeu d'énigmes d'emojis PWA, en ligne sur https://wez0rhd.github.io/quiz-eclair/
- Version : v11.1.0 (tag git), dépôt https://github.com/WeZ0rHD/quiz-eclair
- Périmètre : usage interne, zéro backend, zéro donnée qui quitte l'appareil.

## Corrections de cette session (détail : registre_audit.csv)

- A1/A2 : écrans résultat et accueil ne rognent plus le contenu sur petit écran.
- A3 : service worker v2, navigations réseau d'abord (une mise en ligne est prise en compte immédiatement).
- A4 : codes de défi toujours 6 caractères A-Z0-9.
- A5 : 5 énigmes précisées (Spotify, Tour de France, Apollo 11, Amazon, Shrek).
- A6 : exemple visible sur l'accueil.
- A7 : score en aria-live, vies libellées.
- A8 : LICENSE MIT, package.json (`npm test`, `npm run icons`), tests étendus.

## Vérifications

- `npm test` (zéro dépendance) : syntaxe JS/SW/tools, 117 énigmes, logique de tirage,
  2000 codes générés, ids DOM, meta OG, dimensions PNG réelles vs manifest, budget payload.
- Parcours complet simulé (jsdom) : partie 10 manches, survie, code ami, pause d'onglet.
- Rendu réel headless Edge : accueil/manche/résultat en 390x844, 360x640 et 1280x800.
- En ligne : page, manifest, sw.js, icônes et og-image en HTTP 200 après déploiement.

## Volontairement hors périmètre (pas du reste-à-faire)

- Classement en ligne / comptes : backend disproportionné pour un usage interne ;
  les records locaux et les codes de défi couvrent le besoin.
- Analytics : refusé, cohérent avec « aucune donnée ne quitte ton appareil ».
- Version anglaise : public interne francophone ; à curer comme un nouveau contenu si besoin.

## Limite connue

- Pas de test sur téléphone physique dans cet environnement : rendu vérifié en Chromium
  headless (Edge) aux tailles ci-dessus, pas sur un appareil réel.

## Reprise

- Tout changement de contenu ou de code : `npm test`, bumper `CACHE` dans `sw.js`
  si les assets changent, commit + tag, push, vérifier l'URL en ligne.
- Régénérer les icônes si le logo change : `npm run icons`.
