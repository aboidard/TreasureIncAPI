import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import userService from '../../services/userService'

const router = Router();

// body {location, caseId}: reveals a case (the scout of the story mode), answers {rarity, money, cost}; the engine
// decides the cost (a "cost" sent by an older client is ignored). 402 when the balance is too low, 403 when the case is
// still under the fog of the map ({reason: "case_hidden"}), 409 when every character is on an expedition or when an
// expedition explores the case ({reason: "case_busy"})
router.post('/user/:publicKey/expedition/dig/', (req, res) => {
    logger.info("request dig case")
    respond(res, userService.digCase(req.params.publicKey, req.get('X-PRIVATE-KEY'),
        req.body?.location, req.body?.caseId, req.body?.cost))
})

// body {location, difficulty, character, caseId, treasureMap?}: pays for the expedition led by the character (its
// number), answers {expeditionId, character, money, itemCount, xp, run, region, case, treasureMap}; 402 when the
// balance is too low, 409 when the character is already on an expedition. The story mode: caseId is a case of the map
// (400 {reason: "case_required"} without it, 403 "case_hidden", 409 "case_busy"); treasureMap is the id of a treasure
// map of the inventory, used up (404 {reason: "map_not_found"}). run is what happens to the character on the way, decided by the engine:
// {maxHp, floorsCompleted, dead, floors: [{encounters: [{type, position, hp, duration, monster?, fight?}], healed, hpEnd,
// chest}]}; chest is the best rarity of the items of the floor's chest ("common"... "legendary"), null when it is empty.
// The reply also tells how long the expedition takes: readyAt, when it comes back by itself, fastestAt, the earliest
// its chest can be opened (ISO-8601), and timing {walkMs, maxBoost}, how the client makes the character walk.
router.post('/user/:publicKey/expedition/', (req, res) => {
    logger.info("request add expedition")
    respond(res, userService.startExpedition(req.params.publicKey, req.get('X-PRIVATE-KEY'),
        req.body?.location, req.body?.difficulty, req.body?.caseId, req.body?.character, req.body?.treasureMap))
})

// ?location=mordak: the map of the story of the region of the location, answers {region, columns, rows, village,
// cases: [{case, revealed, completed, passes, lootPercent, exploring, rarity}]}; a case under the fog only tells
// {case, revealed: false}. 400 without a known location
router.get('/user/:publicKey/expedition/map/', (req, res) => {
    logger.info('request get map')
    const location = typeof req.query.location === 'string' ? req.query.location : undefined
    respond(res, userService.getMap(req.params.publicKey, req.get('X-PRIVATE-KEY'), location))
})

export default router
