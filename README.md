# Cache-cache sonore

On cache des téléphones dans la maison, chacun pousse un cri d'animal toutes les dix secondes, et les autres les retrouvent à l'oreille avant la fin du temps. Le principe vient de « Hide 'n' Hunt » dans *Wii Party* ; les dessins, les sons et le code sont originaux.

## Jouer

1. Un joueur touche **Créer un salon** sur son téléphone. Il joue comme les autres et règle la partie.
2. Les autres scannent le QR code ou tapent le code à 4 lettres (8 téléphones au plus). Chacun choisit son animal parmi 24 ; deux joueurs n'ont jamais le même.
3. L'hôte règle le nombre de cacheurs et de chercheurs. Toucher « Cache » ou « Cherche » à côté d'un prénom change son camp.
4. Les cacheurs cachent leur téléphone, les chercheurs sortent avec le leur : il affiche le chrono, les animaux restants et qui a trouvé quoi.
5. Un téléphone trouvé : on le touche, on garde le doigt sur « Trouvé ! », on choisit qui l'a trouvé.

**Avec une télé ou un ordinateur**, « En faire un écran commun » affiche la partie pour tout le monde sans jouer. On peut alors cacher tous les téléphones, comme sur Wii.

## Duel

Dans les réglages, **Mode de jeu → Duel** : 1 contre 1, 2 contre 2, jusqu'à 4 contre 4. Les équipes se forment toutes seules ; toucher l'équipe d'un joueur le fait changer de camp, « Équipes au hasard » les mélange.

À chaque tour, les deux équipes cachent leurs téléphones l'une après l'autre. Celle dont les téléphones tiennent le plus longtemps gagne le tour (en moyenne par téléphone, ce qui reste juste à 2 contre 3). Un téléphone introuvable compte pour tout le temps de recherche. Il faut 1, 2, 3 ou 5 tours pour gagner le duel.

## Points du mode classique

- Un téléphone vaut **10 points par place** : 10 s'il est trouvé en premier, 20 en deuxième, 30 en troisième… Introuvable, il passe devant tous les autres.
- **Le chercheur** qui le trouve gagne cette valeur.
- **Le cacheur** la gagne aussi, plus 0 à 10 points selon le temps tenu. S'il y a plusieurs cacheurs, chacun garde les points de son propre téléphone et ils se partagent ceux des chercheurs.

## Avant de cacher un téléphone

- Volume à fond, Bluetooth coupé, et surtout **ne pas verrouiller l'écran** : une page web ne peut pas sonner de façon fiable téléphone verrouillé.
- Un appel ou une autre application peut couper le son. Le tableau des chercheurs le signale.
- Le téléphone de l'hôte fait tourner le salon, même caché. S'il perd le réseau, la partie continue et le tableau se met à jour à son retour. Si sa page se ferme, la rouvrir et toucher « Reprendre le salon ».

## Compteur de parties

Chaque manche ajoute 1 à des totaux hébergés par [Abacus](https://github.com/JasonLovesDoggo/abacus), un service gratuit. Ni prénom ni code de salon ne part ; le service voit l'adresse IP, comme tout site. Les totaux (parties, manches, hôtes qui reviennent) se lisent sur `stats.html`. Ils sont publics et n'importe qui peut les gonfler : c'est un indice, pas une mesure exacte. Pour changer de service : `js/compteur.js`.

## Mettre en ligne

Le site est fait de fichiers statiques, sans compilation. Sur GitHub : **Settings → Pages → Deploy from a branch → `main` / `(root)`**. Avec un compte gratuit, le dépôt doit être public.

## Fonctionnement

GitHub Pages ne fait pas tourner de serveur. Les appareils se parlent donc par trois relais MQTT publics utilisés en même temps (EMQX, HiveMQ, Mosquitto) ; un seul suffit. Ces relais sont gratuits, sans garantie, et lisibles par tous : seuls les prénoms et l'état de la partie y passent. La liste est en haut de `js/net.js`.

| Fichier | Rôle |
| --- | --- |
| `js/jeu.js` | règles du jeu |
| `js/hote.js` | gestion du salon sur l'appareil qui l'a créé |
| `js/tel.js` | téléphone d'un joueur, hôte compris |
| `js/ecran.js` | écran commun facultatif |
| `js/vues.js` | tableaux partagés entre les deux |
| `js/sons.js` | cris et jingles synthétisés |
| `js/net.js` | salons et relais |
| `js/fraicheur.js` | recharge la page quand le jeu a été mis à jour |
| `js/tuto.js` | tutoriel facultatif |
| `js/compteur.js`, `js/stats.js` | compteur et page des totaux |

Tests : `node --test test/*.mjs`

Avant chaque envoi : `node outils/version.mjs`, pour que les téléphones prennent la nouvelle version tout de suite (un test échoue si on l'oublie).

Bibliothèques incluses : MQTT.js (MIT), qrcode-generator (MIT), police M PLUS Rounded 1c (OFL).
