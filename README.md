# TreasureIncAPI

## Journaux et clés privées

Les messages échangés avec le moteur portent des secrets : chaque requête du jeu contient la clé privée du joueur
(`private_key`, reçue dans l'en-tête `X-PRIVATE-KEY`) et la réponse à `createUser` contient la clé privée du nouveau
joueur. L'API n'écrit donc jamais un message brut dans ses journaux (`src/config/logRedaction.ts`) :

- niveau `info` : un résumé de chaque réponse du moteur, `message received type=<type> replyId=<id> status=<statut> bytes=<taille>` ;
- niveau `debug` (désactivé par défaut) : le contenu, avec les champs sensibles masqués (`***`) : toute clé contenant
  `private_key`, `privateKey`, `X-PRIVATE-KEY`, `password`, `secret`, `token` ou `authorization`, à toute profondeur ;
- une réponse illisible (JSON invalide) n'est décrite que par sa taille : l'erreur de lecture pourrait en citer un morceau.

Les journaux des routes et des services ne mentionnent que la clé publique du joueur.

## Tests

```shell
npm test     # node --test, les fichiers test/*.test.ts (compilés à la volée par ts-node)
```
