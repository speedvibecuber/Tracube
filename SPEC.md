# Tracube | Codex

Développe dans mon dépôt GitHub `tracube` une PWA personnelle de speedcubing pour Chrome sur PC, hébergée sur GitHub Pages. Moyenne 3×3 actuelle de 20 à 29,99 s, objectif sub-10. Après chaque solve connecté exploitable, permets de lancer en un clic un exercice sur la phase lente et de mesurer les progrès.

Inspecte les consignes, le code, la branche par défaut et les workflows. Préserve l’existant. Implémente et teste dans cet ordre, en poursuivant les tâches indépendantes si le matériel manque.

1. Chrono clavier et parcours PLL T complet avec adaptateur GAN et simulateur distinct, du mélange au replay puis à la répétition.
2. Bibliothèque, entraînement CFOP, analyse et coaching.
3. Couverture WCA, données, personnalisation, installation hors ligne et déploiement.

## Interface

Combine l’immersion de Monkeytype et la sobriété lumineuse d’Apple. Crée une identité originale. Pour les exercices, inspire-toi d’Acubemy, SolvoTimer et Tagda Timer. Ouvre sur le chrono central à chiffres tabulaires, mélange au-dessus, Ao5/Ao12 dessous. Navigation discrète vers Entraînement, Bibliothèque, Progression, connexion et réglages. Pendant le solve, masque les commandes secondaires. Panneaux 3D, historique, moyennes et phases déplaçables, redimensionnables, épinglables, disposition mémorisée par mode. Après le solve, « Revoir » et « Travailler ce cas ».

Français par défaut et anglais intégral. Thèmes clair, sombre, système. Accent personnalisable, animations réglables, mouvement réduit, contraste et focus accessibles. Raccourcis configurables sans conflits ni interception dans les champs.

## GAN et chronométrage

Priorité GAN i4 (disponible pour mes essais) et GAN i Carry 4. Vérifie références, firmwares, API et licences avant de retenir gan-web-bluetooth ou cubing.js. Documente par modèle les capacités sourcées, simulées et vérifiées physiquement. Prévois des adaptateurs pour autres marques. Ne présume aucune compatibilité.

- Web Bluetooth sur HTTPS ou localhost, sélection par clic, gestion des refus, reconnexion si autorisée et reprise manuelle. Synchronise l’état complet ou demande confirmation du cube résolu. Calibre les faces. Cube 3D en direct, caméra manuelle, gyroscope recentrable et batterie si disponibles.
- Conserve l’état initial et les mouvements ordonnés, leur source temporelle et leur fiabilité. Utilise une horloge cube fiable ou une horloge monotone à réception, signale la latence. Sépare logique et rendu. Détecte doublons et pertes si possible. En cas de désynchronisation ou coupure, conserve la tentative hors records et resynchronise.
- Guide le mélange vers un état cible fixe, accepte R R pour R2 et recalcule les corrections depuis l’état réel. Cible atteinte → prêt ou inspection → premier tour de face → dernier tour validant l’objectif → sauvegarde unique. Exclus préparation et rotations physiques du chrono. Distingue temps connecté et manuel.

## Entraînement CFOP

Cross par couleur et difficulté, X-Cross, F2L quatre emplacements et avancé, OLL/PLL en deux temps et complets (57/21), COLL, Winter Variation, ZBLL et groupes personnels. Catalogue par identifiant stable avec diagramme, variantes, favoris, ajout personnel, animation 3D pas à pas réglable, fingertricks vérifiés et maîtrise. Vérifie par simulation chaque préparation et solution. Trace sources, licences et couverture manquante.

- Depuis le cube résolu ou en continu depuis l’état courant, calcule et vérifie une transition légale vers le prochain cas. Varie préparation et AUF. Masque les indices en test. Permets de répéter ou enchaîner sans souris.
- Modes guidé mouvement par mouvement, reconnaissance seule sur révélation contrôlée, exécution seule, combiné, répétition, aléatoire équilibré, révision espacée, cas issus des solves, défis 1/3/5 min. Sépare réaction et exécution. Sur cube physique, la préparation peut révéler le cas. Étiquette le délai avant le premier mouvement comme estimation.
- Par exercice, valide l’objectif ou la séquence exacte. En mode objectif, accepte les variantes qui préservent les pièces requises (OLL avec F2L intact, insertion avec croix et paires protégées). AUF final configurable en PLL. En mode strict, définis les équivalences et indique « non vérifiable » si rotations, tranches ou tours larges sont ambigus.
- Par cas et variante, suis essais, réussite, médianes, dispersion et prochaine révision. Sépare les essais assistés. Espace les révisions après succès, rapproche-les après erreur.

## Analyse et progression

Reconstruis les états et détecte croix stable, quatre paires F2L en ordre réel, cas OLL/PLL et AUF. Gère X-Cross, simultanéité, paires défaites et étapes sautées. Signale les ambiguïtés et permets la correction. Affiche par phase durée, part, mouvements, TPS, pauses à seuil réglable et reconnaissance estimée. Compare la croix à un optimum prouvé pour la même couleur et métrique. Replay 3D avec vitesse, curseur, pas et phases, comparaison synchronisée de deux solves.

Sessions filtrables par épreuve, cube et méthode, notes, pénalités, suppression annulable, records, Mo3, Ao5/12/50/100/1000, graphiques et calendrier. Objectifs Ao100 modifiables sous 20, 15, 12 puis 10 s. Programme quotidien réglable de 20 min avec échauffement, point faible, révisions et solves. Justifie chaque exercice ciblé par la période et l’effectif observé. Si données insuffisantes, propose un bilan.

## Toutes les épreuves WCA

Vérifie et date les sources officielles pour les épreuves, mélanges, formats, arrondis et pénalités, y compris aveugle, multi-blind et FMC. Distingue moyennes d’entraînement et résultats officiels. Inspection optionnelle selon l’épreuve, alertes à 8 et 12 s si applicables. Saisie manuelle et barre espace avec maintien réglable, départ au relâchement, arrêt à la pression suivante, sans répétition clavier.

## Architecture et livraison

Si dépôt vide, utilise React, TypeScript strict, Vite, IndexedDB/Dexie, Vitest et Playwright. Isole moteur, Bluetooth, chrono, analyse, stockage et UI. Déporte les calculs lourds en workers. Application statique sans compte ni télémétrie. Migrations versionnées, rappel de sauvegarde, import csTimer avec aperçu, dédoublonnage, erreurs et annulation. Préserve sessions et métadonnées disponibles. Export CSV et sauvegarde JSON intégrale réimportable.

GitHub Pages sous `/tracube/` par défaut. Adapte la base Vite à l’URL réelle, routes par fragment, ressources, workers, manifeste et service worker sous cette base. Isole caches et base par nom. Précharge les ressources hors ligne. Diffère les mises à jour pendant un solve. Aucune donnée personnelle dans le dépôt ou le build.

Sur PR et push vers la branche par défaut, utilise GitHub Actions pour installer les dépendances verrouillées, vérifier les types, tester et compiler. Uniquement après succès sur push, publie dist via les actions officielles Pages avec permissions minimales. Documente activation Pages, commandes et transfert JSON entre localhost et production.

## Recette

Teste mauvais tour corrigé, rafale, doublon, perte, coupure, sauvegarde unique, variante refusée en strict, AUF, deux cas en continu, X-Cross, saut PLL, Ao5 avec un puis deux DNF, double import et aller-retour JSON. Vérifie le build sous /tracube/, liens directs, absence de 404, redémarrage hors ligne, FR/EN et deux thèmes à 1366×768 et 1920×1080.

Exécute les contrôles, corrige les échecs. Résume résultats, limites et prochaine étape. Distingue build local, publication effective et essais matériels. Fournis une fiche par GAN pour tester connexion, séquence connue, orientation, batterie, reconnexion et fidélité du replay. Exclus les simulations des statistiques réelles.
