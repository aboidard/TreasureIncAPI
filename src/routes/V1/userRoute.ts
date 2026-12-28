import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import userService from '../../services/userService';

const router = Router();

router.get('/login/:publicKey', (req, res) => {
    logger.info(`request login ${req.params.publicKey}`)
    // the user, with its nickname (nickname, nicknameChangesLeft, nicknameProposal: see below) and the experience bonus under way (xpBoost: {factor, endsAt, remaining, duration}, null without one)
    respond(res, userService.login(req.params.publicKey, req.get('X-PRIVATE-KEY')),
        (payload) => ({ ...payload.user, xpBoost: payload.xpBoost ?? null }))
})

router.get('/user/create/', (req, res) => {
    logger.info("request get new user")
    respond(res, userService.createUser(), (payload) => payload.user)
})

// draws another nickname: {nickname, nicknameChangesLeft, nicknameProposal}, as in the answer of the login. A nickname is
// a key that the client translates ("comtesse.radis"). The draw counts at once; the same proposal is given again until
// the player chooses; 410 when it has no change left
router.post('/user/:publicKey/nickname/draw/', (req, res) => {
    logger.info("request draw nickname")
    respond(res, userService.drawNickname(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {take: true} for the nickname drawn, {take: false} to keep the one the player has: same answer
router.post('/user/:publicKey/nickname/choose/', (req, res) => {
    logger.info("request choose nickname")
    respond(res, userService.chooseNickname(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body))
})

export default router
