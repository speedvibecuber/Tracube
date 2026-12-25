# GAN i4 · Connexion et essais

## Éléments vérifiés dans la documentation

Les essais matériels portent uniquement sur le [GAN i4](https://www.gancube.com/products/gan-i4-smart-cube). Le testeur a confirmé la détection des coups et le fonctionnement du parcours PLL T sur son exemplaire. Il a confirmé le bon fonctionnement des séries rapides après correction. La version du firmware reste à relever dans HARDWARE, ou à indiquer comme inconnue si elle manque.

Le constructeur indique le suivi des mouvements, CubeStation et le réveil par la face blanche. Le i4 est absent de la liste de compatibilité du pilote 3.0.2. Les résultats de cet exemplaire ne garantissent pas la compatibilité des autres firmwares.

[gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) est chargé à la demande sous licence MIT. Son [API](https://github.com/afedotov/gan-web-bluetooth) propose connectGanCube, events$ et sendCubeCommand. L’adaptateur traite les événements MOVE, FACELETS, GYRO, BATTERY, HARDWARE et DISCONNECT. Les tests logiciels injectent des événements fictifs et contrôlent les commandes. Le simulateur produit ses propres mouvements, sans radio. Aucun essai logiciel ne valide le matériel.

[cubing.js 0.66.1](https://www.npmjs.com/package/cubing/v/0.66.1) propose notamment Alg et TwistyPlayer sous MPL-2.0 ou GPL-3.0-or-later. Le projet utilise ici un moteur de facettes et un rendu SVG internes. Les documents consultés ne garantissent pas la prise en charge de toutes les versions du GAN i4.

## Protocole GAN i4

Utiliser Chrome sur PC, HTTPS ou localhost. Fermer les autres applications utilisant le cube. Lancer **Entraînement → Connecter un GAN**. Le navigateur demande de sélectionner le cube. Le pilote peut demander l’adresse Bluetooth si la détection échoue. Elle n’est pas enregistrée par Tracube. Une lecture complète et cohérente permet de partir du cube résolu ou mélangé. Si la lecture est indisponible, confirmer manuellement uniquement après vérification visuelle.

### Calibrage des six faces

1. Présenter la face verte de face, légèrement inclinée pour voir le blanc au-dessus. La caméra de référence montre une inclinaison de 15° sans rotation latérale. Le gyroscope reprend à la fin du calibrage avec cette pose comme origine. Après synchronisation, le guide demande `U U' F F' R R' D D' L L' B B'`. Chaque paire revient au cube résolu. Le sens horaire se lit en regardant directement la face concernée.
2. Vérifier la progression sur les six faces puis la mention **Faces calibrées**. Le calibrage associe les noms reçus aux six faces parmi 24 orientations possibles. Ces tours sont exclus du chrono, du mélange et des tentatives. Une séquence incohérente, une perte ou une récupération interrompt le calibrage. Revenir au cube résolu et choisir **Relire le cube**.
3. Avant le premier tour, **Utiliser le repère standard** conserve la correspondance URFDLB du pilote sans la vérifier. **Recentrer** agit uniquement sur la caméra et le gyroscope. Le repère des tours reste valable jusqu’à une nouvelle synchronisation.
4. Tester `R U R' U'`, puis `U R U' R'` pour revenir à l’état résolu. Comparer les facettes au rendu 3D. Le même guide est accessible dans **Simulateur → Calibrer les faces**.

### Mélange intelligent

1. Depuis **Chrono → 3×3 · Session libre → Mélange intelligent**, connecter le GAN i4 déjà mélangé, blanc en haut, vert devant. Vérifier que le rendu correspond au cube. Le départ mélangé utilise le repère standard du capteur. Pour calibrer les faces, partir du cube résolu.
2. Tourner une autre face que celle du premier coup, puis suivre la correction indiquée. Vérifier que la suite du mélange reprend.
3. Faire deux erreurs de suite sur des faces différentes. Continuer quelques tours, puis s’arrêter 1,5 s. Suivre le nouveau trajet. Le cube doit correspondre au mélange initial du chrono et afficher **Prêt**.
4. Résoudre, puis vérifier dans **Revoir** que la préparation est exclue du temps. Enchaîner avec **Mélange suivant**.
5. Avec le même GAN connecté, choisir **OLL 27** dans le sélecteur. Orienter la face supérieure en gardant les deux premiers étages intacts, puis choisir **Cas suivant**. Vérifier le départ depuis la position obtenue.

### Mouvements rapides

Depuis un cube résolu et calibré, effectuer six fois de suite `R U R' U'` à vitesse normale puis à vitesse élevée. Après chaque série de 24 tours, le cube et le rendu doivent être résolus et la préparation PLL T doit retrouver son état initial. Refaire la PLL T à vitesse élevée. Vérifier la liste des coups dans **Revoir**.

Tracube compare les états et les tours qui portent le même numéro, en tenant compte du retour de 255 à 0. Les doublons et les anciens paquets sont ignorés. Si un tour manque, l’application laisse le pilote récupérer l’historique, demande un état complet après 650 ms et attend jusqu’à 1,5 s par trou. Les coups sans retard sont traités immédiatement.

En dehors du calibrage, un seul quart de tour manquant peut être reconstitué si un état complet et les tours suivants connus le déterminent sans ambiguïté. Ce tour est marqué comme récupéré, sans horodatage du cube inventé. Un tour récupéré pendant l’exécution ou une incertitude sur les bornes du chrono exclut le temps des records. Le replay reste accessible. Si l’ordre des arrivées a dû être corrigé, le JSON conserve l’heure initiale dans `receivedAt`.

Si l’erreur persiste, noter le message précis, le firmware et le moment de la perte (calibrage, préparation ou exécution). **Coup manquant** signifie que la suite n’a pas pu être reconstituée. **L’état reçu ne correspond pas aux coups** indique un désaccord au même numéro. Dans les deux cas, immobiliser les faces et choisir **Relire le cube**. Pour refaire le calibrage, revenir au cube résolu.

### Horloges et coupures

Exécuter la [préparation et la solution PLL T](README.md#pll-t). Attendre deux secondes avant le premier mouvement. Dans **Revoir**, comparer les tours, l’état final et le temps du replay à un relevé indépendant. Relever les durées à réception et sur le cube, l’écart maximal et la correspondance URFDLB des capteurs si elle est disponible.

La référence reste `performance.now()` à réception. Le replay compare, à chaque tour, les deux durées écoulées depuis le premier mouvement. L’écart maximal est la plus grande différence absolue entre ces durées. Il ne mesure pas la latence Bluetooth absolue. La comparaison nécessite au moins deux mouvements, des horodatages du cube strictement croissants et aucune récupération. Les horodatages bruts restent dans le JSON.

Après une coupure, vérifier la conservation de la tentative interrompue hors records. Choisir **Reconnecter le GAN**, sélectionner le cube et reprendre la synchronisation depuis un état résolu. Le pilote [gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) appelle `navigator.bluetooth.requestDevice()` dans `connectGanCube`. Son API publique ne permet pas de lui passer un appareil déjà sélectionné. La reprise reste manuelle.

Les tests logiciels vérifient les 24 orientations, les erreurs, les horodatages et une reconnexion simulée. Le correctif des rafales et la précision des horloges restent à vérifier sur le i4.

### Fiche GAN i4

- [x] Vérifier la détection des coups et le parcours PLL T sur le GAN i4 (retour du testeur).
- [x] Confirmer les séries rapides après mise à jour (retour du testeur).
- [ ] Vérifier le mélange intelligent, le départ déjà mélangé et l’enchaînement des cas sur le GAN i4.
- [ ] Réveiller par la face blanche. Tester refus puis connexion. Relever modèle, Chrome, OS et firmware.
- [ ] Exécuter la séquence connue puis son inverse et valider le repère des six faces.
- [ ] Tourner le cube entier et vérifier le recentrage si le gyroscope répond. Aucun départ du chrono ne doit se produire.
- [ ] Vérifier la batterie si disponible, puis effectuer le parcours PLL T avec R R pour R2.
- [ ] Couper Bluetooth en cours d’essai, vérifier le classement hors records, reconnecter et resynchroniser.
- [ ] Comparer le replay pas à pas, le dernier mouvement, le temps et la sauvegarde unique. Répéter avec Entrée.
