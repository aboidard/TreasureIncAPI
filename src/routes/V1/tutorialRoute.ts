import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import tutorialService from '../../services/tutorialService'

const router = Router();

// the step of the tutorial the player reached: {step, done, character, floors, recruitCost}. step: 0 welcome,
// 1 expedition, 2 chest, 3 equip, 4 sell, 5 summon, 6 farewell, 7 done; a player older than the tutorial has finished
// it. character and floors are those of its expedition, recruitCost the price in gold of its summon
router.get('/user/:publicKey/tutorial/', (req, res) => {
    logger.info("request get tutorial")
    respond(res, tutorialService.getTutorial(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {step}: moves the player to this step; a step already passed changes nothing. Answers like GET
router.post('/user/:publicKey/tutorial/step/', (req, res) => {
    logger.info("request tutorial step")
    respond(res, tutorialService.setTutorialStep(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.step))
})

// sends the expedition of the tutorial, for free (Kentucky Johanes, 2 floors, always the same chest); answers like
// POST /user/:publicKey/expedition/ (plus floors and location). 409 when the tutorial is past it
router.post('/user/:publicKey/tutorial/expedition/', (req, res) => {
    logger.info("request tutorial expedition")
    respond(res, tutorialService.startTutorialExpedition(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {portal}: the summon of the tutorial, one draw paid in gold (recruitCost); answers like
// POST /user/:publicKey/recruit/. 402 when the player cannot pay, 409 when the tutorial is past it
router.post('/user/:publicKey/tutorial/recruit/', (req, res) => {
    logger.info("request tutorial recruit")
    respond(res, tutorialService.tutorialRecruit(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.portal))
})

export default router
