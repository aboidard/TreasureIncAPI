# TreasureIncAPI

API publique du jeu : Node, TypeScript, Express 5, Redis (ioredis), journaux winston.
Elle n'accède pas à PostgreSQL : chaque requête du jeu est relayée au moteur par Redis pub/sub
(`src/services/engine.ts`) et la réponse du moteur est renvoyée au client.

## Organisation
- `src/server.ts` : point d'entrée.
- `src/routes/V1` : routes du jeu ; `src/routes/checks.ts` : healthcheck.
- `src/services/*Service.ts` : un service par domaine (user, item, character, quest, gift, event, settings).
- `src/config` : logger, Redis, masquage des secrets dans les journaux (`logRedaction.ts`).
- `test/*.test.ts` : tests `node --test`.
- `load-tests` : tests de charge k6.

## Commandes
```shell
npm test          # tests (ts-node)
npm run build     # compile dans dist/
npm run dev       # nodemon src/server.ts (Redis local requis)
```

## Règles
- Ne jamais écrire un message brut du moteur dans les journaux : il contient la clé privée du joueur
  (`private_key`, en-tête `X-PRIVATE-KEY`). Passer par `logRedaction.ts` ; ne journaliser que la clé publique.
- Une nouvelle requête du jeu se code dans le moteur (handler) puis se relaie ici : l'API ne porte pas de logique métier.
- Version : champ `version` de `package.json`, identique à celle du moteur. Liste des autres fichiers à mettre à jour :
  `../AGENTS.md` (racine du multi-dépôt, hors de ce dépôt).
