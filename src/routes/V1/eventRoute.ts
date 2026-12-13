import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import eventService from '../../services/eventService'

const router = Router();

// the events open now (expeditions limited in time or special, changed from Maestro):
// {events: [{code, name, description, image, level, biome, floors, kind, partySize, boss,
// rewards: {gems, money, items, minRarity}, maxPerDay, runsToday, remainingToday, end}]}; level is the difficulty,
// 1 (easy) to 3 (hard); biome is where the expedition happens (mine, garden or lac), whatever the level;
// remainingToday is null without a daily limit. kind is "expedition" or "raid" (a party fights a boss): the raids are
// only listed with ?raids=1, which an older client does not send
router.get('/user/:publicKey/events/', (req, res) => {
    logger.info("request get events")
    const raids = req.query.raids === '1' || req.query.raids === 'true'
    respond(res, eventService.getEvents(req.params.publicKey, req.get('X-PRIVATE-KEY'), raids))
})

// body {character}: sends the character to the event, for free; answers like POST /user/:publicKey/expedition/
// (plus floors). 404 when the event is not open, 409 when the character is already on an expedition, 429 when the
// player already went there as many times today as the event allows. The chest gives the rewards of the event
// (gems, money, items) when it is opened
router.post('/user/:publicKey/events/:event/expedition/', (req, res) => {
    logger.info("request event expedition")
    respond(res, eventService.startEventExpedition(req.params.publicKey, req.get('X-PRIVATE-KEY'),
        req.params.event, req.body?.character))
})

// body {characters: [numbers]}: sends a party to a raid, for free; its characters, all different and as many as the
// event's partySize, fight its boss at once. Answers {expeditionId, characters, money, itemCount, xp, raid, floors,
// readyAt, fastestAt, location, timing: {introMs, endMs}}: raid is the fight, as the engine played it. 400 when the
// party is not right or the event is not a raid, 404 when the event is not open or a character is not the player's,
// 409 when a character is already on an expedition, 429 when the player already went there as many times today as
// the event allows. The chest is opened like that of an expedition; it also tells xps, the experience of each
// character of the party
router.post('/user/:publicKey/events/:event/raid/', (req, res) => {
    logger.info("request raid")
    respond(res, eventService.startRaid(req.params.publicKey, req.get('X-PRIVATE-KEY'),
        req.params.event, req.body?.characters))
})

export default router
