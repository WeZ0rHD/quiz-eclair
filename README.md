# Quiz Éclair ⚡

Blitz 30 secondes : vise l'emoji cible parmi des leurres, enchaîne les combos, défie tes amis par lien.
Quiz d'énigmes aussi disponible. Mobile-first, 100 % hors-ligne, zéro dépendance.

En ligne : https://wez0rhd.github.io/quiz-eclair/

## Lancer

- En local : double-clique `index.html` (ou ouvre-le dans n'importe quel navigateur moderne).
- Hébergé : la version GitHub Pages ci-dessus, installable comme appli (PWA) sur mobile.

## Modes

- **Blitz du jour** : 30 secondes, même séquence générée par la date pour tout le monde. Série 🔥 de jours consécutifs.
- **Blitz libre** : 30 secondes, séquence aléatoire partageable par lien (`#b=SEED`) — un ami qui ouvre le lien joue exactement la même séquence, en un tap.
- **Quiz emojis** : 10 énigmes à deviner (8 s chacune), liens de défi `#d=CODE`.

## Blitz — comment ça marche

- Une cible s'affiche ; touche son double dans la grille le plus vite possible.
- Bonne tuile : points selon ta rapidité × multiplicateur de combo (×1 à ×5 tous les 5 enchaînements). Mauvaise tuile : −2 s et combo perdu.
- Difficulté croissante : leurres quelconques (3×3), puis de la même famille (3×3), puis expert (4×4). Bonus +1 s toutes les 10 cibles d'affilée.
- La séquence est déterministe par graine : les liens de défi et le blitz du jour sont identiques pour tous les joueurs.

## Détails

- Quiz : 100 pts par bonne réponse + bonus de rapidité et de série ; récap « À revoir » en fin de partie.
- Partage : texte court + lien de défi direct (Web Share API sur mobile, presse-papiers sinon).
- Records séparés : meilleur blitz et meilleur quiz, en localStorage uniquement.
- Tout est stocké en `localStorage`, aucune donnée ne quitte l'appareil.
- Clavier desktop (quiz) : touches `1` à `4`, `Échap` pour quitter.
- Ajouter une énigme au quiz : une ligne dans le tableau `POOL` de `index.html`. Ajouter des emojis au blitz : une entrée dans `BLITZ_CATS`.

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

Zéro dépendance : syntaxe du jeu, du service worker et du générateur d'icônes ; pool d'énigmes ; tirage déterministe des manches quiz et blitz (stages, tailles de grille) ; format des codes ; ids du DOM ; meta sociales ; dimensions réelles des PNG vs manifest ; budget de payload.
