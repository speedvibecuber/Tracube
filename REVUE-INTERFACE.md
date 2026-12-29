# Tracube · Revue des trois propositions

## Le regard de Noé

Noé est un personnage fictif créé pour cette revue. Il chronomètre ses 3×3 au clavier, s’entraîne au GAN et part du principe que toutes les nouvelles applications sont générées par IA. Son jugement sert à formuler des critiques de design. Il ne prouve rien sur l’origine d’une interface.

> Je regarde d’abord où se pose mon regard après un solve. Si je retrouve la même moyenne à deux endroits et des tableaux vides sur les côtés, je me demande si quelqu’un a vraiment chronométré une session avec ce site. Le cube est joli, mais si je perds le fil à R2, peut-il me montrer où j’en suis ?

| Indice remarqué pendant la revue simulée | Gêne en pratique | Modification appliquée |
| --- | --- | --- |
| Les mêmes moyennes sous le temps et dans le tableau | Il faut relire les intitulés | Une seule présentation à la fois. Sous le temps sur mobile et dans Braise, à droite dans Quartz et Lagune sur grand écran quand une série existe. |
| Des rangées de tirets qui occupent tout un côté | La première session paraît déjà chargée | Les colonnes latérales apparaissent avec les données. Les moyennes longues attendent le bon nombre d’essais. |
| Un cube coloré qui semble posé pour décorer | Après une interruption, il faut refaire le mélange | Chaque coup du mélange affiche la position correspondante. Le même bouton ou **Fin** revient à l’état final. Le cube reste orientable. |
| Une lueur pile sous les petits chiffres et un panneau arrondi autour du tableau | Le contraste varie et le cadre attire l’œil | Les zones de lecture sont assombries, le panneau est retiré. La souris ne déplace la lumière que de 3 px à l’horizontale et 1,5 px à la verticale depuis le centre. |
| Les zéros de Braise se touchent presque | Les centièmes deviennent difficiles à distinguer | L’espacement des chiffres est corrigé et leur chasse reste fixe. |
| Des boutons identiques sans hiérarchie | On hésite entre histoire, entraînement et réglages | Les actions du mélange restent ensemble. Les outils de session sont au bas du chrono, avec des libellés courts et des icônes de même épaisseur. |

## Quelle direction retenir ?

- [01 · Quartz](https://speedvibecuber.github.io/Tracube/?style=quartz) privilégie le cube au-dessus du temps, les six derniers résultats à gauche et les records à droite. Couleurs graphite et citron.
- [02 · Lagune](https://speedvibecuber.github.io/Tracube/?style=lagune) place le cube, le temps et les statistiques sur le même axe. L’arc bleu-vert les relie. C’est la proposition la plus proche du mélange Acubemy, Monkeytype et Tagda demandé.
- [03 · Braise](https://speedvibecuber.github.io/Tracube/?style=braise) donne la priorité aux chiffres ivoire avec les derniers temps à gauche et le cube à droite. Le fond cuivre est concentré sur les bords.

Ces liens changent seulement l’aperçu. Brume reste le thème initial. Sur mobile, la place disponible détermine quelles informations restent visibles. Le panneau Historique garde les essais accessibles.

## Vérifications reproductibles

Dans les tests Playwright, les trois variantes affichent le même mélange du jour. Le septième coup modifie le cube et le retour en fin de séquence restaure l’état initial. La largeur est contrôlée à 390 px. Les essais de démonstration utilisés dans les captures restent dans un profil de test. L’avis de Noé n’est pas un test auprès d’un utilisateur réel.
