# Test de charge

Simule des joueurs simultanés sur l'API avec [k6](https://k6.io), lancé via Docker (`grafana/k6`).
Il vise **uniquement la stack Docker locale** : il crée un compte par joueur simulé et écrit des données de jeu.

Depuis Git Bash, à la racine du dépôt, la stack étant démarrée :

```bash
bash load-tests/run.sh <joueurs> [durée du palier, 5m par défaut]
THINK=1 bash load-tests/run.sh 1000
```

Variables : `THINK` (pause moyenne entre deux actions, 5 s), `RAMP` (durée de la montée en charge).

- `player-journey.js` : le parcours d'un joueur et les seuils (95 % des requêtes sous 500 ms, moins de 1 % d'erreurs).
- `run.sh` : contrôles préalables, lancement de k6, CPU et mémoire des conteneurs, erreurs dans les logs.
- `results/` : un dossier par lancement, non versionné.

## Historique des résultats

Machine locale (12 cœurs, 15 Go), stack Docker, k6 sur la même machine : ces chiffres comparent des configurations entre
elles, ils ne prédisent pas la production. Les ~22 % d'échecs de ces deux runs viennent du scénario (403 « case not
revealed yet »), pas du moteur.

| Date | Joueurs / palier | Moteur | Requêtes (débit) | Latence p95 / max | Moteur : CPU pic / RAM pic | Démarrage | Erreurs logs |
|---|---|---|---|---|---|---|---|
| 2026-12-18 | 300 / 3 min | JVM 1.6.0 (Java 25) | 26 030 (83 req/s) | 3,2 ms / 102 ms | 100 % d'un cœur / 389 Mo | 1,8 s | 0 |
| 2026-12-18 | 300 / 3 min | natif 1.6.1 (build en conteneur, correctifs temporaires) | 26 130 (86 req/s) | 3,3 ms / 21 ms | 12 % / 69 Mo | 0,04 s | 0 |

Natif : mémoire au repos ~28 Mo contre ~300 Mo en JVM, image 282 Mo contre 685 Mo. Le natif n'améliore pas la latence à
cette charge. Il demande d'initialiser `UserService` et `PrivateKeyHash` (`SecureRandom` statique) au runtime et
d'enregistrer les DTO Jackson en réflexion (sinon « Corrupted cache entry »). Décision : rester en JVM ; si la RAM gêne,
limiter le heap (`-Xmx256m`) d'abord.

Le script peut réussir (seuils respectés) alors que des requêtes échouent ou que les logs signalent des erreurs : lire le
rapport en entier.
