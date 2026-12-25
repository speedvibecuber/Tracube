# Connexion GAN et recette matérielle

## Éléments vérifiés dans la documentation

| Modèle | Source constructeur | Indication de l’éditeur du pilote | Essai physique |
| --- | --- | --- | --- |
| [GAN i4](https://www.gancube.com/products/gan-i4-smart-cube) | CubeStation, suivi des mouvements et réveil par la face blanche | Modèle absent de la liste de la version 3.0.2 | À faire |
| [GAN i Carry 4](https://www.gancube.com/products/gan-i-carry-4-smart-cube) | Connexion à l’application, pile bouton remplaçable et réveil par la face blanche | Le i Carry 2 figure dans la liste. Le i Carry 4 n’y figure pas. | À faire |

Les fiches ne donnent pas de matrice de compatibilité Web Bluetooth par firmware. Pour chaque exemplaire, relever la version reçue dans HARDWARE, ou « inconnue » si elle manque. La présence d’un modèle voisin ne prouve aucune compatibilité.

[gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) est chargé à la demande sous licence MIT. Son [API](https://github.com/afedotov/gan-web-bluetooth) propose connectGanCube, events$ et sendCubeCommand. L’adaptateur traite les événements MOVE, FACELETS, GYRO, BATTERY, HARDWARE et DISCONNECT. Les tests logiciels injectent des événements fictifs et contrôlent les commandes. Le simulateur produit ses propres mouvements, sans radio. Aucun essai logiciel ne valide le matériel.

[cubing.js 0.66.1](https://www.npmjs.com/package/cubing/v/0.66.1) propose notamment Alg et TwistyPlayer sous MPL-2.0 ou GPL-3.0-or-later. Le projet utilise ici un moteur de facettes et un rendu SVG internes. Les documents consultés ne garantissent pas la prise en charge des deux firmwares recherchés.

## Protocole commun

Utiliser Chrome sur PC, HTTPS ou localhost. Fermer les autres applications utilisant le cube. Lancer **Entraînement → Connecter un GAN**. Le navigateur demande de sélectionner le cube. Le pilote peut demander l’adresse Bluetooth si la détection échoue. Elle n’est pas enregistrée par Tracube. Une lecture complète doit indiquer l’état résolu. Si la lecture est indisponible, confirmer manuellement uniquement après vérification visuelle.

### Calibrage des six faces

1. Garder le blanc en haut, le vert devant et le rouge à droite. Après synchronisation, le guide demande `U U' F F' R R' D D' L L' B B'`. Chaque paire revient au cube résolu. Le sens horaire se lit en regardant directement la face concernée.
2. Vérifier la progression sur les six faces puis la mention **Faces calibrées**. Le calibrage associe les noms reçus aux six faces parmi 24 orientations possibles. Ces tours sont exclus du chrono, du mélange et des tentatives. Une séquence incohérente, une perte ou une récupération interrompt le calibrage. Revenir au cube résolu et choisir **Relire le cube**.
3. Avant le premier tour, **Utiliser le repère standard** conserve la correspondance URFDLB du pilote sans la vérifier. **Recentrer** agit uniquement sur la caméra et le gyroscope. Le repère des tours reste valable jusqu’à une nouvelle synchronisation.
4. Tester `R U R' U'`, puis `U R U' R'` pour revenir à l’état résolu. Comparer les facettes au rendu 3D. Le même guide est accessible dans **Simulateur → Calibrer les faces**.

### Horloges et coupures

Exécuter la [préparation et la solution PLL T](README.md#pll-t). Attendre deux secondes avant le premier mouvement. Dans **Revoir**, comparer les tours, l’état final et le temps du replay à un relevé indépendant. Relever les durées à réception et sur le cube, l’écart maximal et la correspondance URFDLB des capteurs si elle est disponible.

La référence reste `performance.now()` à réception. Le replay compare, à chaque tour, les deux durées écoulées depuis le premier mouvement. L’écart maximal est la plus grande différence absolue entre ces durées. Il ne mesure pas la latence Bluetooth absolue. La comparaison nécessite au moins deux mouvements, des horodatages du cube strictement croissants et aucune récupération. Les horodatages bruts restent dans le JSON.

Après une coupure, vérifier la conservation de la tentative interrompue hors records. Choisir **Reconnecter le GAN**, sélectionner le cube et reprendre la synchronisation depuis un état résolu. Le pilote [gan-web-bluetooth 3.0.2](https://www.npmjs.com/package/gan-web-bluetooth/v/3.0.2) appelle `navigator.bluetooth.requestDevice()` dans `connectGanCube`. Son API publique ne permet pas de lui passer un appareil déjà sélectionné. La reprise reste manuelle.

Les tests logiciels vérifient les 24 orientations, les erreurs, les horodatages et une reconnexion simulée. La compatibilité et la précision de chaque exemplaire restent à mesurer.

### Fiche GAN i4

- [ ] Réveiller par la face blanche. Tester refus puis connexion. Relever modèle, Chrome, OS et firmware.
- [ ] Exécuter la séquence connue puis son inverse et valider le repère des six faces.
- [ ] Tourner le cube entier et vérifier le recentrage si le gyroscope répond. Aucun départ du chrono ne doit se produire.
- [ ] Vérifier la batterie si disponible, puis effectuer le parcours PLL T avec R R pour R2.
- [ ] Couper Bluetooth en cours d’essai, vérifier le classement hors records, reconnecter et resynchroniser.
- [ ] Comparer le replay pas à pas, le dernier mouvement, le temps et la sauvegarde unique. Répéter avec Entrée.

### Fiche GAN i Carry 4

- [ ] Vérifier la pile et réveiller le cube. Tester refus puis connexion. Relever modèle, Chrome, OS et firmware.
- [ ] Exécuter la séquence connue puis son inverse. Vérifier que le repère reste cohérent après une rotation physique.
- [ ] Relever séparément la disponibilité de GYRO et BATTERY. Tester le recentrage si possible.
- [ ] Introduire une erreur de préparation et suivre la correction. Résoudre le cas PLL T en rafale.
- [ ] Provoquer une coupure, vérifier la conservation hors records et resynchroniser après reconnexion.
- [ ] Vérifier dans le replay l’ordre des tours, le temps et l’unicité de la sauvegarde. Répéter avec Entrée.
