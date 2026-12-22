import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import mineService from '../../services/mineService'

const router = Router();

// body {character}: starts a game of the mine (the match 3), for free; answers {mine, character, depths, cargo:
// {itemLoad, boats: [{name, maxLoad, rate}]}}, mine being the id of the game, depths the number of minutes over which the
// chests get better, cargo what each boat of the way back carries (no maxLoad for the last one). The game under way, if any, is lost. 404 when the user does not have the character, 409 when it is on an
// expedition
router.post('/user/:publicKey/mine/', (req, res) => {
    logger.info("request start mine")
    respond(res, mineService.start(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.character))
})

// body {plants, ore, monsters, chests, chestDepths: [chests opened in the 1st minute, in the 2nd...]}: brings the game back; answers {items, ore, plant, monsters, chests, bill: {lines:
// [{kind, value, count, price, total}], subtotal, boat, rate, total}, fullPrice, left: {items, ore, plant}, money,
// materials: {ore, plant}}. Asked again for the same game, it answers the same and gives nothing more. 404 when it is
// not the last game of the user
router.post('/user/:publicKey/mine/:mine/finish/', (req, res) => {
    logger.info("request finish mine")
    respond(res, mineService.finish(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.params.mine, req.body))
})

export default router
