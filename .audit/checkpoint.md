# Checkpoint audit — Quiz Éclair v4.0.0 (2026-12-14, pivot Blitz + refonte visuelle)

## Refonte visuelle v4 (feedback : habillage v1→v3 jugé « AI slop »)

- Direction « poster papier/encre » : fond crème pointillé, noir épais,
  ombres franches décalées, jaune/orange plats, ticker défilant.
  Zéro dégradé, zéro halo, zéro glassmorphism (bloc CSS « V4 THEME »).
- Historique des 5 derniers blitz affiché sur l'accueil (localStorage).

## Pivot v3 (feedback : v2 jugée trop simple/générique)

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
- Version : v4.0.0 (tag git), dépôt https://github.com/WeZ0rHD/quiz-eclair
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
