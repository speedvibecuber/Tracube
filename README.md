# Tracube

Chronomètre 3×3 et atelier OLL et PLL pour Chrome sur ordinateur. L’application fonctionne en local, sans compte ni télémétrie. Voir [SPEC.md](SPEC.md), [ROADMAP.md](ROADMAP.md) et la [fiche GAN i4](GAN.md).

## Accès public

[Ouvrir Tracube sur GitHub Pages](https://speedvibecuber.github.io/Tracube/). [Voir la vidéo Sillage (6 s)](https://speedvibecuber.github.io/Tracube/sillage.html). Aucun compte ni accès à un portail privé n’est nécessaire. Si une ancienne version apparaît, fermer tous les onglets et fenêtres Tracube, puis rouvrir le lien.

**Soie** est le décor par défaut. Les plis graphite suivent la souris et se recentrent quand elle quitte la fenêtre. Les reflets restent sur les bords, le chrono reste fixe. L’accent cuivre repère les commandes actives. Les icônes de navigation se placent en bas du chrono sur les petits écrans.

Maintenir le chrono ou la touche configurée suspend le mouvement. Au départ, le fond s’assombrit et les commandes s’effacent. Les statistiques et le décor réapparaissent à l’arrêt. Une amélioration du record personnel déclenche une onde lumineuse si les animations sont actives.

Dans **Réglages → Décor**, choisir **Soie** ou **Sillage**. Décocher **Afficher le décor** pour un fond uni. Les animations suivent les préférences de mouvement du système par défaut. Les choix explicites **Activées** et **Désactivées** sont mémorisés. La vidéo Sillage reste accessible depuis les réglages.

Lors de la mise à jour, Soie remplace Galaxie et le cuivre remplace son bleu glacier par défaut. Tracube conserve le choix de Sillage et les autres couleurs personnalisées. Le bleu glacier reste disponible dans les réglages.

Ouvrir **Historique** en bas à gauche pour retrouver les essais de la session et accéder à la saisie manuelle. Dès deux résultats valides parmi les 20 derniers temps manuels, une courbe résume la tendance. Le bouton de profil en haut à droite permet d’enregistrer un pseudo local et affiche les compteurs d’essais. La base IndexedDB et les sauvegardes restent indépendantes du pseudo.

## Démarrer

Avec Node.js 24 et npm, exécuter `npm ci`, puis `npm run dev`. Ouvrir l’URL affichée sous `/tracube/`.

- **Chrono** — Maintenir Espace pendant 300 ms, relâcher pour démarrer, appuyer pour arrêter. Échap annule. Le maintien et la touche se règlent dans les préférences. Le bouton + accepte une durée en secondes. Cliquer sur un temps pour appliquer +2 ou DNF ou le supprimer avec possibilité d’annuler.
- **Entraînement** — Choisir le simulateur ou un GAN expérimental. Sélectionner un exercice et suivre le guide de préparation. Le premier mouvement après « Prêt » lance le chrono. Le dernier mouvement qui valide l’objectif l’arrête. Le délai avant le premier mouvement estime la réaction. Il est exclu du temps.
- **GAN i4** — Sélectionner le cube une seule fois dans Chrome. L’adresse est détectée automatiquement lorsque les annonces Bluetooth sont accessibles. En cas d’indisponibilité, la saisie de secours peut être mémorisée localement après lecture du cube. Voir [la connexion sans saisie](GAN.md#connexion-sans-saisie).
- **Calibrage facultatif** — Le repère standard permet de commencer directement. Si les faces ne correspondent pas au rendu, choisir **Calibrer les faces** sous le cube résolu. En cas d’erreur, annuler le geste indiqué pour continuer. Tenir le GAN i4 face verte devant soi avec un peu de blanc visible en haut. Effectuer un quart de tour puis son inverse sur chacune des six faces. La séquence ne compte ni dans le mélange ni dans les temps. Pour essayer sans cube, choisir **Entraînement → Simulateur → Calibrer les faces**. Voir le [protocole de test](GAN.md#protocole-gan-i4).
- **Mouvements rapides** — La réception ordonnée tolère les états décalés et les doublons. Le temps final utilise en priorité les horodatages du premier et du dernier coup sur le GAN. Récupérer un coup au milieu de l’algorithme ne pénalise plus la durée. Si le dernier tour est confirmé sans son heure, le signe **≈** indique une estimation du dernier intervalle à partir du rythme récent. Un tiret indique que les mesures sont insuffisantes. Ni l’un ni l’autre ne compte dans les records ou les moyennes. Voir le [test des rafales sur le i4](GAN.md#mouvements-rapides).
- **Simulateur** — Utiliser U, R, F, D, L et B, avec Maj pour un mouvement inverse. Deux quarts de tour dans le même sens valent un demi-tour. Les boutons à l’écran permettent aussi de saisir les mouvements. Une fois le cube résolu, choisir « Revoir » ou appuyer sur Entrée pour répéter.
- **Bibliothèque** — Choisir une des 21 PLL ou 57 OLL, examiner la solution pas à pas ou en lecture automatique à 0,5×, 1× ou 2× et lancer « Travailler ce cas ». L’étoile enregistre le cas dans les favoris du navigateur.
- **Progression** — Les temps manuels et les exercices GAN sont séparés. Les simulations, les tentatives interrompues, les séquences refusées, les durées non vérifiables et les essais assistés restent hors des statistiques réelles. Un DNF compte dans la fenêtre. La meilleure et la pire valeur sont retirées des moyennes d’entraînement Ao5 et Ao12.

Les mélanges du chrono comportent 20 mouvements aléatoires sans répétition d’axe consécutive. Ils sont réservés à l’entraînement. Les mélanges officiels relèvent de la phase 3.

### Temps du cube

Pendant l’exécution, le chrono est indicatif. Une fois la cible atteinte, **Temps du cube** indique que la mesure provient de l’horloge du GAN. **Temps à réception** indique que Tracube a utilisé les deux horodatages de réception directe du pilote ou, à défaut, ceux du navigateur. Les deux bornes utilisent toujours la même horloge.

**Revoir** permet de comparer les durées et de consulter le nombre de coups récupérés. Sur la même connexion, un horodatage tardif du même geste peut corriger l’essai sans le dupliquer, même après avoir changé de cas ou commencé le mélange suivant. Les anciens essais GAN sont recalculés à la lecture quand leurs données le permettent. Les enregistrements d’origine et leur export sont conservés. Voir les [règles de chronométrage](GAN.md#horloges-et-coupures).

### Mélange intelligent

Sur le chrono, ouvrir **3×3 · Session libre → Mélange intelligent**, puis choisir le GAN ou le simulateur. La cible reste celle du mélange affiché. Le guide fonctionne aussi pour les exercices. Un GAN déjà mélangé peut démarrer dans le repère standard, blanc en haut et vert devant. Pour calibrer les faces, partir du cube résolu.

Le prochain tour apparaît en surbrillance. Une erreur de face ou de sens entraîne une correction immédiate. Après deux erreurs consécutives, le guide s’efface. Il attend 350 ms sans mouvement avec le GAN ou 1,5 seconde en simulation, puis calcule un trajet depuis la position réelle vers la même cible. Le premier calcul peut prendre quelques secondes. Chaque trajet est vérifié sur les 54 facettes. Le calcul est local, fonctionne hors ligne après installation du cache et ne garantit pas la distance minimale.

### Bibliothèque OLL et PLL

Les solutions utilisent les tours de faces dans le repère fixe du GAN. En mode objectif, une OLL exige la face supérieure orientée avec les deux premiers étages intacts. Une PLL exige le cube résolu, avec AUF optionnel. En mode strict, suivre l’algorithme affiché. Révéler la solution avant l’exécution classe l’essai comme assisté. Les statistiques GAN sont distinctes pour chaque cas, chaque variante sélectionnée et la session libre. En mode objectif le groupe indique la variante choisie, même si les gestes effectués diffèrent.

- **Direct** affiche l’algorithme de référence.
- **Deux temps** montre les arêtes puis les coins en OLL, les coins puis les arêtes en PLL. La lecture marque une pause entre les deux étapes. Cliquer sur une étape pour revoir son état initial, ou sur Lecture pour poursuivre. La mention « déjà fait » signale une étape inutile. En entraînement, les deux étapes forment un seul essai. Le choix reste actif en passant au cas suivant.
- **+** enregistre une variante personnelle pour le cas affiché. Lui donner un nom unique et saisir au plus 80 tours séparés par des espaces, par exemple la solution PLL T ci-dessous. Tracube vérifie la séquence depuis le diagramme affiché. En PLL, inclure l’ajustement final jusqu’au cube résolu. En OLL, s’arrêter à l’orientation complète. Les rotations et les tranches ne sont pas prises en charge. La suppression d’une variante conserve les essais et la possibilité de les rejouer.

Pendant un essai, **Échap** ou **Recommencer** relance la préparation sans couper la liaison. L’essai interrompu reste hors records. En mode strict, un écart est signalé dès le coup fautif. Le GAN reste connecté pendant les passages dans les autres rubriques. Les tours faits hors entraînement actualisent la position sans lancer le chrono. **Bluetooth → Déconnecter** termine la séance.

**Entrée** répète la même cible. **Maj + Entrée** passe au cas suivant de la famille ou crée un nouveau mélange libre. Le sélecteur permet aussi de changer de cas sans déconnecter le cube.

Le solveur et les séquences sont adaptés de [mogbang/tracube](https://github.com/mogbang/tracube), fichiers `packages/core/src/route-solver.ts` et `packages/core/src/cfop.ts` ([licence MIT](KHUBE-LICENSE.txt)). Les séquences ont été converties en tours de faces et vérifiées en simulation. Les solutions en deux temps sont composées localement à partir des OLL 44, 45 et 21 à 27, des PLL T, Y, Ua, Ub, H et Z, et des ajustements U nécessaires. Les fingertricks restent à vérifier.

### Cas et groupes personnels

Dans la [bibliothèque](https://speedvibecuber.github.io/Tracube/#library), choisir **Nouveau cas**, donner un nom unique et saisir une solution de 2 à 80 tours séparés par des espaces, par exemple `R U R’ U’`. Utiliser les faces U, R, F, D, L ou B, avec une apostrophe pour un tour inverse ou 2 pour un demi-tour. Le cube virtuel affiche la préparation inverse, ici `U R U' R'`. Tracube vérifie que la préparation atteint la cible et que la solution termine sur le cube résolu au dernier coup, même en décomposant les demi-tours. Les notes de doigté sont libres et ne font pas l’objet d’une vérification automatique.

1. Ouvrir un cas puis choisir **Nouveau groupe**. Le cas affiché est déjà coché. Ajouter des cas personnels, des PLL et des OLL dans l’ordre souhaité. Décocher puis recocher un cas pour le placer à la fin.
2. Enregistrer et choisir **Travailler ce groupe**. Le premier exercice correspond au cas sélectionné. **Entrée** le répète. **Cas suivant** ou **Maj + Entrée** passe au suivant et revient au début après le dernier.
3. Cliquer sur le nom du groupe en entraînement pour quitter la série. Pour la retrouver ou la modifier, utiliser **Mes groupes** dans la bibliothèque.

Modifier la solution sépare les nouvelles mesures des temps réalisés avec l’ancienne séquence. Supprimer un cas le retire de ses groupes. Les anciens essais restent consultables et rejouables avec leur solution d’origine. Supprimer un groupe conserve ses cas.

### PLL T

Depuis le cube résolu, blanc en haut, vert devant.

- Préparation · `F R U' R' U R U R2 F' R U R U' R'`
- Solution · `R U R' U' R' F R2 U' R' U' R U R' F'`

Le mode objectif accepte toute résolution. L’option AUF permet de finir à un ajustement U, U′ ou U2 de la résolution. Le mode strict compare les tours de face transmis et admet R2, R R et R′ R′ pour le demi-tour. Les rotations, tranches et tours larges sont non vérifiables à partir des seuls tours de face.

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

IndexedDB est isolé par origine. Dans **Réglages → Sauvegarder**, enregistrer le fichier JSON depuis localhost. Ouvrir le site Pages, puis **Réglages → Importer** et sélectionner le fichier. Le transfert inverse suit les mêmes étapes. La sauvegarde contient toutes les tentatives, y compris les séquences, pénalités et simulations, ainsi que les variantes, les cas personnels, les notes de doigté et les groupes. Les anciens fichiers restent lisibles. Un conflit de nom ou de contenu pour un cas, un groupe ou une variante annule tout l’import, de même qu’un groupe qui référence un cas introuvable. Les préférences d’affichage restent propres au navigateur. Les identifiants déjà présents sont ignorés et un fichier invalide est refusé. Ne jamais déposer les sauvegardes dans le dépôt.

## Organisation

Le moteur de cube, la machine d’état de l’exercice, le chrono, les adaptateurs, les calculs et Dexie sont dans des modules distincts de `src/`. Le rendu SVG projette les facettes dans l’espace et accepte une rotation à la souris. Les calculs de cette phase utilisent des permutations précalculées. Un Web Worker calcule les trajets en deux phases et réutilise ses tables entre les exercices.

### Rendu de Soie

Le composant `Silk` dessine une première image sur Canvas 2D. Un Web Worker calcule ensuite les variations de lumière jusqu’à 30 fois par seconde, avec une seule image en cours de calcul et une surface limitée à environ 510 000 pixels. La parallaxe suit le pointeur au rythme de rafraîchissement de l’écran. Le rendu animé s’arrête pendant le maintien, le chronométrage et les exercices chronométrés, ainsi que lorsque l’onglet est masqué. Le chrono et le traitement des mouvements GAN utilisent leurs propres horloges. Le décor fonctionne hors ligne sans télécharger de vidéo.
