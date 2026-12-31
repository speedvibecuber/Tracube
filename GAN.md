# GAN i4 · Connexion et essais

## Éléments vérifiés dans la documentation

Les essais matériels portent uniquement sur le [GAN i4](https://www.gancube.com/products/gan-i4-smart-cube). Le testeur a confirmé la détection des coups et le fonctionnement du parcours PLL T sur son exemplaire. Il a confirmé le bon fonctionnement des séries rapides après correction. La version du firmware reste à relever dans HARDWARE, ou à indiquer comme inconnue si elle manque.

Le constructeur indique le suivi des mouvements, CubeStation et le réveil par la face blanche. Le i4 est absent de la liste de compatibilité du pilote 3.0.2. Les résultats de cet exemplaire ne garantissent pas la compatibilité des autres firmwares.

[gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) est chargé à la demande sous licence MIT. Son [API](https://github.com/afedotov/gan-web-bluetooth) propose connectGanCube, events$ et sendCubeCommand. L’adaptateur traite les événements MOVE, FACELETS, GYRO, BATTERY, HARDWARE et DISCONNECT. Les tests logiciels injectent des événements fictifs et contrôlent les commandes. Le simulateur produit ses propres mouvements, sans radio. Aucun essai logiciel ne valide le matériel.

[cubing.js 0.66.1](https://www.npmjs.com/package/cubing/v/0.66.1) propose notamment Alg et TwistyPlayer sous MPL-2.0 ou GPL-3.0-or-later. Le projet utilise ici un moteur de facettes et un rendu SVG internes. Les documents consultés ne garantissent pas la prise en charge de toutes les versions du GAN i4.

## Protocole GAN i4

### Connexion sans saisie

Utiliser Chrome sur PC, en HTTPS ou sur localhost. Fermer Cube Station, réveiller le GAN i4 puis choisir **Entraînement → Connecter un GAN**. Sélectionner le cube dans la fenêtre Bluetooth. Tracube cherche uniquement les annonces du cube choisi et continue après un paquet incomplet. Dès qu’il reçoit une adresse exploitable et un état valide, la préparation commence, cube résolu ou mélangé.

Le [pilote GAN](https://github.com/afedotov/gan-web-bluetooth/blob/master/src/gan-smart-cube.ts) exige toujours l’adresse en interne. La connexion sans saisie dépend de la disponibilité de `BluetoothDevice.watchAdvertisements()` et des données constructeur. Si le navigateur refuse l’accès ou si aucune annonce utilisable n’arrive après huit secondes, un panneau de secours apparaît. Quand l’écoute reste active, une annonce tardive suffit encore à terminer la connexion. Si la lecture de l’état échoue, immobiliser les faces et choisir **Relire le cube**. Confirmer manuellement un cube résolu uniquement après vérification visuelle.

Une adresse vérifiée par une lecture complète est réutilisée pour le même identifiant Bluetooth dans la page. Pour conserver une saisie de secours après rechargement, cocher **Mémoriser ce cube sur ce navigateur**. Cette option enregistre l’adresse dans le stockage local du site. Elle est exclue des tentatives et des sauvegardes. **Bluetooth → Oublier ce cube** efface cette association et coupe la liaison. Les autorisations Bluetooth du navigateur restent gérées par Chrome.

### Une connexion pour toute la séance

1. Préparer PLL T. Faire un mauvais tour et vérifier que le guide affiche une correction. Pendant l’exécution, appuyer sur **Échap** pour conserver l’essai interrompu hors records et refaire le même cas depuis la position réelle.
2. Ouvrir **Bibliothèque**, tourner une face, sélectionner **OLL 27** puis **Travailler ce cas**. Le nouveau trajet doit tenir compte de ce tour sans afficher le sélecteur Bluetooth.
3. Passer par **Progression** et **Chrono**. Les mouvements actualisent le cube en arrière-plan sans déclencher le chrono. Le bouton **Mélange intelligent** du chrono utilise le GAN déjà connecté. **Bluetooth → Reprendre** ramène à l’entraînement. Les options de séquence stricte et d’AUF restent modifiables dans le menu Bluetooth des exercices.
4. Utiliser **Bluetooth → Déconnecter** pour terminer la liaison. Recharger la page, fermer l’onglet ou couper la radio nécessite une nouvelle sélection dans Chrome.

### Calibrage des six faces

1. Présenter la face verte de face. Incliner légèrement le cube pour voir le jaune au-dessus pour un cas, le blanc pour une résolution libre. La caméra de référence montre une inclinaison de 15° sans rotation latérale. Le gyroscope reprend à la fin du calibrage avec cette pose comme origine. Sur un cube résolu, choisir **Calibrer les faces** sous le rendu 3D. Le guide demande `U U' F F' R R' D D' L L' B B'`. Chaque paire revient au cube résolu. Le sens horaire se lit en regardant directement la face concernée.
2. Vérifier la progression sur les six faces puis la mention **Faces calibrées**. Le calibrage associe les noms reçus aux six faces parmi 24 orientations possibles. Ces tours sont exclus du chrono, du mélange et des tentatives. En cas d’erreur, annuler le dernier geste sur la même face, puis poursuivre à l’étape indiquée. Le repère du capteur peut différer des couleurs avant la fin du calibrage.
3. **Utiliser le repère standard** ou **Échap** quitte le calibrage à tout moment. Le guide reprend depuis la position réelle en utilisant le repère du mode actif. Le passage du 3×3 libre aux algorithmes correspond à un demi-tour autour de la face avant, de URFDLB à DLFURB. **Recentrer** agit uniquement sur la caméra et le gyroscope. Le repère calibré reste valable pendant les changements de cas et les relectures de la même connexion.
4. Tester `R U R' U'`, puis `U R U' R'` pour revenir à l’état résolu. Comparer les facettes au rendu 3D. Le même guide est accessible dans **Simulateur → Calibrer les faces**.

### Mélange intelligent

1. Depuis **Chrono → 3×3 · Session libre → Mélange intelligent**, connecter le GAN i4 déjà mélangé, blanc en haut, vert devant. Vérifier que le rendu correspond au cube. Le départ mélangé utilise le repère standard du capteur. Pour calibrer les faces, partir du cube résolu.
2. Tourner une autre face que celle du premier coup, puis suivre la correction indiquée. Vérifier que la suite du mélange reprend.
3. Faire deux erreurs de suite sur des faces différentes. Continuer quelques tours, puis s’arrêter au moins 350 ms. Suivre le nouveau trajet. Le cube doit correspondre au mélange initial du chrono et afficher **Prêt**.
4. Résoudre, puis vérifier dans **Revoir** que la préparation est exclue du temps. Enchaîner avec **Mélange suivant**.
5. Avec le même GAN connecté, choisir **OLL 27** dans le sélecteur. Orienter la face supérieure en gardant les deux premiers étages intacts, puis choisir **Cas suivant**. Vérifier le départ depuis la position obtenue.

### Mouvements rapides

Depuis un cube résolu et calibré, effectuer six fois de suite `R U R' U'` à vitesse normale puis à vitesse élevée. Après chaque série de 24 tours, le cube et le rendu doivent être résolus et la préparation PLL T doit retrouver son état initial. Refaire la PLL T à vitesse élevée. Vérifier la liste des coups dans **Revoir**.

Tracube compare les états et les tours qui portent le même numéro, en tenant compte du retour de 255 à 0. Un mouvement déjà traité ne tourne jamais une seconde fois le cube. Un message tardif peut fournir l’horodatage manquant d’un geste récupéré. Sur la même connexion, Tracube vérifie le numéro, la face, le sens et la cohérence de l’horloge du cube. La correction reste possible après un changement de cas ou un nouveau mélange, tant que moins de 128 tours séparent les deux messages. Au-delà, le compteur circulaire devient ambigu. La correction conserve l’identifiant et les pénalités. Les coups en ordre sont traités immédiatement. Si un tour manque, Tracube laisse 45 ms au message direct pour arriver avant d’utiliser une preuve par les facettes. Une preuve reçue ensuite est exploitée dès son arrivée. Sans preuve, le site demande un état à 90 ms puis à 550 ms, après le seuil de 500 ms du pilote pour consulter son historique. La limite de 1,5 s sert uniquement à déclarer une perte non résolue.

Si le guide indique le dernier quart de tour du mélange ou si la position est à un quart de tour de l’objectif et que le flux se tait, Tracube demande une lecture après 120 ms pour détecter une fin silencieuse. Ailleurs, après trois tours en 220 ms ou moins, une pause de 540 ms déclenche une seule vérification du pilote. Un nouveau coup annule la lecture prévue. Ces délais logiciels excluent le transport Bluetooth et la charge du navigateur. Le gyroscope actualise seulement la vue 3D.

En dehors du calibrage, un seul quart de tour manquant peut être reconstitué si un état complet et les tours suivants connus le déterminent sans ambiguïté. Ce tour est marqué comme récupéré, sans horodatage du cube inventé. Un coup récupéré entre le départ et la fin ne suffit pas à invalider la mesure. Le replay reste accessible. Si l’ordre des arrivées a dû être corrigé, le JSON conserve l’heure initiale dans `receivedAt`.

Si la suite présente encore un trou ou si l’état reçu contredit les coups, Tracube écarte l’essai des records et demande automatiquement un nouvel état complet sur la même liaison. Si nécessaire, immobiliser les faces et choisir **Relire le cube**. Noter le message, le firmware et le moment de la perte si elle se répète.

### Horloges et coupures

Exécuter la [préparation et la solution PLL T](README.md#pll-t). Attendre deux secondes avant le premier mouvement. Dans **Revoir**, comparer les tours, l’état final et le temps du replay à un relevé indépendant. Relever les durées à réception et sur le cube, l’écart maximal et la correspondance URFDLB des capteurs si elle est disponible.

Le [pilote GAN 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) peut transmettre plusieurs mouvements en bloc après récupération de l’historique. Une heure de réception du pilote (`driverMs`) peut donc précéder la livraison à Tracube (`at`). Les coups issus de l’historique peuvent manquer de l’une ou des deux heures.

- **Horloge du cube** — Pour une suite continue de numéros, la durée est la différence entre le dernier et le premier `cubeMs` d’exécution. Les valeurs présentes doivent croître. Le débordement du compteur 32 bits est traité séparément du compteur des coups. Un saut de plus de cinq secondes au-delà de 110 % de l’intervalle de réception est traité comme une anomalie. Cette marge de contrôle permet la livraison groupée d’un algorithme rapide. L’horloge interne peut dériver, sa précision physique reste à mesurer.
- **Réception** — Si l’horloge matérielle est inutilisable, deux bornes directes cohérentes du pilote peuvent fournir l’intervalle. À défaut, Tracube utilise `performance.now()` si l’ordre des arrivées aux bornes est fiable. Aucune durée ne mélange les origines de deux horloges.
- **Temps estimé** — Le GAN i4 peut confirmer la dernière position sans transmettre l’heure du dernier tour. Si le départ et l’avant-dernier tour ont une heure matérielle cohérente, Tracube ajoute à leur durée la médiane des cinq derniers intervalles mesurés entre tours consécutifs. Il faut au moins trois intervalles et une médiane de 500 ms maximum. Le délai de lecture Bluetooth est exclu. Le signe **≈** identifie ce temps dans l’historique et le replay. L’heure brute du mouvement reste absente. La tentative est exclue des records et des moyennes jusqu’à réception d’une mesure fiable.
- **Temps indisponible** — En l’absence de mesure ou d’estimation possible, l’essai reste visible avec un tiret et hors records.
- **Replay** — Le curseur suit la mesure retenue. Seule la position visuelle des coups intermédiaires sans heure est interpolée entre deux points connus. Le temps final ne repose jamais sur cette interpolation. L’écart maximal compare les durées écoulées sur les deux horloges aux points disponibles. Il ne mesure pas la latence absolue.

Pour la recette sur GAN i4, répéter la PLL T à vitesse normale puis rapide avec une mesure indépendante du premier au dernier geste. Dans **Revoir**, vérifier que les essais avec des coups intermédiaires récupérés affichent le temps du cube et que la dernière étape correspond au résultat. Comparer les temps avant et après rechargement.

Après une coupure, vérifier la conservation de la tentative interrompue hors records. Choisir **Reconnecter le GAN**, sélectionner le cube et reprendre la synchronisation depuis l’état courant. Le pilote [gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) appelle `navigator.bluetooth.requestDevice()` dans `connectGanCube`. Son API publique ne permet pas de lui passer un appareil déjà sélectionné. La reprise reste manuelle.

Les tests logiciels vérifient les 24 orientations, les erreurs, les horodatages et une reconnexion simulée. La connexion sans saisie et la précision des horloges restent à vérifier sur le i4.

### Fiche GAN i4

- [x] Vérifier la détection des coups et le parcours PLL T sur le GAN i4 (retour du testeur).
- [x] Confirmer les séries rapides après mise à jour (retour du testeur).
- [ ] Tester la détection sans saisie, une erreur de calibrage et la navigation pendant une seule connexion.
- [ ] Vérifier le mélange intelligent, le départ déjà mélangé et l’enchaînement des cas sur le GAN i4.
- [ ] Réveiller par la face blanche. Tester refus puis connexion. Relever modèle, Chrome, OS et firmware.
- [ ] Exécuter la séquence connue puis son inverse et valider le repère des six faces.
- [ ] Tourner le cube entier et vérifier le recentrage si le gyroscope répond. Aucun départ du chrono ne doit se produire.
- [ ] Vérifier la batterie si disponible, puis effectuer le parcours PLL T avec R R pour R2.
- [ ] Couper Bluetooth en cours d’essai, vérifier le classement hors records, reconnecter et resynchroniser.
- [ ] Comparer le replay pas à pas, le dernier mouvement, le temps et la sauvegarde unique. Répéter avec Entrée.
- [ ] En cas de fin estimée, commencer le mélange suivant. Si le dernier horodatage arrive ensuite, vérifier que le temps exact remplace **≈** sans doublon et sans modifier la préparation en cours.
