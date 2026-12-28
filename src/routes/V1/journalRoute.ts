import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import journalService from '../../services/journalService'

const router = Router();

// the journals of the user, lists of steps done once:
// {journals: [{id, presented, finished, completed, total, claimable, chapters: [{id, steps: [{id, goal, progress,
// completed, claimed, reward}]}], end: {id, completed, claimed, reward}}]}; claimable is how many rewards wait.
// reward: {money, gems, materials: {ingot_1: 2}, items: [{kind, rarity, atLeast, graphics}]}
router.get('/user/:publicKey/journals/', (req, res) => {
    logger.info("request get journals")
    respond(res, journalService.getJournals(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// takes the reward of a step, or that of the end of the journal (the id of its end), answers {journal, step, money, gems,
// materials, reward: {money, gems, materials, items: [item]}, journals} where money, gems and materials are the new
// balances and journals the same as above; 404 when there is no such step, 409 when it is not done or already claimed
router.post('/user/:publicKey/journals/:journal/steps/:step/claim/', (req, res) => {
    logger.info("request claim journal step")
    respond(res, journalService.claimStep(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.params.journal, req.params.step))
})

// notes that the journal was shown to the user, answers like the first one; 404 when there is no such journal
router.post('/user/:publicKey/journals/:journal/presented/', (req, res) => {
    logger.info("request present journal")
    respond(res, journalService.present(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.params.journal))
})

export default router
