import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import summonService from '../../services/summonService'

const router = Router();

// what the summons of the user brought: {tokens, pity: {code of a portal: the draws made there since the last character of
// the guaranteed rank or better}, discounts: [the portals whose daily discount is still to use today], characters: [{num, name, nameEn, namePt, rank, price, copies, maxCopies}]}, the
// characters that can be exchanged for tokens
router.get('/user/:publicKey/summons/', (req, res) => {
    logger.info("request get summons")
    respond(res, summonService.getSummons(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {num, copies: how many the player sees it has}: exchanges tokens for this character, answers {draw, price, tokens,
// summons, characters}; 402 when there are not enough tokens, 404 when the character is not exchanged, 409 when the copies
// are not those any more (an order sent twice is paid once), 410 when every tier of its duplicates is reached:
// these four with {price, tokens, summons} up to date, in JSON
router.post('/user/:publicKey/summons/exchange/', (req, res) => {
    logger.info("request exchange character")
    respond(res, summonService.exchange(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body),
        undefined, undefined, [402, 404, 409, 410])
})

export default router
