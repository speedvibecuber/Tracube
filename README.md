# Tracube

Chronomètre 3×3 et atelier PLL T pour Chrome sur ordinateur. L’application fonctionne en local, sans compte ni télémétrie. Voir [SPEC.md](SPEC.md), [ROADMAP.md](ROADMAP.md) et la [fiche GAN i4](GAN.md).

## Accès public

[Ouvrir Tracube sur GitHub Pages](https://speedvibecuber.github.io/Tracube/). [Voir la vidéo Sillage (6 s)](https://speedvibecuber.github.io/Tracube/sillage.html). Aucun compte ni accès à un portail privé n’est nécessaire. Si une ancienne version apparaît, fermer tous les onglets et fenêtres Tracube, puis rouvrir le lien.

L’interface Sillage utilise le bleu nuit et la menthe par défaut. Les réglages permettent de changer de thème, de couleur et de masquer les vagues. Les vagues s’immobilisent pendant le chronométrage. Les animations sont activées par défaut, même si le système demande une réduction des mouvements. Les choix déjà enregistrés restent prioritaires. Dans **Réglages → Animations**, choisir **Système** pour suivre la préférence de l’appareil, ou **Désactivées** pour conserver les vagues fixes. La vidéo lancée depuis les réglages démarre automatiquement si les animations sont actives et si le navigateur le permet.

En bas du chrono, l’historique et la saisie manuelle sont à gauche, le cube 3D à droite. La courbe résume les temps valides parmi les 20 dernières tentatives manuelles et apparaît à partir de deux résultats.

## Démarrer

Avec Node.js 24 et npm, exécuter `npm ci`, puis `npm run dev`. Ouvrir l’URL affichée sous `/tracube/`.

- **Chrono** — Maintenir Espace pendant 300 ms, relâcher pour démarrer, appuyer pour arrêter. Échap annule. Le maintien et la touche se règlent dans les préférences. Le bouton + accepte une durée en secondes. Cliquer sur un temps pour appliquer +2 ou DNF ou le supprimer avec possibilité d’annuler.
- **Entraînement** — Choisir le simulateur ou un GAN expérimental. Suivre la préparation depuis le cube résolu. Le premier mouvement après « Prêt » lance le chrono. Le dernier mouvement qui valide l’objectif l’arrête. Le délai avant le premier mouvement estime la réaction. Il est exclu du temps.
- **Calibrage** — Tenir le GAN i4 face verte devant soi avec un peu de blanc visible en haut. Effectuer un quart de tour puis son inverse sur chacune des six faces. La séquence ne compte ni dans le mélange ni dans les temps. Pour essayer sans cube, choisir **Entraînement → Simulateur → Calibrer les faces**. Voir le [protocole de test](GAN.md#protocole-gan-i4).
- **Mouvements rapides** — La réception ordonnée tolère les états décalés et les doublons. Les temps avec un coup récupéré pendant l’exécution ou des bornes de chronométrage incertaines restent hors records. Voir le [test des rafales sur le i4](GAN.md#mouvements-rapides).
- **Simulateur** — Utiliser U, R, F, D, L et B, avec Maj pour un mouvement inverse. Deux quarts de tour dans le même sens valent un demi-tour. Les boutons à l’écran permettent aussi de saisir les mouvements. Une fois le cube résolu, choisir « Revoir » ou appuyer sur Entrée pour répéter.
- **Bibliothèque** — Parcourir la solution de la permutation T, mouvement par mouvement. La cible est produite par inversion de la solution. Le moteur vérifie l’état des 54 facettes.
- **Progression** — Les temps manuels et les exercices GAN sont séparés. Les simulations, les tentatives interrompues, les séquences refusées, les mouvements récupérés et les essais assistés restent hors des statistiques réelles. Un DNF compte dans la fenêtre. La meilleure et la pire valeur sont retirées des moyennes d’entraînement Ao5 et Ao12.

Les mélanges du chrono comportent 20 mouvements aléatoires sans répétition d’axe consécutive. Ils sont réservés à l’entraînement. Les mélanges officiels relèvent de la phase 3.

### PLL T

Depuis le cube résolu, blanc en haut, vert devant.

- Préparation · `F R U' R' U R U R2 F' R U R U' R'`
- Solution · `R U R' U' R' F R2 U' R' U' R U R' F'`

La correction revient sur une déviation et simplifie les tours adjacents de même face. Elle ne recherche pas la distance minimale. Le mode objectif accepte toute résolution. L’option AUF permet de finir à un ajustement U, U′ ou U2 de la résolution. Le mode strict compare les tours de face transmis et admet R2, R R et R′ R′ pour le demi-tour. Les rotations, tranches et tours larges sont non vérifiables à partir des seuls tours de face.

## Contrôles

```sh
npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

Si Chromium est déjà installé, définir `CHROMIUM_PATH` pour utiliser son exécutable. Playwright démarre le serveur de prévisualisation sur le port 4173. Les tests utilisent une base vide par contexte. Les captures sont dans `test-results/`.

## GitHub Pages

Dans **Settings → Pages → Build and deployment → Source**, sélectionner **GitHub Actions**. Vérifier que les Actions sont autorisées. Le [workflow](.github/workflows/pages.yml) vérifie les PR et les push vers `main`. Sur push uniquement, après tous les contrôles, il publie le contenu de `dist` avec les actions officielles. Après activation, relancer le déploiement du dernier push si nécessaire. Vérifier l’URL fournie par le job et son lien direct `#training`.

La base locale est `/tracube/`. En CI, `PAGES_BASE` reprend la casse du dépôt, actuellement `/Tracube/`. Pour reproduire la CI en shell POSIX, lancer `export PAGES_BASE=/Tracube/` avant la compilation et les tests. Le manifeste, les fichiers de police et le service worker sont locaux. Le build inclut les notices des dépendances dans `third-party.txt`. La vidéo de démonstration se charge à la demande en ligne depuis les réglages. Le service worker précharge le reste de la distribution et laisse une nouvelle version en attente tant que l’ancienne possède des onglets ouverts. Une première visite en ligne est nécessaire.

## Transférer ses temps

IndexedDB est isolé par origine. Dans **Réglages → Sauvegarder**, enregistrer le fichier JSON depuis localhost. Ouvrir le site Pages, puis **Réglages → Importer** et sélectionner le fichier. Le transfert inverse suit les mêmes étapes. La sauvegarde contient toutes les tentatives, y compris les séquences, pénalités et simulations. Les préférences d’affichage restent propres au navigateur. Les identifiants déjà présents sont ignorés et un fichier invalide est refusé. Ne jamais déposer les sauvegardes dans le dépôt.

## Organisation

Le moteur de cube, la machine d’état de l’exercice, le chrono, les adaptateurs, les calculs et Dexie sont dans des modules distincts de `src/`. Le rendu SVG projette les facettes dans l’espace et accepte une rotation à la souris. Les calculs de cette phase utilisent des permutations précalculées. Les recherches lourdes de solutions et de phases sont prévues dans des workers ultérieurs.
