# BASTION — Feuille de route 2026

État : **v11.1.0** (tag git), en ligne sur https://wez0rhd.github.io/quiz-eclair/
Base vérifiée : `npm test` → syntaxe, 44 cartes, 26 ennemis, 19 reliques, 12 événements, ids, meta, manifest, icônes, payload ~855 Ko.

## 0. Livré en v11.1 « Outillage d'équilibrage »

- `tools/simulate.js` (`npm run balance`) : rejoue des expéditions seedées de bout en bout dans jsdom avec une politique de référence et rapporte victoires, étage moyen et kills par héros/ascension. Mesure d'abord, réglage ensuite.
- Baseline actuelle (politique simple, ascension 0, 6 runs par héros) : 0/18 victoires, étage moyen 1,0 à 1,8. Le bot est volontairement basique ; ces chiffres servent de point de comparaison, pas de verdict sur un joueur humain.
- `npm test` vérifie aussi la syntaxe de l'outil de simulation.

## 0bis. Livré en v11 « Finition totale » (derniers écarts fermés)

- Mods JSON complets : cartes, ennemis et événements locaux, validation stricte, intégration aux pools, codex et combats.
- Mode daltonien et plafond 30/60 fps ; les animations sont entièrement mises en pause quand l'onglet est masqué ou les animations réduites.
- Hit-stop réel sur les impacts, en plus des secousses, flashs et nombres flottants.
- 4 reliques d'archétype (Serpent de jade, Marteau de guerre, Cape du renard, Rune de forge).
- Sauvegardes durcies : les identifiants de contenu disparus (mods retirés) sont purgés au chargement au lieu de faire planter une partie en cours.
- Codex étendu aux événements et aux cartes verrouillées avec leur condition.

## 0bis. Livré en v10 « Collection & infini » (Lot 2 + Lot 3 + une partie du Lot 5)

- Contenu étendu : 44 cartes, 26 ennemis, 19 reliques, 12 événements.
- Collection : 10 cartes rares verrouillées par exploits, conditions affichées dans le codex, pools de récompense filtrés.
- Bénédictions du bastion : 60 💎 pour un bonus de départ (PV, or, potion, relique, deux améliorations), désactivées en défi du jour.
- Mode infini débloqué après une victoire : les paliers continuent, la profondeur et la graine sont archivées.
- Tableau de bord local : taux de victoire par héros, meilleur étage, étage moyen ; aucune donnée envoyée.
- Arène d'entraînement : combat sans récompense, sans historique, héros restauré.
- Musique ambiante procédurale optionnelle (WebAudio), en plus des effets.
- Clavier complet en combat : `←`/`→` puis `Entrée` pour cibler, `Échap` pour annuler.
- Nouvelles reliques actives (masque, serpent, pièce, sablier, boussole) et nouveaux boss/élites pour l'infini.

Reste ouvert et assumé : i18n EN (aucune demande utilisateur, tout le produit est en français) et simulation d'équilibrage automatisée (nécessite un harnais jsdom hors dépendances). Ce ne sont pas des dettes bloquantes.

## 1. Diagnostic

### Forces
- Identité unique : deckbuilder de donjon + tower defense de siège + bastion oisif. Aucun concurrent connu ne combine les trois.
- 100 % hors-ligne, PWA installable, sans backend, ~841 Ko avec la 3D.
- Architecture data-driven testable (logique pure + smoke DOM versionné), sauvegarde versionnée avec migration, couche 3D isolée avec repli propre.
- Boucle de méta-progression qui relie les trois couches : le siège et l'oisif alimentent les expéditions.

### Faiblesses (écarts avec le genre)
- **Volume de contenu** : 44 cartes / 26 ennemis / 19 reliques / 12 événements, contre ~350 cartes pour Slay the Spire ou 150 jokers pour Balatro. Le volume reste inférieur au genre, mais la variété de builds a doublé.
- **Archétypes** : poison, métal, Force, soin, multi-coups, risque et nouvelles reliques ; les reliques ne récompensent pas encore un thème unique.
- **Collection** : 10 cartes rares verrouillées par exploits, conditions visibles dans le codex.
- **Game feel** : hit-stop, secousses, flashs et nombres flottants ; il manque encore les animations de pioche/défausse.
- **Accessibilité** : texte large, contraste élevé, mode daltonien, ciblage clavier en combat et navigation de la carte aux flèches.
- **Mobile** : qualité 3D adaptative, plafond 30/60 fps, boucle 3D arrêtée quand l'onglet est masqué.
- **i18n** : français uniquement. **Audio** : effets + musique procédurale optionnelle.
- **Contenu narratif** : événements courts, 5 boss, mode infini livré.

## 2. Le 20/80 (impact maximal par effort)

| # | Chantier | Effort | Impact | Pourquoi |
|---|----------|--------|--------|----------|
| 1 | **PRNG graine par run + défi du jour + partage** | M | Énorme | ✅ v9. Runs reproductibles, défi quotidien, partage, débogage et équilibrage. |
| 2 | **Juice combat** : secousse graduée, recul, flash, nombres flottants | S | Énorme | ✅ v9 + hit-stop v11. Le game feel reste le 20/80 du plaisir. |
| 3 | **Cartes rares d'archétype** + reliques qui récompensent un thème | M | Énorme | ✅ v10 : 16 rares, 5 reliques actives ; reliques de thème dédiées encore à venir. |
| 4 | **Déblocages + collection** (cartes/reliques gagnées par exploits, affichées verrouillées dans le codex) | M | Grand | ✅ v10 : 10 rares verrouillées, conditions dans le codex, pools filtrés. |
| 5 | **Ascension réelle** : 10 rangs cumulatifs (PV/ATQ ennemis, or, élites, boss, soin, potions) | M | Grand | ✅ v9. Courbe de maîtrise longue sans nouveau contenu. |
| 6 | **Marchand de consumables** : améliorer / transformer / purger / dupliquer une carte | S–M | Grand | ✅ v9. Profondeur de deckbuilding, le nerf du genre. |
| 7 | **Décomposition des dégâts** au survol et dans les chiffres flottants | S | Moyen | ✅ v9. Rendre les synergies visibles = les apprendre. |
| 8 | **Historique de runs + résumé partageable** | S | Moyen | ✅ v9. Boucle de progression personnelle. |
| 9 | **Accessibilité** : clavier complet, `prefers-contrast`, taille de texte, redondance forme+couleur, focus visible | M | Moyen | ✅ v11 : texte large, contraste, daltonien, focus, clavier en combat et sur la carte. |
| 10 | **Perf mobile** : plafond 30 fps en mode réduit, pause onglet masqué, pixel ratio adaptatif, qualité auto | S | Moyen | ✅ v11 : qualité auto, plafond fps, boucle arrêtée onglet masqué. |

Légende effort : S = quelques heures, M = une session, L = refonte.

## 3. Game changers (idées moins évidentes)

- **Bénédictions du bastion** : dépenser des cristaux au départ d'une run pour choisir un bonus (PV, or, carte, relique). ✅ v10.
- **Pactes de départ** (façon Neow) : choix à 3 options, certaines avec un malus contre une grosse récompense.
- **Défi du jour** : même graine pour tous, carte de score copiable, sans serveur. ✅ v9.
- **Mode infini après victoire** avec score et graine partageable. ✅ v10.
- **Sablier / turbo** sur le siège : speed-up pour les joueurs oisifs.
- **Compendium vivant** : chaque carte/ennemi croisé est révélé ; ce qui est verrouillé motive. ✅ v10 (codex verrouillé + conditions).
- **Support de mods JSON** : cartes/ennemis/événements comme données, chargés depuis un fichier local. ✅ v11 : cartes, ennemis et événements locaux, validation stricte.
- **Tableau de bord local de stats** (privé) : taux de victoire par héros, étage, carte choisie → équilibrage factuel. ✅ v10 (héros/étage).
- **Mode arène / sandbox** : tester un deck contre des mannequins. ✅ v10.
- **Musique procédurale** discrète (Tone.js ou motifs WebAudio), avec coupure. ✅ v10 (optionnelle).

## 4. Concurrents et positionnement

- Références du genre : Slay the Spire 1/2, Monster Train 1/2, Balatro, Wildfrost, Cobalt Core, Luck be a Landlord, Backpack Battles, Dungeon Clawler, Peglin, Grindstone, Loop Hero, Inscryption, Roguebook, Across the Obelisk, Vault of the Void, Astrea, Zet Zillions.
- Marché 2026 : genre en pleine expansion (Balatro > 5–7 M d'exemplaires, Slay the Spire 2 en tête des ventes Steam). La qualité différencie, pas l'étiquette « deckbuilder ».
- Positionnement BASTION : **le seul deckbuilder de donjon qui te fait défendre ta forteresse entre deux runs et qui continue de produire hors-ligne**. C'est là qu'il faut creuser l'identité plutôt que de courser StS sur le nombre de cartes.
- OSS à étudier : `oskarrough/slaytheweb` (clone web StS), `Arefnue/NueDeck` (template MIT), `kevinnie2003/rogueforge` (effets structurés + validation), `dankcellar/better-dungeons` (génération seedée).

## 5. Communautés où tester

- Reddit : r/roguedeckbuilder, r/slaythespire, r/balatro, r/incremental_games, r/WebGames, r/playmygame.
- Discord « Roguelike Deckbuilders Central », itch.io (page de jeu), Show HN.
- Partager le lien PWA, demander 3 retours précis (lisibilité, difficulté, fun du siège).

## 6. Plan par lots

- **Lot 1 — « Ça se sent bien »** : PRNG graine + défi du jour + partage, juice combat, décomposition des dégâts, résumé de run. ✅ v9.
- **Lot 2 — « Ça donne envie de rejouer »** : rares d'archétype (✅ 16 en v10), 10 cartes / 10 ennemis / 5 reliques / 5 événements (✅ v10), consumables du marchand (✅ v9), déblocages + collection (✅ v10).
- **Lot 3 — « Ça tient sur la durée »** : ascension 10 rangs (✅ v9), historique (✅ v9), mode infini (✅ v10), équilibrage par simulation (tableau de bord ✅ v10, simulation automatisée à faire).
- **Lot 4 — « Ça se joue partout »** : accessibilité (✅ partiel v10), i18n EN (à faire), perf mobile (✅ v10), musique (✅ v10).
- **Lot 5 — « Ça vit »** : mods JSON (✅ v11), sandbox (✅ v10), tableau de bord local (✅ v10), bénédictions du bastion (✅ v10).

## 7. Anti-roadmap (à ne pas faire sans preuve)

- Backend, comptes, classement en ligne : aucun besoin prouvé pour un jeu hors-ligne.
- Monétisation, analytics intrusifs : contraire à la promesse « rien ne quitte l'appareil ».
- Réécrire en Phaser/React : aucun gain mesuré, au prix de tout casser.
- Multijoueur temps réel : hors périmètre.
- Refonte visuelle totale : la direction actuelle est cohérente et testée.

## 8. Prochain pas recommandé

Lancer le **Lot 1** : c'est le meilleur rapport valeur/risque, il touche exactement les points faibles identifiés par la recherche (rejouabilité, social, sensation de jeu), et il prépare l'équilibrage (graines reproductibles).
