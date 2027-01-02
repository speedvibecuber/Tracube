# Tracube

Le suivi distingue les fonctions vérifiées dans Chromium, les essais nécessitant un cube et la publication du site.

## Chrono et finitions Web et Windows 1.66

- [x] Proposer les animations dès la première ouverture. Conserver le réglage de mouvement enregistré.
- [x] Stabiliser les chiffres au retour des pénalités, animer le PB sans texte visible et limiter les mises à jour du chrono aux chiffres modifiés.
- [x] Ajouter Mélange au plan et aux fiches. Préserver les anciennes dispositions, le guidage du cube et le retour au centre sur écran étroit.
- [x] Adapter la hauteur des statistiques et de la liste des temps, les courbes larges et les commandes de personnalisation.
- [x] Partager le rendu Liquid Glass entre les réglages, les exercices, les widgets et l’annulation de suppression. Éviter le retard du flou à l’ouverture.
- [x] Relayer les opérations de compte du client Windows. Tester le chemin de connexion et la synchronisation avec le serveur embarqué et Chromium.
- [x] Consigner les observations de la [revue simulée](REVUE-INTERFACE.md) et ajouter les tests de géométrie et d’interaction.
- [ ] Confirmer le rendu sur un PC Windows natif et la cadence avec un GAN i4 physique.

## Profils et comptes 1.65

- [x] Proposer une carte privée synchronisée, configurable sur Web et Android. Exporter le PNG depuis le Web et Windows.
- [x] Vérifier sur le projet gratuit la séparation des comptes, la synchronisation d’une reconstitution, une nouvelle saisie, une pénalité, une suppression et la personnalisation de la carte dans deux profils Chromium indépendants.
- [x] Actualiser widgets et statistiques à l’import. Placer l’historique dans la navigation et regrouper les temps par jour.
- [x] Afficher la croix en bas du lecteur, les mouvements par étape, les intervalles estimés, le temps d’exécution, le cumul et la vitesse.
- [x] Stabiliser l’ordre des cas, indiquer les probabilités et recommander une variante. Utiliser les séquences apprises et personnelles en prédiction.
- [x] Produire un programme Windows x64 et intégrer sa construction au déploiement Pages.
- [ ] Vérifier les performances sur un PC Windows et un Android physiques avec le GAN i4. Signer les distributions de production avec les clés de l’éditeur.

## Échange avec Android 1.64

- [x] [Importer le JSON Android 1.63](SYNCHRONISATION.md) et rejouer les mouvements horodatés. Préserver les sessions, les sept disciplines, les mélanges, les temps bruts et les pénalités.
- [x] Fusionner les historiques dans les deux sens par fichier ou par WebRTC avec double confirmation. Tester deux échanges successifs sur deux profils Chromium, avec les fichiers de l’APK, la signalisation locale puis PeerJS Cloud. Les suppressions restent locales.
- [x] Aligner l’inspection, les sons et les corrections du mélange sur Android. Afficher les probabilités et les variantes des 78 OLL et PLL, avec 16 cas en deux temps.
- [x] Rendre les widgets et le chrono redimensionnables, intégrer les réglages des objectifs, déplacer les commandes en haut et appliquer le verre et les dégradés aux nouveaux profils.
- [x] Distinguer l’historique filtrable, la progression par série et le profil global 3×3 avec pistes de travail.
- [ ] Valider le transfert sur téléphone Android réel et sur réseaux séparés. Contrôler le repère et les sons avec un GAN i4 physique.

## Interface graphite et violet

- [x] Harmoniser les angles des panneaux et des commandes, les barres de navigation et les états de sélection. Préserver les préférences existantes.
- [x] Donner une adresse aux outils, aux éditeurs de la bibliothèque et aux reconstitutions avec retour au clavier et navigation du navigateur.
- [x] Filtrer les widgets et l’historique, conserver les numéros des temps et retrouver la position de lecture. Vérifier la lisibilité à partir de 320 px.
- [x] Vérifier le mélange enregistré coup par coup avec le patron 2D et afficher les étapes du GAN à côté du cube sur ordinateur.
- [x] Documenter les [critiques simulées et leurs corrections](REVUE-INTERFACE.md).

## Chrono, suivi et duels

- [x] Inspection par défaut, mode focus et enchaînement automatique avec le GAN. Arrêt manuel, correction et suppression sous le temps.
- [x] Sessions locales nommées incluses dans les sauvegardes. Profil par série et graphique indépendant du défilement.
- [x] Repères des quatre paires F2L, animation des couches du cube et reconstitution par étape avec curseur.
- [x] Page des réglages, panneaux défilants, apparence personnalisable et vidéos locales jusqu’à 1 Gio.
- [x] Duel 3×3 privé à deux joueurs, avec code et mélange commun via WebRTC.
- [ ] Valider les performances sur un GAN i4 physique et les duels entre réseaux domestiques différents.

## Phase 1 · Chrono 3×3 et PLL T

- [x] Chrono clavier et tactile, saisie, pénalités, historique IndexedDB et suppression annulable.
- [x] Ao5 et Ao12, gestion des DNF, séparation des simulations et essais assistés.
- [x] Moteur de 54 facettes, aperçu 3D, correction du mélange, validation de la cible et répétition continue.
- [x] PLL T en modes objectif et strict, AUF optionnel, indicateur de réaction estimée.
- [x] Simulateur indépendant et adaptateur Web Bluetooth GAN expérimental.
- [x] Enregistrement ordonné, détection des pertes et des doublons, conservation des interruptions.
- [x] Replay 3D, curseur, vitesse et pas, bibliothèque PLL T.
- [x] Français et anglais, thèmes clair, sombre et système, mouvement réduit, accent et touche du chrono.
- [x] Sauvegarde JSON des tentatives et restauration sans doublons.
- [x] Manifeste, cache hors ligne, liens par fragment et build avec base configurable.
- [x] Écrire le workflow de contrôle et de publication Pages.
- [x] Activer GitHub Pages et vérifier une [publication publique](https://speedvibecuber.github.io/Tracube/).
- [x] Intégrer la direction Sillage au chrono et aux exercices, avec navigation compacte, mode plein écran et vagues désactivables.
- [x] Animer le décor Sillage au repos, suspendre le mouvement pendant le chrono et les exercices chronométrés, suivre la réduction des animations en mode Système et permettre une activation explicite.
- [x] Tester la lecture MP4 et WebM avec la vidéo Sillage. Ce décor a depuis été retiré au profit des fichiers personnalisés.
- [x] Guider le calibrage des six faces et tester les 24 orientations simulées avec une PLL T stricte.
- [x] Comparer les durées du cube et du navigateur dans le replay et signaler les horodatages indisponibles ou incohérents.
- [x] Étudier la reconnexion du pilote 3.0.2 et tester la reprise avec sélection manuelle après coupure simulée.
- [x] Confirmer les coups et le parcours PLL T sur le GAN i4 (retour du testeur).
- [x] Régler la vue de calibrage de face avec 15° d’inclinaison et vérifier dans Chromium la réception de rafales simulées.
- [x] Confirmer les mouvements rapides sur le GAN i4 après correction (retour du testeur).
- [x] Guider le mélange de la session libre et des exercices depuis une position valide, corriger un écart et recalculer le trajet après deux erreurs consécutives.
- [x] Tester la détection de l’adresse par annonces Bluetooth simulées, la saisie de secours et la mémorisation locale facultative après vérification.
- [x] Rendre le calibrage facultatif, corriger une erreur sur place et relire automatiquement l’état en cas de perte de coups.
- [x] Conserver la liaison pendant la navigation et les changements de cas. Recommencer avec Échap et signaler les erreurs en mode strict.
- [ ] [Valider la détection et la continuité de la séance sur le GAN i4 physique](GAN.md#connexion-sans-saisie).
- [ ] [Tester le mélange intelligent sur le GAN i4](GAN.md#mélange-intelligent) et relever le firmware. Seul ce modèle fait partie des essais matériels en cours.
- [x] Chronométrer les rafales sur l’horloge du cube, préserver les temps fiables malgré les coups intermédiaires récupérés et compléter les horodatages tardifs sans doubler les essais.
- [x] Vérifier la cohérence du résultat, du replay, de l’historique et des statistiques après une rafale simulée et un rechargement.
- [x] Récupérer sans attente prolongée un quart de tour prouvé, détecter une fin silencieuse et isoler le rendu du gyroscope.
- [ ] Valider sur le i4 le recentrage, la reprise après coupure et la fidélité des horloges avec une mesure indépendante.

## Étape intermédiaire · Soie et GAN i4

- [x] Adopter la première proposition, Soie, en assombrissant le centre et en limitant les reflets graphite aux bords. Remplacer les boutons en verre par des icônes et un accent cuivre.
- [x] Faire suivre la souris aux décors Soie et Sillage. Recentrer le fond à la sortie du pointeur et garder le chrono fixe.
- [x] Calculer l’animation de Soie dans un Web Worker, la suspendre pendant le chrono et respecter le mouvement réduit.
- [x] Centrer le chrono et les moyennes, ajouter les états de préparation, de concentration et de record, ainsi que l’historique latéral rétractable et le profil local.
- [x] Conserver les préférences, les données, le décor Sillage en option et le fonctionnement hors ligne.
- [x] Afficher une estimation identifiable quand le GAN confirme la fin sans transmettre son heure, exclure les estimations des records et corriger le même essai à réception d’un horodatage valide.
- [x] Tester les corrections après changement de cas, après le début du mélange suivant et au retour du compteur de 255 à 0.
- [ ] Comparer sur GAN i4 physique les durées, les fins récupérées et la réactivité à pleine vitesse.

## Interface · Brume

- [x] Revoir le chrono, la navigation, la bibliothèque, les exercices, les réglages, les replays et les statistiques dans les deux thèmes.
- [x] Regrouper les commandes de session, d’aperçu 3D, de copie et de mélange au-dessus du chrono. Préserver les raccourcis et les données locales.
- [x] Générer les trois plans du paysage et animer la brume. Limiter le déplacement à la souris à 4 px horizontalement et 2 px verticalement depuis le centre.
- [x] Suspendre le décor pendant le chronométrage et respecter la réduction de mouvement. Conserver Soie et Sillage en option.

## Interface · Chrono et widgets

- [x] Proposer [Quartz, Lagune et Braise](REVUE-INTERFACE.md) puis conserver leurs décors en option. Adapter les commandes et tableaux aux dimensions disponibles.
- [x] Donner un rôle au cube du chrono avec la lecture du mélange coup par coup. Limiter la parallaxe à 3 px horizontalement et 1,5 px verticalement.
- [x] Ajouter un mélange d’entraînement quotidien déterministe et comparer les moyennes actuelles aux records de la série manuelle.
- [x] Adopter le fond uni anthracite, l’accent Miel, le cube au-dessus du chrono et les colonnes latérales. Conserver les préférences existantes.
- [x] Rendre le modèle Speed interactif dans le chrono, la bibliothèque, les exercices et les replays. Conserver le modèle Classique et l’angle de calibrage du GAN.

- [x] Intégrer la mascotte dessinée, le décor animé Relief, les fonds locaux, les polices et les accents personnalisés. [Revue simulée de l’interface](REVUE-INTERFACE.md).
- [x] Placer le mélange du jour et Infinite F2L dans Session libre. Ajouter le patron à 54 facettes, la réduction des widgets et le repère d’insertion au glisser-déposer.

### Chrono par cas et disposition

- [x] Harmoniser les algorithmes, rappels et prédictions avec le jaune en haut et le vert devant. Suivre la paire F2L en masquant les autres pièces.
- [x] Ouvrir le chrono depuis la fiche, conserver le mélange et séparer les résultats par cas et par variante. Garder le blanc en haut en 3×3 libre.
- [x] Ajouter le plan interactif, les alignements, la place au-dessus du chrono et cinq widgets de statistiques. Supprimer le défilement horizontal. Garder le patron 2D par défaut et rendre la vue 3D facultative.
- [x] Afficher les images importées en entier, sans filtre et à pleine intensité. Proposer le recadrage en option.
- [ ] Confirmer le passage du 3×3 libre aux cas jaunes puis le retour avec un GAN i4 physique.

### Recette logicielle

129 tests Vitest et 62 scénarios Playwright. Les essais incluent le défilement à la molette, la lecture des quatre paires F2L, le suivi du gyroscope et deux manches WebRTC entre deux navigateurs avec une signalisation simulée. La suite couvre notamment la correction d’un mauvais tour, les rafales, les doublons, les pertes, la coupure, la sauvegarde unique, les variantes strictes, l’AUF, deux essais de suite, les pénalités, les imports répétés, la migration IndexedDB, les groupes mixtes, le suivi de la souris, le redémarrage hors ligne, les exercices CFOP, la reprise d’une étape de replay, les révisions et le CSV. Les tests de mise en page utilisent 1366 × 768 et 1920 × 1080 en français et anglais dans les deux thèmes. Le centrage et les commandes sont également vérifiés à 320 × 568, 390 × 844 et 667 × 375. Les événements matériels de test sont fictifs. Voir [les commandes](README.md#contrôles).

## Phase 2 · Apprentissage

- [x] Classer les cas CFOP en cours, non appris ou appris par sélection multiple avec Maj + clic, au clavier ou au toucher. Inclure les statuts dans la sauvegarde et la restauration.
- [x] Retrouver les cas en cours dans Entraînement et revenir à leur fiche. Partager la géométrie des autocollants et les couleurs entre le cube 3D, les schémas et les exercices.

- [x] Proposer 24 exercices sur écran, dont prédiction PLL, OLL, CP et EO, rappel, transitions, inspection, XX-Cross et premières cibles Speffz. Vérifier les solutions, la relecture et le bilan local.
- [ ] Étendre les cas avancés générés à des catalogues complets avec solutions optimisées. Vérifier les ateliers sur GAN physique.

- [x] Intégrer [21 PLL et 57 OLL](README.md#bibliothèque-oll-et-pll), avec un algorithme par cas, un diagramme, des favoris et une vue 3D pas à pas et la lecture à vitesse réglable.
- [x] Vérifier les 78 préparations, les solutions strictes et l’unicité des motifs à un ajustement de la face supérieure près.
- [x] Accepter une OLL avec les deux premiers étages intacts, passer au cas suivant depuis la position réelle et isoler les statistiques par cas.
- [x] Proposer les deux temps sur les 57 OLL et 21 PLL, vérifier chaque étape et tester le mode strict avec et sans AUF.
- [x] Ajouter des variantes personnelles vérifiées sur les cas existants, conserver les séquences dans les replays et les sauvegardes et séparer les statistiques par variante.
- [x] Créer, prévisualiser, modifier et supprimer des [cas et groupes personnels](README.md#cas-et-groupes-personnels). Vérifier les séquences et enchaîner des groupes mixtes dans l’ordre choisi.
- [x] Inclure les notes de doigté, les cas et les groupes dans les sauvegardes. Conserver les anciens essais et replays après modification ou suppression.
- [ ] Documenter les doigtés vérifiés des algorithmes du catalogue.
- [x] Proposer [72 croix, 72 X-Cross et 164 F2L](README.md#croix-x-cross-et-f2l) avec filtres, objectifs et séquences strictes. Tester les préparations et solutions en simulation.
- [x] Afficher les réussites et la prochaine révision par variante GAN, avec espacement progressif et reprise immédiate après erreur.
- [x] Estimer les [étapes CFOP](README.md#découpage-cfop-et-révision) sur les résolutions complètes. Proposer la correction de la couleur, le décompte des pauses à seuil réglable et les durées par étape. Tester X-Cross, sauts, AUF et reconnaissance des 78 OLL et PLL dans les 24 orientations. Vérifier la transition depuis la dernière insertion sur les 57 OLL.
- [x] Lancer un exercice depuis la position réelle d’un passage du replay et proposer le passage répétable le plus long de la résolution lorsque les temps le permettent.
- [ ] Renforcer la détection des croix transitoires, corriger et enregistrer les frontières, estimer la reconnaissance et comparer à une croix optimale prouvée.
- [ ] Étendre les F2L aux autres couleurs et aux cas avancés. Ajouter COLL, Winter Variation et ZBLL.
- [x] [Infinite F2L](README.md#infinite-f2l) avec modèle virtuel indépendant, emplacements protégés, régénération différée, 2-gen, défis 1/3/5 min, historique, tri par cas, replay et reprise depuis une position enregistrée.
- [x] [Repérage](README.md#repérage) avec couleur cachée, suivi des coins et des arêtes et lecture pas à pas.
- [ ] Valider Infinite F2L sur GAN i4 physique, notamment le gyroscope et le retour aux exercices classiques.
- [ ] Étendre la reconnaissance, les défis et les révisions. Étudier l’entraînement aux paires libres et la comparaison de variantes.
- [ ] Coaching sur plusieurs résolutions, comparaison synchronisée des replays, objectifs et programme quotidien.

## Phase 3 · Couverture et livraison

- [x] Intégrer le widget **Cube connecté** dans le chrono 3×3, avec suivi du gyroscope, animation des faces et guidage depuis la position réelle. Conserver la liaison du GAN entre les écrans.
- [x] Installer le patron 2D sous le chrono par défaut, renommer le découpage **Détails** et ouvrir l’historique depuis les derniers temps ou un raccourci.
- [x] Regrouper les exercices par méthode, isoler la résolution libre dans le chrono et garder le bilan des exercices.
- [x] Densifier la bibliothèque, séparer les défilements et utiliser Sora par défaut. Activer les animations en respectant les préférences existantes.
- [x] Permettre d’attribuer sept touches et signaler les conflits.
- [ ] Mesurer la fluidité sur téléphone et vérifier les transitions chrono, clavier et exercices avec un GAN i4 physique.

- [x] Prévisualiser les treize widgets, dont le mélange actuel en 2D et 3D, avec activation directe par vignette.
- [x] Ajouter un œil ASCII plein écran au dixième clic rapide sur le logo. Isoler les commandes du chrono et libérer les écouteurs à la fermeture.

- [x] Intégrer le sélecteur des 17 épreuves, les icônes de Cubic Timer et les mélanges d’entraînement. Conserver les anciens temps dans la série 3×3.
- [x] Filtrer la progression, les records et l’historique par épreuve. Ajouter une grande courbe interactive, la saisie des coups FMC et les séries Multi-Blind.
- [x] Offrir une place de widget supplémentaire sous les moyennes, le fond uni par défaut et la navigation par icônes.
- [x] Grouper les mouvements par nom et priorité, avec aperçu, modification, annulation et sauvegarde JSON.
- [ ] Compléter la validation réglementaire WCA, l’inspection de compétition, les mélanges et formats officiels.
- [x] Ajouter les courbes, la médiane, l’écart interquartile, la Mo3 et les Ao50/100/1000 par série. [Exporter toutes les tentatives en CSV](README.md#progression-et-csv).
- [ ] Import csTimer avec aperçu et annulation, sessions avancées, rappels de sauvegarde et personnalisation.
- [x] [Treize widgets du chrono](README.md#chrono-et-widgets) réorganisables, redimensionnables et épinglables, avec mémorisation séparée des dispositions Simple et Complet et accès tactile aux panneaux.
- [ ] Étendre ces réglages aux écrans des exercices connectés avec mémorisation par type d’entraînement.
- [ ] Finaliser installation hors ligne et recette de déploiement.
