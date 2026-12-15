# BASTION — Feuille de route 2026

État : **v9.0.0** (tag git), en ligne sur https://wez0rhd.github.io/quiz-eclair/
Base vérifiée : `npm test` → syntaxe, 34 cartes, 16 ennemis, 5 bâtiments, ids, meta, manifest, icônes, payload ~810 Ko.

## 0. Livré en v9 « Prod ready » (Lot 1 + une partie du Lot 3)

- Graine par run persistée (état PRNG dans la sauvegarde), jamais deux fois le même donjon par hasard.
- Défi du jour à graine UTC, équipement normalisé, sans ascension.
- Lien de partage `#r=GRAINE`, résumé de run copiable, historique des 8 dernières expéditions.
- Ascension réelle de 0 à 10 (PV/ATQ, or, potions, soin après boss), rang figé au départ.
- Marchand : améliorer, transformer, dupliquer, purger, acheter cartes et potions.
- Lisibilité : décomposition des dégâts, ligne de calcul, nombres flottants, secousses, sons.
- 6 cartes rares d'archétype (Peste, Forteresse, Berserk, Faucheuse, Orage, Quitte ou double).
- Réglages : texte large, contraste élevé, animations réduites, son ; qualité 3D adaptative.

Reste ouvert et assumé : Lot 2 (volume de contenu, collection/déblocages), mode infini, Lot 4 (i18n EN, musique, clavier de ciblage complet), Lot 5 (mods JSON, sandbox, tableau de bord local, bénédictions).

## 1. Diagnostic

### Forces
- Identité unique : deckbuilder de donjon + tower defense de siège + bastion oisif. Aucun concurrent connu ne combine les trois.
- 100 % hors-ligne, PWA installable, sans backend, ~810 Ko avec la 3D.
- Architecture data-driven testable (logique pure + smoke DOM versionné), sauvegarde versionnée avec migration, couche 3D isolée avec repli propre.
- Boucle de méta-progression qui relie les trois couches : le siège et l'oisif alimentent les expéditions.

### Faiblesses (écarts avec le genre)
- **Volume de contenu** : 34 cartes / 16 ennemis / 10 reliques, contre ~350 cartes pour Slay the Spire ou 150 jokers pour Balatro. Les parties deviennent répétitives après quelques heures.
- **Archétypes** : les 6 rares ajoutées ouvrent des plans (poison, métal, Force, soin, multi-coups, risque), mais les reliques ne récompensent pas encore un thème.
- **Pas de progression de collection** : tout est déverrouillé dès le départ.
- **Game feel** : secousses, flashs et nombres flottants sont là ; pas de hit-stop ni d'animations de pioche/défausse.
- **Accessibilité** : texte large et contraste élevé sont là ; il manque le ciblage clavier complet et un mode daltonien dédié.
- **Mobile** : qualité 3D adaptative et pause onglet masqué ; pas de plafond fps explicite.
- **i18n** : français uniquement. **Audio** : effets seulement, pas de musique.
- **Contenu narratif** : événements courts, boss peu variés (3), pas de mode infini après la victoire.

## 2. Le 20/80 (impact maximal par effort)

| # | Chantier | Effort | Impact | Pourquoi |
|---|----------|--------|--------|----------|
| 1 | **PRNG graine par run + défi du jour + partage** | M | Énorme | ✅ v9. Runs reproductibles, défi quotidien, partage, débogage et équilibrage. |
| 2 | **Juice combat** : secousse graduée, recul, flash, nombres flottants | S | Énorme | ✅ v9 (sauf hit-stop). Le game feel reste le 20/80 du plaisir. |
| 3 | **Cartes rares d'archétype** + reliques qui récompensent un thème | M | Énorme | ✅ partiel v9 : 6 rares ; reliques de thème à venir. |
| 4 | **Déblocages + collection** (cartes/reliques gagnées par exploits, affichées verrouillées dans le codex) | M | Grand | Raison de rejouer sans tricher la difficulté (leçon StS : la progression est du savoir et de la variété). |
| 5 | **Ascension réelle** : 10 rangs cumulatifs (PV/ATQ ennemis, or, élites, boss, soin, potions) | M | Grand | ✅ v9. Courbe de maîtrise longue sans nouveau contenu. |
| 6 | **Marchand de consumables** : améliorer / transformer / purger / dupliquer une carte | S–M | Grand | ✅ v9. Profondeur de deckbuilding, le nerf du genre. |
| 7 | **Décomposition des dégâts** au survol et dans les chiffres flottants | S | Moyen | ✅ v9. Rendre les synergies visibles = les apprendre. |
| 8 | **Historique de runs + résumé partageable** | S | Moyen | ✅ v9. Boucle de progression personnelle. |
| 9 | **Accessibilité** : clavier complet, `prefers-contrast`, taille de texte, redondance forme+couleur, focus visible | M | Moyen | ✅ partiel v9 : texte large, contraste, focus ; ciblage clavier et daltonien à faire. |
| 10 | **Perf mobile** : plafond 30 fps en mode réduit, pause onglet masqué, pixel ratio adaptatif, qualité auto | S | Moyen | ✅ partiel v9 : qualité auto + pause ; plafond fps explicite à faire. |

Légende effort : S = quelques heures, M = une session, L = refonte.

## 3. Game changers (idées moins évidentes)

- **Bénédictions du bastion** : dépenser des cristaux au départ d'une run pour choisir un bonus (PV, or, carte, relique). Relie l'oisif et la run là où StS/Balatro n'ont rien de tel.
- **Pactes de départ** (façon Neow) : choix à 3 options, certaines avec un malus contre une grosse récompense.
- **Défi du jour** : même graine pour tous, carte de score copiable, sans serveur. ✅ v9.
- **Mode infini après victoire** avec score et graine partageable.
- **Sablier / turbo** sur le siège : speed-up pour les joueurs oisifs.
- **Compendium vivant** : chaque carte/ennemi croisé est révélé ; ce qui est verrouillé motive.
- **Support de mods JSON** : cartes/ennemis/événements comme données, chargés depuis un fichier local.
- **Tableau de bord local de stats** (privé) : taux de victoire par héros, étage, carte choisie → équilibrage factuel.
- **Mode arène / sandbox** : tester un deck contre des mannequins.
- **Musique procédurale** discrète (Tone.js ou motifs WebAudio), avec coupure.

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
- **Lot 2 — « Ça donne envie de rejouer »** : rares d'archétype (✅ 6 en v9), 10 cartes / 10 ennemis / 5 reliques / 5 événements, consumables du marchand (✅ v9), déblocages + collection.
- **Lot 3 — « Ça tient sur la durée »** : ascension 10 rangs (✅ v9), historique (✅ v9), mode infini, équilibrage par simulation.
- **Lot 4 — « Ça se joue partout »** : accessibilité complète, i18n EN, perf mobile, musique.
- **Lot 5 — « Ça vit »** : mods JSON, sandbox, tableau de bord local, bénédictions du bastion.

## 7. Anti-roadmap (à ne pas faire sans preuve)

- Backend, comptes, classement en ligne : aucun besoin prouvé pour un jeu hors-ligne.
- Monétisation, analytics intrusifs : contraire à la promesse « rien ne quitte l'appareil ».
- Réécrire en Phaser/React : aucun gain mesuré, au prix de tout casser.
- Multijoueur temps réel : hors périmètre.
- Refonte visuelle totale : la direction actuelle est cohérente et testée.

## 8. Prochain pas recommandé

Lancer le **Lot 1** : c'est le meilleur rapport valeur/risque, il touche exactement les points faibles identifiés par la recherche (rejouabilité, social, sensation de jeu), et il prépare l'équilibrage (graines reproductibles).
