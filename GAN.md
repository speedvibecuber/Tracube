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

Conserver le blanc en haut, le vert devant et le rouge à droite. Tester `R U R' U'`, puis `U R U' R'` pour revenir à l’état résolu. Vérifier chaque face et le retour de la préparation initiale. En cas d’écart, quitter et reconnecter depuis un état résolu. Le repère des faces est fixe. Recentrer agit sur la caméra et sur l’orientation gyroscopique lorsqu’elle est reçue.

Exécuter la [préparation et la solution PLL T](README.md#pll-t). Attendre deux secondes avant le premier mouvement. Comparer les tours, l’état final et le temps du replay à un relevé indépendant. L’horloge de référence est performance.now() à réception. La latence Bluetooth, les rafales et les notifications récupérées limitent la précision. Les horodatages du cube restent disponibles dans le JSON. Les pertes détectées et les coupures excluent la tentative des records. La reconnexion se fait par sélection manuelle.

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
