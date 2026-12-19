# BASTION ⚡

Roguelike de cartes dans un bastion défendu : donjon ramifié, combat au tour par tour, sièges en tower defense et économie oisive.
Mobile-first, 100 % hors-ligne, zéro dépendance.

En ligne : https://wez0rhd.github.io/quiz-eclair/

## Lancer

- En local : double-clique `index.html` (ou ouvre-le dans n'importe quel navigateur moderne).
- Hébergé : la version GitHub Pages ci-dessus, installable comme appli (PWA) sur mobile.

## Héros

Trois styles de jeu, chacun avec son paquet de départ et son passif :

- **Lame** ⚔️ (60 PV) · Frénésie : +1 Force à chaque ennemi tué.
- **Ombre** 🗡️ (45 PV) · Insaisissable : +2 cartes au premier tour.
- **Arcaniste** 🔮 (40 PV) · Résonance : +1 énergie tous les 3 tours.

## Boucle de jeu

1. **Donjon** : carte ramifiée de 7 rangées × 4 colonnes, générée à chaque palier. Choisis ton chemin : embuscade, élite, trésor, marchand, feu de camp, événement, boss au sommet.
2. **Combat** : deckbuilder au tour par tour (énergie, blocage, intentions des ennemis, statuts : Force, Faiblesse, Vulnérable, Poison, Régén., Épines, Métal…), cartes améliorées, reliques, potions. Les boss changent de phase à mi-vie.
3. **Siège** : entre deux expéditions, défends le bastion en tower defense (3 voies, tours-archers, spire de mage, 8 vagues dont un boss, monstres blindés et soigneurs, renforcements payants en cristaux).
4. **Bastion oisif** : la mine produit des cristaux en continu (même hors-ligne, plafonné à 8 h), 5 bâtiments à améliorer, prestige (Renaissance) pour des éclats permanents.

## Détails

- **44 cartes**, 26 ennemis, 19 reliques, 6 potions, 12 événements à choix, 11 succès.
- **Une expédition a une fin** : conquérir les 3 paliers déclenche la Victoire, débloque l'Ascension suivante et une prime de cristaux.
- **Mode infini** : après une première victoire, l'expédition sans fin repousse la limite palier après palier ; la profondeur et la graine sont archivées.
- **Collection** : les cartes rares se débloquent par exploits (victoires, boss, sièges, étages, ascension) ; le codex affiche les conditions.
- **Bénédictions du bastion** : au départ, dépense 60 💎 pour un bonus (PV, or, potion, relique ou deux améliorations). Jamais en défi du jour.
- **Graines reproductibles** : chaque expédition a une graine (affichée, copiable, éditable). Une même graine rejoue le même donjon, le même butin et les mêmes tirages ; l'état du PRNG est sauvegardé au milieu d'un combat.
- **Défi du jour** : une graine UTC commune à tous, équipement normalisé et sans ascension, avec résultat partageable.
- **Partage** : lien `#r=GRAINE`, résumé de run copiable (héros, étage, monstres, ascension, graine).
- **Historique et tableau de bord** : les 8 dernières expéditions, graine rejouable, taux de victoire par héros, étage moyen, meilleur étage. Tout reste local.
- **Marchand de services** : acheter une carte, une potion, purger, **améliorer**, **transformer** ou **dupliquer** une carte.
- **Arène d'entraînement** : un combat sans récompense ni historique pour tester un deck.
- **Dégâts lisibles** : décomposition base + Force + Faiblesse/Vulnérabilité, ligne de calcul en combat, nombres flottants et impacts.
- **Son procédural (WebAudio)** et vibrations, désactivables ; **musique ambiante procédurale** optionnelle (aucun fichier audio).
- **Impact** : hit-stop bref, secousses graduées, flashs et nombres flottants à chaque coup.
- **Accessibilité et confort** : mode daltonien (palette bleu/orange), texte large, contraste élevé, plafond 30/60 fps, respect de `prefers-reduced-motion`, focus piégé dans les dialogues, navigation clavier.
- **Export / import de sauvegarde** depuis les réglages (texte JSON), en plus de la sauvegarde locale automatique.
- **Onboarding** au premier lancement + aide accessible via ❔ dans l'en-tête.
- **Mise à jour PWA** : une barre propose de recharger quand une nouvelle version est disponible ; indicateur hors-ligne dans l'en-tête.
- **Réglages** : réduire les animations, texte large, contraste élevé, son, musique, vibrations.
- **Couche 3D (Three.js vendorisé dans `vendor/`) :** bastion 3D ambiant, carte de donjon 3D cliquable (les nœuds disponibles pulsent et ouvrent la salle), arène de combat animée (créatures qui oscillent, encaissent, ripostent, meurent en se dissolvant, épée qui frappe), siège 3D (monstres qui avancent, tours qui tirent, cristal de noyau qui change de couleur avec ses PV), particules et secousses de caméra. Qualité adaptative (pixel ratio réduit si le framerate chute), pause onglet masqué. Si WebGL est indisponible (ou animations réduites), le jeu bascule proprement sur l'interface 2D.
- **Codex** : cartes (verrouillées incluses), reliques, potions, ennemis, événements et succès consultables.
- **Mods JSON (contenu local)** : import/export d'un pack `{ "cards": {...}, "enemies": {...}, "events": [...] }`, validation stricte (types, coûts, effets, intentions, noms sans HTML), ajout au codex, aux récompenses, aux boutiques et aux combats ; les éléments de base ne peuvent pas être écrasés.
- Sauvegarde automatique en `localStorage`, y compris au milieu d'un combat ou d'un événement : ferme l'onglet, reviens, tu reprends exactement où tu en étais.
- Migration de sauvegarde v1 → v2 (progression conservée, expédition incompatible abandonnée).
- **Ascension 0 à 10** : PV et ATQ ennemis, or de départ, potions et soin après boss évoluent par rang ; le rang est figé au début de la run.
- Clavier desktop : `1`-`9` jouent les cartes, `←`/`→` puis `Entrée` choisissent une cible, `E` finit le tour, `Échap` ferme/suspend.
- Tout reste sur l'appareil, aucune donnée envoyée.

## Structure

- `index.html` : tout le jeu (HTML/CSS/JS).
- `manifest.webmanifest` + `sw.js` : PWA (installation + hors-ligne une fois hébergé).
- `icons/` : icônes PWA ; `og-image.png` : aperçu des liens partagés.
- `tools/make-icons.js` : regénère icônes et image OG (`npm run icons`).
- `test/logic-check.js` : contrôles des données (cartes, ennemis, bâtiments, événements), des ids, des meta et des icônes.
- `package.json` : scripts `npm test` / `npm run icons` (zéro dépendance). `LICENSE` : MIT.
- `legacy/blitz.html` : ancien mini-jeu d'emojis, conservé tel quel.
- `.audit/` : registre et checkpoint de l'audit interne.

## Vérifier

```
npm test
```

Zéro dépendance : syntaxe du jeu, de la couche 3D, du service worker et du générateur d'icônes ; intégrité des données de jeu ; table d'ascension et constantes de run ; ids du DOM ; meta sociales ; dimensions réelles des PNG vs manifest ; budget de payload.

```
npm i jsdom --no-save && npm run smoke
```

Parcours complet en simulateur DOM : héros, graine explicite, carte, combat, potions, boutique et services, événement, phase de boss, reprise après rechargement, siège, export/import, victoire, historique, défi du jour, lien `#r=GRAINE`, mods locaux, purge de sauvegarde obsolète, autoplay d'une expédition complète et migration de sauvegarde.

```
npm i jsdom --no-save && npm run balance
```

Rapport d'équilibrage : rejoue des expéditions seedées de bout en bout avec une politique de référence et affiche le taux de victoire, l'étage moyen et les kills par héros et par ascension. Arguments : nombre de runs par case, ascension maximale (`node tools/simulate.js 6 2`). Sert à mesurer avant de régler, pas à régler automatiquement.
