# Tracube · Retrouver ses temps sur le Web et Android

## Avec le même compte à partir de la version 1.65

Choisir **Compte Tracube** dans les données Android ou ouvrir le [profil Web](https://speedvibecuber.github.io/Tracube/#timer/profile). Créer un compte, conserver le code de secours et se connecter des deux côtés. Pour reprendre les temps locaux, choisir **Importer les temps invités de cet appareil** sur l’appareil d’origine. La synchronisation se fait au repos et peut être lancée manuellement. Les suppressions et pénalités se propagent sur les appareils connectés au même compte. Voir le [guide des comptes](COMPTES.md).

## Depuis Android 1.63

1. Sur le téléphone, ouvrir **Réglages → Données → Exporter en JSON**. Garder une copie de ce fichier privé.
2. Transférer le JSON sur l’ordinateur. Dans [Tracube Web](https://speedvibecuber.github.io/Tracube/), ouvrir **Réglages → Données → Importer** et sélectionner ce fichier. Le ZIP du code source ne contient aucun temps personnel.
3. Ouvrir **Historique** dans la barre du chrono ou dans **Progression**. Sélectionner **Toutes les sessions** et **Toutes les épreuves**. Ouvrir une ligne pour accéder à sa reconstitution si les coups sont disponibles.

L’import fusionne les temps avec ceux du navigateur. On peut réimporter le même fichier. Les réglages de l’ordinateur restent intacts. Conserver les sauvegardes complètes de chaque application, en particulier avant une mise à jour ou un changement d’appareil.

## Échange sans compte à partir de la version 1.64

**Tracube Test** s’installe à côté de la 1.63 et démarre avec un historique vide. Laisser la 1.63 installée. Après l’import Web, utiliser l’une des méthodes ci-dessous pour transférer les temps dans Tracube Test.

### Échange direct dans les deux sens

1. Sur le Web, choisir **Réglages → Données → Synchroniser avec Android**.
2. Dans Tracube 1.64, choisir **Réglages → Données → Synchroniser avec le Web**. Saisir les quatre groupes du code Web, puis toucher **Rejoindre**.
3. Vérifier que les six chiffres affichés sur les deux appareils sont identiques. S’ils diffèrent, annuler. Sinon, appuyer sur **Confirmer** des deux côtés.
4. Garder les applications ouvertes jusqu’à l’affichage du résultat sur chacune. Le nombre indiqué correspond aux ajouts et corrections sur l’appareil concerné. Relancer cet échange pour les prochaines séances.

Le code est temporaire. Après trois minutes ou une coupure, générer un nouveau code. La connexion utilise Internet, la signalisation de PeerJS Cloud et le service STUN de Google. Ces services peuvent voir des métadonnées de connexion comme l’adresse IP. Les temps passent directement entre les deux appareils sur un canal chiffré WebRTC après confirmation. Il n’y a ni compte, ni copie distante de secours, ni synchronisation en arrière-plan.

### Si la connexion directe échoue

- **Android vers Web**. Exporter le JSON Android et l’importer dans le navigateur, comme pour la 1.63.
- **Web vers Android 1.64**. Choisir **Réglages → Données → Exporter pour Android**. Sur le téléphone, sélectionner **Réglages → Données → Importer un fichier JSON**, ouvrir `Tracube-vers-Android.json` et choisir **Fusionner**. Si Android propose **Remplacer**, annuler et vérifier le fichier et la version de l’application. Une sauvegarde Android complète peut remplacer les données d’une autre installation Android.

## Quelles données sont conservées ?

- Les sessions contenant des temps sont rapprochées par nom. L’échange couvre le 3×3, le 2×2, le 3×3 à une main, le Pyraminx, le 2×2 à l’aveugle, le Square-1 et le FTO. Les exercices communs OLL, PLL et F2L sont pris en charge.
- Les temps bruts, dates, pénalités, mélanges, mouvements et horodatages disponibles sont conservés. Une saisie sans mouvements reste un temps seul. Un CSV ne contient pas la trace complète nécessaire à la reconstitution.
- Pour un même temps, la correction de pénalité datée la plus récente l’emporte. Garder les horloges des deux appareils à l’heure. Les anciennes sauvegardes 1.63 sans date de correction ne remplacent pas une pénalité déjà importée. Modifier le temps brut sur le téléphone peut créer un autre essai.
- Pour le transfert direct ou par fichier, les suppressions restent locales. Un temps présent sur l’autre appareil peut donc revenir. Pour le retirer partout, le supprimer des deux côtés avant le prochain échange.
- L’export Web vers Android exclut les simulations, les tentatives hors records et les épreuves ou exercices non pris en charge sur Android. Les fonds, raccourcis, réglages et états d’apprentissage restent propres à chaque appareil.

## Préparer une mise à jour Android de production

Le paquet de test utilise `app.vektor.timer.preview` et une signature de test. L’APK non signé utilise le paquet d’origine `app.vektor.timer`. Pour mettre à jour la 1.63 en place, le propriétaire doit signer ce dernier localement avec la clé d’origine. Conserver la clé hors du dépôt. Ne pas désinstaller l’application pour contourner une incompatibilité de signature.

```sh
apksigner sign --ks /chemin/vers/cle.jks --out Tracube-1.65.apk Tracube-1.65-non-signe.apk
apksigner verify --verbose Tracube-1.65.apk
```
