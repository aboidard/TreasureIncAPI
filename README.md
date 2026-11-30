# TreasureIncAPI

## Transport vers le moteur

L'API envoie les requêtes du jeu au moteur par Redis (`src/config/redis.ts`, `src/config/engineTransport.ts`).
Conception complète : `docs/redis-streams.md` du moteur.

| Variable | Défaut | Sens |
|---|---|---|
| `ENGINE_TRANSPORT` | `pubsub` | `pubsub` : `PUBLISH` sur `message-log` (chaque instance du moteur reçoit chaque requête : une seule instance du moteur). `streams` : `XADD` sur le stream des requêtes, lu par le groupe de consommateurs du moteur (une instance du moteur par requête). Le moteur doit avoir `engine.transport.streams: true` avant qu'on passe l'API en `streams`. |
| `ENGINE_REQUEST_STREAM` | `treasure_inc.requests` | le stream des requêtes (`engine.streams.requests` du moteur) |
| `ENGINE_REQUEST_STREAM_MAXLEN` | `100000` | borne approchée du stream (`XADD MAXLEN ~`) |

Dans les deux modes, chaque requête porte :

- `replyId` : un UUID, clé d'idempotence côté moteur (une requête rejouée après une panne n'est pas exécutée deux fois) ;
- `replyTo` : `message-log-res.<instance>`, le canal de réponse propre à cette instance de l'API (nom de l'hôte, donc du
  pod, et un suffixe aléatoire) ; le moteur y répond, et un moteur plus ancien répond sur le canal commun
  `message-log-res`, auquel l'API reste abonnée ;
- `expiresAt` : l'instant (ms) où l'API cesse d'attendre (timeout de la requête) ; le moteur n'exécute pas une requête
  expirée.

## Tests

```shell
npm test     # node --test, les fichiers test/*.test.ts (compilés à la volée par ts-node)
```
