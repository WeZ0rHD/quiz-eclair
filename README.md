# Quiz Éclair ⚡

Petit jeu viral : des énigmes d'emojis chronométrées, un score à partager.
Mobile-first, 100 % hors-ligne, zéro dépendance.

En ligne : https://wez0rhd.github.io/quiz-eclair/

## Lancer

- En local : double-clique `index.html` (ou ouvre-le dans n'importe quel navigateur moderne).
- Hébergé : la version GitHub Pages ci-dessus, installable comme appli (PWA) sur mobile.

## Modes

- **Défi du jour** : les manches sont tirées au sort à partir de la date → tout le monde joue le même défi, il change chaque jour. Une série 🔥 compte les jours consécutifs.
- **Partie libre** : 10 manches aléatoires.
- **Mode survie** : endless, 3 vies, chrono qui accélère (8 s → 4 s). Record = nombre de manches tenues.
- **Code de défi** : chaque partie non quotidienne a un code court (ex. `K7X2Q9`). Partage-le, un ami le saisit via « Code de défi » et rejoue exactement les mêmes manches. Un lien `index.html#d=CODE` pré-remplit le champ.

## Manches

Deux types, mélangés :
- deviner ce que cachent des emojis (ex. `🪄👦⚡` → Harry Potter) ;
- l'inverse : trouver l'emoji qui représente le mieux une réponse.

## Détails

- Score : 100 pts par bonne réponse + bonus de rapidité + bonus de série (affichée 🔥).
- Partage : grille 🟩🟥 sans spoiler + code de défi (Web Share API sur mobile, presse-papiers sinon).
- Fin de partie : récap « À revoir » des énigmes ratées.
- Records séparés : meilleur score (10 manches) et meilleure survie ; série de jours sur le défi du jour.
- Tout est stocké en `localStorage`, aucune donnée ne quitte l'appareil.
- Clavier desktop : touches `1` à `4` pour répondre, `Échap` pour quitter.
- Ajouter une énigme : une ligne dans le tableau `POOL` de `index.html` (`e` : emojis, `a` : réponse, `o` : 3 mauvaises réponses).

## Structure

- `index.html` : tout le jeu (HTML/CSS/JS).
- `manifest.webmanifest` + `sw.js` : PWA (installation + hors-ligne une fois hébergé).
- `icons/` : icônes PWA ; `og-image.png` : aperçu des liens partagés.
- `tools/make-icons.js` : regénère icônes et image OG (`npm run icons`).
- `test/logic-check.js` : contrôles du pool, du tirage, des codes, des meta et des icônes.
- `package.json` : scripts `npm test` / `npm run icons` (zéro dépendance). `LICENSE` : MIT.
- `.audit/` : registre et checkpoint de l'audit interne.

## Vérifier

```
npm test
```

Zéro dépendance : syntaxe du jeu, du service worker et du générateur d'icônes ; pool d'énigmes ; tirage déterministe des manches ; format des codes ; ids du DOM ; meta sociales ; dimensions réelles des PNG vs manifest ; budget de payload.
