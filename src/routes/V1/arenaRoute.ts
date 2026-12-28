import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import arenaService from '../../services/arenaService'

const router = Router();

// The arena: teams of five characters, a week from Monday to Monday (Europe/Paris). The engine never tells the power of
// a team, nor who the other players are: only their nickname (a key that the client translates). Every route but the
// first one answers 403 while the arena is closed.

// {open: false} while it is closed, otherwise {open, weekEndsIn, dayEndsIn, team, locked, attacksLeft, attacksPerDay,
// points, chests: [{points, rarity, state: "locked" | "ready" | "opened"}], rank, ranked, attacksToRank, unseen,
// opponents: [{token, level: "easy" | "balanced" | "hard", points, nickname, marius, heroes}]}. team is null before the
// first one, locked once it cannot change until Monday, rank null until enough attacks were made (attacksToRank), unseen
// how many attacks suffered are new in the journal
router.get('/user/:publicKey/arena/', (req, res) => {
    logger.info("request get arena")
    respond(res, arenaService.getArena(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {heroes: [{num, skills: [ids]}] x 5}, the two in front first: enrols the team until Monday, answers as above; 400
// when it is not valid, 409 when the team of the week cannot change any more
router.post('/user/:publicKey/arena/team/', (req, res) => {
    logger.info("request enrol arena team")
    respond(res, arenaService.enrol(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body))
})

// an opponent of the list with the skills of its characters; 409 when it is not proposed any more
router.get('/user/:publicKey/arena/opponent/:token/', (req, res) => {
    logger.info("request get arena opponent")
    respond(res, arenaService.getOpponent(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.params.token))
})

// attacks it: {level, won, attacksLeft, points, chests, rank, ranked, attacksToRank, rankBefore, fight}, fight being
// what the client plays; 409 when it is not proposed any more, 410 when no attack is left today. Sent again with the same
// token, the same fight is answered and counts once
router.post('/user/:publicKey/arena/opponent/:token/attack/', (req, res) => {
    logger.info("request attack in arena")
    respond(res, arenaService.attack(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.params.token))
})

// body {heroes, level: "easy" | "balanced" | "hard"}: a fight against dummies, which counts for nothing: {level, fight};
// 429 when it is asked too often
router.post('/user/:publicKey/arena/training/', (req, res) => {
    logger.info("request arena training")
    respond(res, arenaService.train(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body))
})

// opens a chest of the week, 0 being the first one: {items, chests}; 404 when it is not won or already opened
router.post('/user/:publicKey/arena/chest/:chest/open/', (req, res) => {
    logger.info("request open arena chest")
    respond(res, arenaService.openChest(req.params.publicKey, req.get('X-PRIVATE-KEY'), Number(req.params.chest)))
})

// the attacks suffered, the latest first: {unseen, fights: [{nickname, at, held, points, heroes}]}; they are then seen
router.get('/user/:publicKey/arena/journal/', (req, res) => {
    logger.info("request get arena journal")
    respond(res, arenaService.getJournal(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// {weekEndsIn, points, chests, rank, ranked, attacksToRank, players: [{rank, nickname, hero, points, me}],
// prizes: [{percent, items, rarity, gems, mine}]}, percent being null for the prize of the first one
router.get('/user/:publicKey/arena/ranking/', (req, res) => {
    logger.info("request get arena ranking")
    respond(res, arenaService.getRanking(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

export default router
