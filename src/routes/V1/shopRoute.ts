import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import shopService from '../../services/shopService'

const router = Router();

// the shop of the user today: {day, resetIn, money, gems, mystery: [{price, currency, rarity}],
// daily: [{price, currency, slot, item, sold}], maps: [{price, currency, rarity, graphics, left, owned}]}.
// resetIn is how many seconds are left before the equipments of the day are replaced, currency is "money" or "gems",
// left how many maps of this rarity can still be bought today, owned how many the user has
router.get('/user/:publicKey/shop/', (req, res) => {
    logger.info("request get shop")
    respond(res, shopService.getShop(req.params.publicKey, req.get('X-PRIVATE-KEY')))
})

// body {shelf: "mystery" | "map", rarity} or {shelf: "daily", slot, day}: buys it, answers {price, currency, item,
// money, gems, shop} with the new item, the balances and the shop as above; 402 {price, currency, balance} when the
// balance is too low, 404 when the shop does not sell it, 409 when the equipments of that day are gone, 410 when it
// is sold out for today
router.post('/user/:publicKey/shop/buy/', (req, res) => {
    logger.info("request buy from shop")
    respond(res, shopService.buy(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body))
})

export default router
