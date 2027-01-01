# Cache-cache sonore

On cache des téléphones dans la maison, chacun pousse un cri d'animal toutes les dix secondes, et les autres les retrouvent à l'oreille avant la fin du temps. Le principe vient de « Hide 'n' Hunt » dans *Wii Party* ; les dessins, les sons et le code sont originaux.

## Jouer

1. Sur un ordinateur, une tablette ou un téléphone qui restera visible : **Créer un salon**.
2. Chaque téléphone scanne le QR code ou tape le code à 4 lettres (8 téléphones au plus), puis choisit son animal parmi 24. Deux joueurs n'ont jamais le même.
3. Régler le nombre de cacheurs et de chercheurs. Toucher « Cache » ou « Cherche » à côté d'un prénom change son camp.
4. Choisir les téléphones à cacher : **tous**, comme sur Wii, ou **ceux des cacheurs** seulement.
5. Lancer la manche. Les chercheurs sortent, les cacheurs cachent, puis la chasse commence.
6. Un téléphone trouvé : on le touche, on garde le doigt sur « Trouvé ! », on choisit qui l'a trouvé.

## Points

- Un téléphone vaut **10 points par place** : 10 s'il est trouvé en premier, 20 en deuxième, 30 en troisième… Introuvable, il passe devant tous les autres.
- **Le chercheur** qui le trouve gagne cette valeur.
- **Le cacheur** la gagne aussi, plus 0 à 10 points selon le temps tenu. S'il y a plusieurs cacheurs, chacun garde les points de son propre téléphone et ils se partagent ceux des chercheurs.

## Avant de cacher un téléphone

- Volume à fond, Bluetooth coupé, et surtout **ne pas verrouiller l'écran** : une page web ne peut pas sonner de façon fiable téléphone verrouillé.
- Un appel ou une autre application peut couper le son. L'écran du salon le signale.

## Mettre en ligne

Le site est fait de fichiers statiques, sans compilation. Sur GitHub : **Settings → Pages → Deploy from a branch → `main` / `(root)`**. Avec un compte gratuit, le dépôt doit être public.

## Fonctionnement

GitHub Pages ne fait pas tourner de serveur. Les appareils se parlent donc par trois relais MQTT publics utilisés en même temps (EMQX, HiveMQ, Mosquitto) ; un seul suffit. Ces relais sont gratuits, sans garantie, et lisibles par tous : seuls les prénoms et l'état de la partie y passent. La liste est en haut de `js/net.js`.

| Fichier | Rôle |
| --- | --- |
| `js/jeu.js` | règles du jeu |
| `js/ecran.js` | écran du salon |
| `js/tel.js` | téléphone d'un joueur |
| `js/sons.js` | cris et jingles synthétisés |
| `js/net.js` | salons et relais |

Tests : `node --test test/*.mjs`

Bibliothèques incluses : MQTT.js (MIT), qrcode-generator (MIT), police M PLUS Rounded 1c (OFL).
