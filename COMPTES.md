# Comptes et cartes de profil

## Retrouver ses temps sur plusieurs appareils

1. Sur le Web ou sous Windows, ouvrir [Profil](https://speedvibecuber.github.io/Tracube/#timer/profile). Sur Android 1.65, ouvrir **Réglages → Données → Compte Tracube**.
2. Choisir **Créer un compte**. L’identifiant accepte 3 à 24 lettres sans accent, chiffres, tirets et traits de soulignement. Il commence par une lettre ou un chiffre. Utiliser un mot de passe unique de 10 caractères ou plus, dans la limite de 72 octets.
3. Enregistrer le **code de secours** dans son gestionnaire de mots de passe. Il est affiché une seule fois. La récupération exige ce code et l’identifiant. Elle remplace le mot de passe et génère un nouveau code. Aucun courriel n’est envoyé.
4. Se connecter avec le même compte sur chaque appareil. Pour reprendre l’historique invité déjà présent, choisir **Importer les temps invités de cet appareil**. Les archives invitées restent disponibles après déconnexion. Pour Android 1.63, utiliser [l’import JSON](SYNCHRONISATION.md).
5. La synchronisation démarre au repos, après un changement, au retour au premier plan et périodiquement. Le bouton **Synchroniser** permet de vérifier immédiatement le résultat. Attendre la confirmation avant de quitter un appareil ou de changer de compte.

Une saisie manuelle apporte un temps. Une résolution avec mouvements conserve sa reconstitution. Les sessions sont rapprochées par nom. Seuls les épreuves et cas compatibles transitent vers Android. Les simulations restent locales. Les clients Web et Windows conservent aussi leurs données spécifiques de résolution. Les préférences du chrono, les fonds personnels et les bibliothèques restent locaux.

Les modifications de pénalité et les suppressions se propagent. En cas de conflit, la modification la plus récente l’emporte. Garder les horloges à l’heure. Les suppressions conservent un identifiant et une date pour éviter qu’un ancien appareil renvoie la résolution. Un export JSON régulier permet de revenir à une sauvegarde indépendante.

## Connexion sous Windows à partir de la version 1.66

Fermer Tracube, remplacer l’exécutable et le rouvrir. Conserver le dossier de profil pour retrouver les données locales. La version installée relaie les appels de compte et de synchronisation par le serveur intégré sur `127.0.0.1:31653`. Cette adresse reste locale. Le programme transmet les requêtes en HTTPS au service configuré à la compilation. Il limite les routes et les méthodes autorisées, vérifie l’origine et ignore les cookies et les redirections. Le site et l’application Android continuent de joindre le service directement.

Une panne de réseau et un mot de passe incorrect donnent des messages différents. Si le serveur reste injoignable, vérifier que le réseau autorise la sortie HTTPS de Tracube vers le service de comptes. Éviter de supprimer le profil ou de vider les données du navigateur, ce qui ferait perdre les temps locaux non synchronisés.

## Choisir les statistiques

Ouvrir **Profil → Personnaliser** ou **Réglages → Données → Ma carte** sur Android. Choisir de un à quatre indicateurs. Toucher un indicateur sélectionné le retire. Quand les quatre places sont occupées, un nouvel indicateur remplace le dernier. **Ao libre** accepte 5 à 1 000 temps.

La carte regroupe les résolutions complètes de 3×3 de toutes les sessions. La moyenne et le record tiennent compte des +2 et excluent les DNF. Pour une Ao, Tracube enlève les 5 % les plus rapides et les plus lents, arrondis au supérieur de chaque côté. Les DNF comptent parmi les plus lents. Le TPS est la moyenne des vitesses des résolutions mesurées avec des mouvements exploitables. Un tiret indique un échantillon insuffisant.

Le pseudo et les indicateurs suivent le compte. La carte reste privée. **Exporter en PNG** sur le Web ou Windows produit une image du pseudo et des statistiques sélectionnées. Aucune publication automatique.

## Confidentialité et exploitation

Les temps invités sont enregistrés sur l’appareil. Après connexion, l’historique associé au compte, les mouvements, les noms de session et la personnalisation de la carte sont synchronisés avec Supabase en région Paris. Le contrôle par ligne sépare les propriétaires. La création et la récupération utilisent une fonction serveur avec limitation des tentatives. Une empreinte temporaire de l’adresse IP sert à ce contrôle. La clé publique du client ne donne aucun privilège administrateur.

**Gérer le compte → Supprimer mon compte** redemande le mot de passe, supprime le compte distant et ses enregistrements synchronisés. Une déconnexion conserve le cache local séparé pour le mode hors connexion. Sur un appareil partagé, après sauvegarde, effacer les données du site ou de l’application pour retirer toutes les copies locales, y compris les données invitées.

Le projet initial est sur le plan gratuit. Les quotas, le stockage et la mise en veille des projets inactifs dépendent de ce plan. Surveiller la consommation avant une diffusion large. Prévoir des sauvegardes testées, une supervision et une politique de confidentialité adaptée au déploiement.

## Héberger ensuite sur un PC

Le service repose sur Auth, Postgres, PostgREST et Edge Functions de Supabase. Un serveur de fichiers seul ne fournit pas ces services.

1. Installer la [distribution Docker officielle de Supabase](https://supabase.com/docs/guides/self-hosting/docker) sur l’hôte. Choisir des secrets propres à cette installation. Configurer un nom de domaine et un accès HTTPS valide aux API. Garder Studio, Postgres et les clés d’administration hors de l’accès public.
2. Appliquer [supabase/schema.sql](supabase/schema.sql). Déployer [tracube-account](supabase/functions/tracube-account/index.ts) et fournir au serveur `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY`. Cette fonction accepte les demandes d’inscription sans JWT et contrôle elle-même les justificatifs. Conserver les protections des autres fonctions. Désactiver les inscriptions Auth directes dans la configuration de l’hôte lorsque les comptes sont créés par la fonction.
3. Remplacer l’URL et la **clé publique** dans `src/host.json` des deux clients. Pour Android, remplacer aussi le domaine autorisé dans `assets/index.html` et `android/MainActivity.java`. Recompiler le site, le programme Windows et l’APK. Ne jamais embarquer de clé de service.
4. Avant la bascule, vérifier sur deux comptes de test l’isolation, la récupération du compte, les échanges hors ligne et le retour des pénalités. Pour une migration individuelle, sauvegarder les JSON depuis le compte actuel et réimporter dans le nouveau compte. Pour une migration générale, tester une restauration des utilisateurs Auth, des identifiants, métadonnées et tables de l’application sur une instance isolée avant de changer de domaine. Le JSON des temps ne contient aucun mot de passe.
