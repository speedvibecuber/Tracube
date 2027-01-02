# Tracube

Chronomètre multi-épreuve et atelier CFOP pour Chrome sur ordinateur. Le mode invité fonctionne en local. Un compte facultatif synchronise les résolutions et la carte de profil entre Web, Windows et Android 1.65. Voir [SPEC.md](SPEC.md), [ROADMAP.md](ROADMAP.md) et la [fiche GAN i4](GAN.md).

## Accès public

[Ouvrir Tracube sur GitHub Pages](https://speedvibecuber.github.io/Tracube/). Aucun compte ni accès à un portail privé n’est nécessaire. Si une ancienne version apparaît, fermer tous les onglets et fenêtres Tracube, puis rouvrir le lien.

## Carte de profil et version Windows

[Mon profil](https://speedvibecuber.github.io/Tracube/#timer/profile) permet de sélectionner jusqu’à quatre statistiques, dont une Ao personnalisée, et d’exporter sa carte en PNG. Voir le [guide des comptes, du transfert et de l’auto-hébergement](COMPTES.md).

[Télécharger Tracube pour Windows x64](https://speedvibecuber.github.io/Tracube/Tracube.exe) · [SHA-256](https://speedvibecuber.github.io/Tracube/Tracube.exe.sha256). Le programme portable non signé utilise Chrome ou Edge installé. Une fenêtre dédiée embarque le site hors ligne et utilise un profil distinct du navigateur habituel. Le serveur local n’écoute que sur `127.0.0.1:31653` et s’arrête à la fermeture de l’application. Utiliser le compte ou un export JSON pour récupérer un historique existant. Pour mettre à jour le programme, le fermer et remplacer le fichier EXE.

Pour construire le programme depuis Linux, préparer les dépendances Web avec `npm ci`, lancer `npm run build` et installer Chromium avec `npx playwright install chromium`. Avec Go 1.24 ou plus récent, lancer `bash windows/build.sh`. Le résultat se trouve dans `windows/Tracube.exe`. Le flux Pages le construit après les tests et l’ajoute au téléchargement hors du cache de la PWA.

## Chrono et widgets

Le chrono s’ouvre sur un fond sombre **Uni** avec l’accent **Violet → Bleu**. Les animations sont actives par défaut sur le site et sous Windows. Dans **Réglages → Apparence → Animations**, choisir **Système** pour suivre le mouvement réduit de l’appareil ou **Désactivées** pour les couper. Les préférences déjà enregistrées sont conservées. Pour retrouver cette présentation, choisir **Réglages → Décor → Uni** et **Accent → Violet → Bleu**.

**Navigation.** Le trait violet repère l’onglet actif. Dans les réglages et l’entraînement, une ligne colorée indique la rubrique ou la méthode sélectionnée. Les pages secondaires affichent une flèche de retour et le nom de la page précédente. Échap ou Précédent permet de revenir. On peut recharger une page ou l’enregistrer comme favori, par exemple [Widgets](https://speedvibecuber.github.io/Tracube/#timer/widgets), [Historique](https://speedvibecuber.github.io/Tracube/#history) ou [Groupes de mouvements](https://speedvibecuber.github.io/Tracube/#settings/triggers). Un lien vers un temps identifie l’enregistrement local. Il ne transfère aucune donnée vers un autre appareil. Les modifications d’un formulaire de bibliothèque doivent être enregistrées avant de quitter la page.

**Recherche.** La galerie se filtre par nom ou par description, avec ou sans accents. L’historique accepte une durée, un cas, une source ou une suite de coups. Le filtre s’applique à toute la série, même si seuls les 100 premiers résultats sont affichés. « Voir plus » prolonge la liste. Le retour depuis un détail conserve la recherche et la position dans la liste. Pour les résolutions manuelles avec un mélange simple, un patron 2D permet de vérifier chaque coup du mélange.

Voir aussi la [revue d’usage simulée](REVUE-INTERFACE.md).

- Cliquer sur un coup du mélange pour voir la position correspondante. Cliquer à nouveau ou choisir **Fin** pour revenir au mélange complet. Faire glisser le cube pour le tourner et double-cliquer pour le recentrer. Le modèle **Speed** est sélectionné par défaut. **Widgets → Modèle du cube** permet de revenir au modèle **Classique** sur tous les écrans.
- Appuyer une fois pour inspecter, puis maintenir la touche configurée ou les chiffres et relâcher au vert. Les chiffres gardent leur position pendant la résolution et au retour des commandes. Appuyer à nouveau pour arrêter. Un trait sous le temps signale un record personnel, noté **PB** dans les moyennes.
- Ouvrir **Widgets** dans la barre du haut. Le plan permet de régler la taille des chiffres, la largeur des colonnes et les dimensions des panneaux. Placer **Tendance** au-dessus ou sous le chrono pour obtenir une courbe horizontale. Chaque ligne affiche un aperçu. Les vues 3D et 2D reprennent le mélange en cours. Les chiffres et la courbe sont des exemples sans effet sur les statistiques. Cliquer sur la vignette ou sur son interrupteur pour ajouter ou masquer le widget. Les dispositions **Simple** et **Complet** sont indépendantes. La première conserve les moyennes sous le temps. La seconde ajoute les derniers temps, l’aperçu 2D sous les moyennes, les statistiques, la tendance et les objectifs. L’aperçu 3D est disponible sur demande. **Détails** affiche le découpage du dernier 3×3 connecté exploitable. **Cube connecté** affiche les mouvements du GAN et son orientation en direct.
- Le **Mélange** a sa propre fiche. Pour ajuster la taille du texte, utiliser le bouton de réglage sous le mélange. Sa poignée permet de le placer dans une colonne ou de le ramener au centre. Sur téléphone, un mélange visible affecté à une colonne masquée revient au centre. Sa position sur ordinateur reste enregistrée.
- Réduire un widget avec **−** au survol ou dans **Widgets**. Cliquer sur son nom pour le développer. Sa place et sa taille sont conservées. Décocher un widget le masque entièrement.
- Le patron **Aperçu 2D** affiche les six faces du mélange. Il évolue coup par coup avec le cube 3D. Placer un aperçu au centre échange les deux vues si l’autre y est déjà. Détacher d’abord une vue épinglée pour la déplacer.
- Dans le plan, utiliser **+** pour ajouter un widget. Sélectionner un widget puis toucher son nouvel emplacement. Les trois boutons de chaque colonne règlent son alignement. Les flèches et les menus de chaque fiche règlent l’ordre, la position et la taille de 75 à 125 %. L’épingle bloque les modifications directes. La flèche circulaire réinitialise la disposition active. Ces choix restent dans le navigateur.
- Sur ordinateur, survoler un widget et faire glisser sa poignée dans la colonne souhaitée. Le trait d’accent indique le point de dépôt, avec la colonne et le rang. Relâcher pour valider ou appuyer sur Échap pour annuler. **Au-dessus du chrono** et **Sous le chrono** accueillent chacun un widget. Déposer un autre widget échange les places si possible, sinon le widget remplacé rejoint la droite. Une épingle protège cet emplacement. Sur petit écran, retrouver les colonnes latérales dans **Panneaux** à côté de **Widgets**.
- **Personnaliser** permet de choisir les indicateurs des moyennes, l’accent des panneaux et le nombre de temps à analyser. La commande de réglage dans **Objectifs** permet de fixer le volume du jour, un nombre de temps sous le seuil choisi et l’Ao5 cible. **Temps récents** affiche les durées, **Distribution** les regroupe par tranches, **Paliers** mesure la part des temps sous cinq seuils et **Bilan de série** calcule les indicateurs de dispersion.
- Cliquer sur **Derniers temps** ou appuyer sur **H** pour consulter l’historique. Le bouton **+** permet une saisie manuelle. Les tableaux suivent la série active, manuelle ou GAN. La courbe apparaît après deux temps valides. Cliquer sur un temps pour consulter ses détails ou sur la courbe pour ouvrir **Progression**.

Le sélecteur d’épreuve au-dessus du mélange propose aussi le mélange du jour en 3×3, commun à tous les utilisateurs chaque jour UTC. **Infinite F2L** est accessible dans **Entraînement**. Le profil en haut à droite permet d’enregistrer un pseudo local et affiche les compteurs d’essais. La base IndexedDB et les sauvegardes restent indépendantes du pseudo.

### Personnalisation

La page **Réglages** permet de choisir indépendamment la police du site et celle du chrono, parmi Sora (par défaut), Inter, Space Grotesk et JetBrains Mono. L’échantillon à côté de la liste des accents ouvre le sélecteur de couleur. Tracube adapte la luminosité des couleurs personnalisées pour conserver un contraste lisible.

Dans **Décor → Personnalisé**, choisir une image fixe (JPG, PNG, WebP ou AVIF) ou une vidéo (MP4 ou WebM compatible avec le navigateur). Le fichier reste en local dans IndexedDB et ne figure pas dans l’export JSON. La corbeille dans les réglages retire le fichier. Les vidéos sont muettes. À l’import, **Intensité** revient à 100 % et la photo est affichée en entier, avec ses proportions et ses couleurs d’origine. Choisir **Cadrage → Remplir l’écran** pour recadrer les bords.

Le fichier local est conservé sans réencodage jusqu’à 1 Gio selon l’espace disponible. Le fond **Uni** est utilisé pour les anciens décors prédéfinis. L’opacité et le flou des panneaux se règlent dans **Réglages → Widgets**. Le rendu Liquid Glass et l’accent violet-bleu sont actifs par défaut pour les nouveaux profils. Les préférences enregistrées restent prioritaires.

### Inspection et sessions

Relâcher Espace pour commencer les 15 secondes d’inspection. Maintenir à nouveau, puis relâcher au vert pour lancer le chrono. Avec le GAN, la fin du mélange ouvre l’inspection et le mouvement suivant lance le chrono. Le contour passe du vert menthe à l’ambre à 8 s, puis au rouge à 12 s. Les sons se règlent dans **Réglages → Chrono**. À partir de 15 secondes, la pénalité est de deux secondes. À partir de 17 secondes, le résultat est DNF. L’inspection se désactive dans **Réglages → Chrono**. Les épreuves à l’aveugle et FMC en sont exemptées.

Cliquer sur **Principale** pour créer ou changer de session. Le chrono et la progression utilisent la même sélection. Les temps existants restent dans Principale. Dans la sauvegarde JSON, le champ facultatif `sessions` contient des objets `{id, name, created}` et chaque essai peut porter un `sessionId`. Les dates sont des millisecondes Unix. Les identifiants sont stables à l’export et à la restauration. Le [guide de synchronisation](SYNCHRONISATION.md) décrit l’import du JSON Android 1.63 et les échanges bidirectionnels avec la 1.64.

Pour tester les deux interfaces, placer les sources Android compilées dans `../Tracube-mobile`, lancer `npm run preview` après compilation Web puis exécuter `node scripts/check-android.mjs` avec Chromium Playwright installé. Les variables `URL` et `PHONE` acceptent les adresses du site et du fichier HTML de l’APK extrait. Le script utilise deux profils temporaires, des temps fictifs et une signalisation locale. L’option `--live` utilise le service public de PeerJS. Il contrôle la double confirmation, le second échange sans doublon, une correction de pénalité au millième et le retour par fichier avec reconstitution.

**Historique** permet de chercher un temps, un cas ou un mélange dans une ou plusieurs sessions. **Progression** affiche le graphique de l’épreuve active. En 3×3, **Profil global** rassemble les résolutions complètes de toutes les sessions. La régularité correspond à la proportion de temps valides à ±10 % de la médiane. Le profil compare les deux derniers groupes de douze temps valides. Les TPS et les pauses utilisent uniquement les séquences mesurables. La fluidité limite à 300 ms la contribution de chaque intervalle entre deux coups. La suggestion cible la plus longue attente médiane avant le premier coup d’une étape, à partir de trois observations.

Le mode focus masque les panneaux. Avec un GAN, l’interface se réduit automatiquement au chrono et au cube pendant le solve. Un clic ou Espace arrête une résolution inachevée avec DNF. Les actions sous le temps permettent de modifier la pénalité ou de supprimer l’essai. La préparation suivante démarre automatiquement. Ouvrir **Détails** puis déplacer le curseur pour rejouer les coups enregistrés.

### Duel en ligne

Dans le chrono libre 3×3, cliquer sur les épées. Un joueur crée le duel et communique le code à l’autre. Chacun effectue le même mélange et utilise son chrono ou son GAN. L’hôte lance la prochaine manche après les deux résultats. La connexion est temporaire, sans classement public ni contrôle anti-triche.

PeerJS Cloud fournit la signalisation WebRTC quand on crée ou rejoint un duel. Les joueurs échangent le mélange, le numéro de manche, les temps et les pénalités. Le pair peut voir l’adresse IP. Certains réseaux bloquent WebRTC. Fermer l’onglet ou quitter met fin à la partie. Le reste de l’application reste utilisable hors ligne.

### Raccourcis

Ouvrir **Réglages → Raccourcis**. Cliquer sur une action, puis appuyer sur une touche seule. Échap annule la saisie. Les doublons sont signalés et le choix reste enregistré sur cet appareil.

| Action | Touche initiale |
| --- | --- |
| Démarrer ou arrêter le chrono manuel | Espace |
| Nouveau mélange | N |
| Historique | H |
| Widgets | W |
| Plein écran | F |
| Réglages | S |
| Répéter un essai terminé avec le cube | Entrée |
| Enchaîner après un essai | Maj + touche de répétition |

Dans le simulateur, les touches de rotation U, R, F, D, L et B gardent la priorité pendant la manipulation.

## Démarrer

Avec Node.js 24 et npm, exécuter `npm ci`, puis `npm run dev`. Ouvrir l’URL affichée sous `/tracube/`.

- **Chrono** — Appuyer sur Espace pour inspecter. Maintenir ensuite Espace pendant 300 ms, relâcher pour démarrer et appuyer pour arrêter. Échap annule. La durée du maintien se règle dans les préférences et la touche dans **Raccourcis**. Le bouton + accepte une durée en secondes. Cliquer sur un temps pour appliquer +2 ou DNF ou le supprimer avec possibilité d’annuler.
- **Entraînement** — Choisir **CFOP**, **ZB**, **2×2** ou **BLD**, puis un exercice. Dans CFOP, les cas guidés fonctionnent aussi avec le simulateur et le GAN. Pendant un cas, suivre les coups sur le cube. Le bilan conserve les mesures de l’essai. Pour une résolution complète, ouvrir **Chrono**.
- **GAN i4** — Sélectionner le cube une seule fois dans Chrome. L’adresse est détectée automatiquement lorsque les annonces Bluetooth sont accessibles. En cas d’indisponibilité, la saisie de secours peut être mémorisée localement après lecture du cube. Voir [la connexion sans saisie](GAN.md#connexion-sans-saisie).
- **Calibrage facultatif** — Le repère standard permet de commencer directement. Pour déclarer la position actuelle résolue, utiliser l’icône **Déclarer le cube résolu** une fois le cube réellement résolu. Si les faces ne correspondent pas au rendu, choisir **Repère des six faces** dans le menu de connexion. En cas d’erreur, annuler le geste indiqué pour continuer. Tenir le GAN i4 face verte devant soi avec un peu de jaune visible en haut pour les algorithmes, de blanc pour le 3×3 libre. Effectuer un quart de tour puis son inverse sur chacune des six faces. La séquence ne compte ni dans le mélange ni dans les temps. Pour essayer sans cube, choisir **Simulateur** puis **Repère des six faces**. Voir le [protocole de test](GAN.md#protocole-gan-i4).
- **Mouvements rapides** — La réception ordonnée tolère les états décalés et les doublons. Le temps final utilise en priorité les horodatages du premier et du dernier coup sur le GAN. Récupérer un coup au milieu de l’algorithme ne pénalise plus la durée. Si le dernier tour est confirmé sans son heure, le signe **≈** indique une estimation du dernier intervalle à partir du rythme récent. Un tiret indique que les mesures sont insuffisantes. Ni l’un ni l’autre ne compte dans les records ou les moyennes. Voir le [test des rafales sur le i4](GAN.md#mouvements-rapides).
- **Simulateur** — Utiliser U, R, F, D, L et B, avec Maj pour un mouvement inverse. Deux quarts de tour dans le même sens valent un demi-tour. Les boutons à l’écran permettent aussi de saisir les mouvements. Une fois le cube résolu, choisir « Revoir » ou appuyer sur Entrée pour répéter.
- **Bibliothèque** — Choisir une des 21 PLL ou 57 OLL, examiner la solution pas à pas ou en lecture automatique à 0,5×, 1× ou 2× et lancer « Travailler ce cas ». L’étoile enregistre le cas dans les favoris du navigateur.
- **Progression** — Les temps manuels et les exercices GAN sont séparés. Les simulations, les tentatives interrompues, les séquences refusées, les durées non vérifiables et les essais assistés restent hors des statistiques réelles. Un DNF compte dans la fenêtre. La meilleure et la pire valeur sont retirées des moyennes d’entraînement Ao5 et Ao12.

### Épreuves et groupes de mouvements

Choisir l’épreuve dans le chrono ou dans Progression. Le choix reste le même sur les deux pages et après rechargement. Les anciens temps sans épreuve restent en 3×3. La connexion et les exercices GAN concernent le cube physique 3×3.

Les 17 épreuves suivent [l’article 9 du règlement WCA](https://www.worldcubeassociation.org/regulations/#9b) du 1er avril 2026, consulté le 30 décembre 2026. Pour le 3×3 et le 3×3 OH, le générateur local garde 20 tours sans répétition d’axe consécutive. Les autres épreuves utilisent [cubing.js 0.66.1](https://js.cubing.net/cubing/scramble/) dans un worker local. Le premier 4×4 peut demander quelques secondes. L’affichage Clock est plat. Les icônes proviennent des 17 ressources vectorielles de Cubic Timer converties en SVG, avec [crédits et source](public/events/NOTICE.txt) et [licence GPL](public/events/LICENSE.txt).

En FMC, indiquer le nombre de coups après l’arrêt. En Multi-Blind, rouvrir le sélecteur pour ajuster le nombre de cubes, parcourir les mélanges numérotés et saisir le nombre de réussites. La courbe de points indique réussites moins échecs. Les durées et moyennes restent des mesures d’entraînement. La validation réglementaire des solutions, les classements, pénalités spécifiques et limites de compétition ne sont pas implémentés.

**Réglages → Groupes de mouvements** permet de nommer une séquence de 2 à 64 coups, de l’activer et de la déplacer avec les flèches. Chaque règle réserve toutes ses occurrences libres de gauche à droite avant de passer à la règle suivante. Tester la priorité dans le champ du bas. Les parenthèses et le nom au survol ne modifient ni les coups copiés ni les états du cube. La sauvegarde JSON inclut ces règles. L’import reprend leur ordre puis ajoute les règles locales restantes.

### Entraînement sans connexion

Les [familles d’exercices publiques de xcross.gg](https://xcross.gg/practice) ont servi de référence. Les positions et les contrôles sont générés par Tracube.

- **Prédiction** présente une position et une séquence. Anticiper la PLL après l’OLL, l’OLL après l’insertion, la permutation des coins (CP) ou le nombre d’arêtes orientées (EO). Répondre à la souris ou avec les touches 1 à 4. Le curseur permet de rejouer la séquence après la réponse.
- **Rappel** propose reconnaissance PLL et OLL, F2L, OLL et PLL y compris en deux temps, 2×2 EG, COLL, Winter Variation, ZBLS et ZBLL. Entrer une solution en tours de face U R F D L B. Plusieurs solutions sont possibles. Les familles avancées utilisent des compositions de cas vérifiées sur le simulateur. Les solutions proposées peuvent comporter plusieurs étapes et ne constituent pas une bibliothèque exhaustive d’algorithmes optimisés.
- **Transitions** vérifie la position intermédiaire puis l’objectif final. **Planification** propose croix, X-Cross, XX-Cross et inspection avec masquage de la position au bout de 15 secondes. La croix cible est blanche. **À l’aveugle** fait travailler la première cible Speffz du tampon UF ou UBL.
- Choisir une série libre, cinq essais ou un défi de 1, 3 ou 5 minutes. Échap revient au choix. **Bilan** regroupe les résultats des 3 000 dernières réponses dans ce navigateur, séparés des temps du chrono et de la sauvegarde des résolutions. Les durées de rappel comprennent la saisie.
- **Avec un cube** conserve le sélecteur de cas, le simulateur et le GAN. Depuis une session GAN, **Exercices** suspend le suivi tout en conservant la connexion. Les exercices sur écran sont locaux, sans compte ni classement multijoueur.

### Temps du cube

Pendant l’exécution, le chrono est indicatif. Une fois la cible atteinte, **Temps du cube** indique que la mesure provient de l’horloge du GAN. **Temps à réception** indique que Tracube a utilisé les deux horodatages de réception directe du pilote ou, à défaut, ceux du navigateur. Les deux bornes utilisent toujours la même horloge.

**Détails** permet de comparer les durées et de consulter le nombre de coups récupérés. Sur la même connexion, un horodatage tardif du même geste peut corriger l’essai sans le dupliquer, même après avoir changé de cas ou commencé le mélange suivant. Les anciens essais GAN sont recalculés à la lecture quand leurs données le permettent. Les enregistrements d’origine et leur export sont conservés. Voir les [règles de chronométrage](GAN.md#horloges-et-coupures).

### Mélange intelligent

Sur le chrono, ouvrir **Widgets → Cube connecté** puis **Connecter un cube**, ou utiliser **3×3 → Mélange intelligent**. Choisir le GAN ou le simulateur. La cible reste celle du mélange affiché. Le guide fonctionne aussi pour les exercices. Un GAN déjà mélangé peut démarrer dans le repère standard, blanc en haut et vert devant. Pour calibrer les faces, partir du cube résolu.

Au centre, le cube en direct remplace temporairement l’aperçu 3D du mélange. La vue 2D reste sur la cible. Le rendu Canvas utilise la cadence de l’écran et vise 60 images par seconde. Chaque mouvement est traité à réception, indépendamment du dessin. Une fois la cible atteinte, le premier mouvement lance le chrono et le dernier termine la résolution. **Clavier** rend la main au chrono manuel en gardant la liaison Bluetooth. Le widget peut être réactivé sans nouvel appairage.

Le guide affiche le mélange complet, colore les mouvements exécutés avec la couleur d’accent et souligne le prochain tour. Une erreur de face ou de sens entraîne une correction immédiate. Le guide reste visible pendant le calcul depuis la position réelle. Avec le GAN ou en 3×3 libre, il attend 700 ms sans mouvement. Dans les autres simulations, le calcul démarre après deux erreurs et 1,5 seconde de pause. Retrouver une position du trajet reprend directement la séquence. Le premier calcul peut prendre quelques secondes. Chaque trajet est vérifié sur les 54 facettes. Le calcul est local, fonctionne hors ligne après installation du cache et ne garantit pas la distance minimale.

### Infinite F2L

[Ouvrir Infinite F2L](https://speedvibecuber.github.io/Tracube/?atelier=f2l#training) ou choisir **Entraînement → Infinite F2L**, puis **Simulateur** ou **Connecter un GAN**. Une connexion existante permet de choisir **Infinite F2L** dans le sélecteur d’exercice.

Le cube physique sert de manette. Regarder les couleurs du cube virtuel, jaune en haut, vert devant. À chaque insertion avec la croix blanche alignée, la paire se renouvelle sans mélange à exécuter. L’application continue à suivre séparément les 54 facettes physiques pour les contrôles GAN et le retour aux exercices classiques. En mode normal, le remplacement ne déplace aucune autre paire, y compris les pièces déjà repérées en haut.

- Choisir les quatre emplacements, les trois emplacements sans BL ou **2-gen** pour FR et BR avec R et U. Le générateur 2-gen utilise des séquences R/U qui peuvent réordonner la face U. Un geste sur une autre face marque l’essai comme assisté. Rétablir tout emplacement protégé pour valider.
- La régénération différée maintient la dernière paire insérée jusqu’à la suivante. Plusieurs paires terminées ensemble comptent chacune, dans un seul essai.
- Les défis de 1, 3 ou 5 minutes démarrent au premier geste. Le chrono par insertion va du premier au dernier geste du passage. Une pause en cours de passage le rend assisté et écarte sa durée. Les coups du simulateur acceptent les touches U R F D L B et Maj pour inverser.
- **Indice** montre une solution et marque le passage comme assisté. **Historique** regroupe les passages par cas et emplacement. Les positions sans identifiant du catalogue affichent l’emplacement seul. Trier par fréquence, temps ou coups en quarts de tour (QTM). Cliquer sur un groupe filtre les replays. **Reprendre cette position** démarre une série depuis l’état du passage.
- **Nouvelle série** remet le compteur à zéro et conserve l’historique. Les insertions virtuelles sont séparées des records et des révisions GAN. La sauvegarde JSON inclut la position virtuelle, les coups et les options de chaque passage.

### Repérage

Dans **Entraînement → Repérage**, retrouver la couleur manquante d’un coin par clic ou avec les flèches gauche et droite. Les modes **Arête** et **Coin** demandent de suivre une pastille après 1 à 7 coups. Cliquer sur sa destination dans le patron du cube. Le curseur permet de revoir chaque déplacement. Le score et le temps moyen vivent pendant l’exercice.

Les références fonctionnelles sont les entraîneurs [Infinite F2L](https://solved.no/trainers/3x3/infinite-f2l), [Guess the Color](https://solved.no/trainers/3x3/guess-the-color) et [Track the Piece](https://solved.no/trainers/3x3/track-the-piece) de Solved. Les modèles et le rendu utilisent les modules locaux de Tracube. La compatibilité matérielle avec le GAN i4 des nouveaux modes reste à vérifier.

### Croix, X-Cross et F2L

Dans la [bibliothèque](https://speedvibecuber.github.io/Tracube/#library), choisir une famille, puis un diagramme. **Travailler ce cas** ouvre directement le chrono avec le mélange de préparation. Tenir le cube jaune en haut, vert devant. Garder cette orientation pour la solution. Utiliser le clavier, un écran tactile, le GAN ou le simulateur. Le compteur ouvre l’historique du cas et de sa variante. Les essais simulés restent hors statistiques. La croix de fermeture ramène au chrono libre et à son épreuve.

- **Cross** propose 12 exercices par couleur, soit 72 positions. Aligner les quatre arêtes avec les centres.
- **X-Cross** ajoute une paire précise à la croix. Il y a trois exercices pour chacun des quatre emplacements et des six couleurs, soit 72 positions.
- **F2L** propose 41 configurations pour chacun des quatre emplacements FR, BR, BL et FL, soit 164 positions. Les lettres indiquent les centres latéraux, par exemple F et R pour l’avant droit. Seuls les centres, le coin et l’arête de la paire restent en couleur. La croix blanche est en bas, le jaune en haut et le vert devant. Insérer la paire en conservant la croix et les trois autres paires.

Pour la croix et la X-Cross, le filtre 3, 5 ou 7 coups correspond à la longueur de la solution proposée. Un demi-tour compte pour un coup. Aucune optimalité n’est garantie. Le mode objectif accepte tout trajet qui atteint le but. Le mode strict exige la séquence affichée, avec les équivalences des demi-tours.

Le catalogue Android fournit les probabilités et 207 variantes pour les 57 OLL et 21 PLL. Les vignettes indiquent les probabilités. Les boutons numérotés sélectionnent les variantes. Le repère **Conseillé** reprend la recommandation mobile ou, en son absence, la séquence la plus courte en notation à centres fixes. **Entraînement → En deux temps** permet aussi de travailler les arêtes et les coins séparément.

Les préparations viennent de `src/cfop.ts`. La numérotation F2L diffère entre le Web et Android. La correspondance utilise les positions des pièces. Après compilation du projet mobile, `node scripts/mobile-catalog.mjs ../Tracube-mobile --check` vérifie les 164 positions, les variantes du dernier étage et leurs recommandations. Retirer `--check` pour régénérer les données du catalogue mobile. Avec Node 24, `node scripts/pairs.mjs` régénère les insertions en explorant les positions du coin et de l’arête, à un ajustement U près. Les tests simulent les 308 préparations et leurs solutions dans les deux sens de décomposition des demi-tours.

### Découpage CFOP et révision

Dans **Détails**, une résolution 3×3 complète avec ses mouvements donne accès à un découpage estimé. La première croix alignée détermine la couleur proposée. En cas de doute, choisir la couleur dans le replay pour recalculer la vue. La correction est temporaire. Une croix qui apparaît brièvement pendant une autre étape peut fausser ce choix.

Les étapes F2L correspondent à la dernière insertion des paires encore en place aux points où la croix est alignée, jusqu’à ce que les deux premiers étages soient complets. Les mouvements de l’OLL qui rouvrent ensuite une paire restent dans l’OLL. Une paire déjà présente à la fin de la croix est comptée dans la X-Cross. Les insertions simultanées sont regroupées. Le replay identifie les motifs OLL et PLL du catalogue, les sauts et l’ajustement final. Une méthode différente de CFOP peut conduire à des frontières imprécises.

La croix détectée est placée en bas du cube. La colonne Lecture estime le temps de transition par l’intervalle précédant le premier mouvement de chaque étape. Elle ne mesure pas directement la reconnaissance visuelle. Utiliser les commandes près du résultat pour ajouter ou retirer une pénalité ou supprimer le temps.

Glisser le curseur pour parcourir les mouvements ou utiliser les flèches du clavier. La liste suit la lecture en gardant le cube visible. Cliquer sur une étape pour revoir son début, sa durée, sa part du temps, les coups et les tours par seconde. Le seuil des pauses compte les intervalles entre coups à partir de 500 ms par défaut. Les temps interpolés portent le signe ≈. Le comptage des pauses exige des intervalles mesurés. Un temps global estimé masque les durées des étapes.

**Travailler** prépare la position de départ du passage et demande de retrouver sa position finale. L’essai conserve la séquence dans sa sauvegarde. Le raccourci de fin de résolution propose le passage répétable le plus long de cette résolution, hors DNF et temps estimés ou interpolés. Il faut au moins deux gestes et une cible distincte, atteinte pour la première fois au dernier geste.

Dans la bibliothèque, **À revoir** rassemble les cas arrivés à échéance, séparément par variante. Seuls les essais GAN non assistés avec une durée fiable sont pris en compte. Les réussites successives repoussent la prochaine révision de 1, 3, 7, 14 puis 30 jours. Un DNF ou une erreur de séquence stricte remet le cas à réviser immédiatement.

### Progression et CSV

La page [Progression](https://speedvibecuber.github.io/Tracube/#progress) sépare les séries manuelles et les séries GAN par cas et variante. Le graphique montre uniquement l’épreuve de la session. Choisir la série manuelle ou une série GAN en 3×3. Afficher le temps, Mo3, Ao5, Ao12 ou Ao100 sur 20, 50, 100 essais ou sur la série entière. Survoler un point ou naviguer avec les flèches, puis ouvrir le détail par clic ou Entrée. La dispersion est l’écart entre le troisième et le premier quartile, à partir de quatre temps. La médiane et la dispersion excluent les DNF.

La Mo3 conserve les trois essais. Les moyennes d’entraînement Ao5, Ao12, Ao50, Ao100 et Ao1000 écartent 5 % des résultats à chaque extrémité, arrondis au nombre entier supérieur. Tout DNF restant rend la moyenne DNF. Les moyennes longues apparaissent dès que la série le permet.

**CSV** en haut de Progression exporte la série affichée de l’épreuve. **Réglages → Tous les essais · CSV** exporte tous les essais avec source, statut, horloge, temps en millisecondes, pénalité, admissibilité aux records, assistance, mélange et coups. Les simulations y figurent aussi. Pour réimporter les données, utiliser la [sauvegarde JSON](#transférer-ses-temps).

### Suivre son apprentissage

Dans la [bibliothèque](https://speedvibecuber.github.io/Tracube/#library), faire **Maj + clic** sur un cas, puis cliquer sur les autres vignettes à modifier. Sur téléphone ou au clavier, utiliser **Sélectionner**. Le compteur permet de tout sélectionner ou désélectionner dans la liste affichée. Choisir **En cours**, **Non appris** ou **Appris**. **Échap** quitte la sélection sans changement.

Les cas gardent leur place. Les fonds orange indiquent les cas en cours, les gris les cas non appris et les verts les cas appris. Des symboles distinguent aussi les statuts. Les filtres indiquent les effectifs. Les groupes personnels et les révisions conservent leur ordre. Le bouton de vue alterne entre les schémas de dessus et les cubes 3D. Le modèle Speed ou Classique choisi pour le chrono s’applique aussi aux vignettes.

En prédiction, les séquences apprises et les variantes personnelles compatibles sont prioritaires. Le nom de la séquence est affiché avant la réponse.

Dans [Entraînement](https://speedvibecuber.github.io/Tracube/#training), cliquer sur une vignette **En cours d’apprentissage** pour préparer le cas, puis sur **Voir la fiche** pour consulter sa solution. Le statut se modifie aussi depuis la fiche et le sélecteur d’exercice. Il est commun aux variantes du cas. Les chronos, les révisions automatiques et les variantes restent indépendants du classement manuel.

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

Depuis le cube résolu, jaune en haut, vert devant.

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

La base locale est `/tracube/`. En CI, `PAGES_BASE` reprend la casse du dépôt, actuellement `/Tracube/`. Pour reproduire la CI en shell POSIX, lancer `export PAGES_BASE=/Tracube/` avant la compilation et les tests. Le manifeste, les fichiers de police et le service worker sont locaux. Le build inclut les notices des dépendances dans `third-party.txt`. Le service worker précharge la distribution et laisse une nouvelle version en attente tant que l’ancienne possède des onglets ouverts. Une première visite en ligne est nécessaire.

## Transférer ses temps

IndexedDB est isolé par origine. Dans **Réglages → Sauvegarder**, enregistrer le fichier JSON depuis localhost. Ouvrir le site Pages, puis **Réglages → Importer** et sélectionner le fichier. Le transfert inverse suit les mêmes étapes. La sauvegarde contient toutes les tentatives, y compris les séquences, pénalités et simulations, ainsi que les variantes, les cas personnels, les notes de doigté, les groupes et les statuts d’apprentissage. En cas de conflit sur un statut, la modification la plus récente l’emporte. Les anciens fichiers restent lisibles. Un conflit de nom ou de contenu pour un cas, un groupe ou une variante annule tout l’import, de même qu’un groupe qui référence un cas introuvable. Les préférences d’affichage restent propres au navigateur. Les identifiants déjà présents sont ignorés et un fichier invalide est refusé. Ne jamais déposer les sauvegardes dans le dépôt.

## Organisation

Le moteur de cube, la machine d’état de l’exercice, le chrono, les adaptateurs, les calculs et Dexie sont dans des modules distincts de `src/`. Le rendu SVG projette les facettes dans l’espace et accepte une rotation à la souris. Les calculs de cette phase utilisent des permutations précalculées. Un Web Worker calcule les trajets en deux phases et réutilise ses tables entre les exercices.
