import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import showcaseService from '../../services/showcaseService'

const router = Router();

// The showcase of the hideout, where the user shows items. The three routes answer {places: 10, items: {"<place>": item}}
// with the places from 1 to 10; an empty one is left out. A shown item is not in the inventory (GET items) any more: it
// can be neither sold, forged, used nor equipped until it is taken back.
router.get('/user/:publicKey/showcase/', (req, res) => {
    logger.info("request get showcase")
    respond(res, showcaseService.getShowcase(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body: {itemId}; the item that was in the place goes back to the inventory. 400 when there is no such place, 404 when the
// item is not in the inventory (absent, equipped or in another place), 422 when it is neither an equipment nor a treasure
router.post('/user/:publicKey/showcase/:place/expose/', (req, res) => {
    logger.info("request expose item")
    respond(res, showcaseService.exposeItem(req.params.publicKey, req.get('X-PRIVATE-KEY'), Number(req.params.place),
        req.body?.itemId))
})

// takes back the item of the place, which goes back to the inventory; nothing happens when the place is empty
router.post('/user/:publicKey/showcase/:place/remove/', (req, res) => {
    logger.info("request remove exposed item")
    respond(res, showcaseService.removeItem(req.params.publicKey, req.get('X-PRIVATE-KEY'), Number(req.params.place)))
})

export default router
