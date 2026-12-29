import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import stampService from '../../services/stampService'

const router = Router();

// the daily reward, a path of 7 stamps, one a day, the last one turning the big wheel:
// {map, location, stamps, available, resetIn, won, lots: [{kind, amount, rarity, graphics}], wheel: [{..., chance}]}
// map is the number of the path and location the map it is drawn on; available says whether the stamp of the day can be
// taken; resetIn is in seconds; won is the index of the part of the wheel won, null but on a finished path
router.get('/user/:publicKey/stamps/', (req, res) => {
    logger.info("request get stamps")
    respond(res, stampService.getStamps(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// takes the stamp of the day; body: {map, stamp}, the path and the stamp (1 to 7) the user sees. Answers the same as
// above with {stamp, reward: {money, gems, materials, items: [item]}, money, gems, materials}, the last three being the
// new balances. 409 with the path of today as above, in JSON, when the user saw another one or already stamped today
router.post('/user/:publicKey/stamps/claim/', (req, res) => {
    logger.info("request claim stamp")
    respond(res, stampService.claimStamp(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.map, req.body?.stamp),
        undefined, undefined, [409])
})

export default router
