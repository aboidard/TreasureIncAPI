import { Router } from 'express';
import logger from '../../config/logger'
import { respond } from '../../services/engine'
import itemService from '../../services/itemService'

const router = Router();

// JSON array of the items of the inventory (those equipped on a character are left out); ?page (0-based) & ?limit
// for one page, every item otherwise. An equipable item has its "stats": {slot, for, con, luk, spe1...}. The texts of
// an item are keys of the client's strings.csv: "name" ("noun.babiole"), "adjective" ("adj.terne" or null) and
// "description" ("item.desc.common.3"); the client composes them in its language
router.get('/user/:publicKey/items/', (req, res) => {
    logger.info("request get items")
    respond(res, itemService.getItems(req.params.publicKey, req.get('X-PRIVATE-KEY'),
        parseInt(req.query.page as string), parseInt(req.query.limit as string)), (payload) => payload.items)
})

// body {expeditionId}: opens the chest of the expedition, answers 201 with {items, xp, floors, floorsCompleted,
// gems, money, balance}: the new items, what the expedition brought to its character (null when nobody led it), the
// floors it finished, the gems and money of an event's chest and the user's balance afterwards; 404 once it is opened,
// 409 while the expedition is not back yet. The story mode: an item a bonus brought has origin ("scout", "character"
// or "treasure_map"), and map {region, case, completed, revealed, passes} tells what the expedition did to the map
router.post('/user/:publicKey/items/', (req, res) => {
    logger.info("request post items")
    respond(res, itemService.addItems(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.expeditionId),
        (payload) => ({ ...payload, xp: payload.xp ?? null }), 201)
})

// body [{id}, ...]: sells the items, answers {totalPrice, money}
router.post('/user/:publicKey/sellitems/', (req, res) => {
    logger.info("request sell items")
    respond(res, itemService.sellItems(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body))
})

// the gold the forge asks to make an ordinary item an equipment, by rarity of the item:
// {common, uncommon, rare, epic, legendary}
router.get('/forge/costs/', (req, res) => {
    logger.info("request get forge costs")
    respond(res, itemService.getForgeCosts(), (payload) => payload.costs)
})

// what the forge asks and accepts: {costs, sprites, kinds, recipes, refining}, the costs as above, the sprites (graphics)
// of items it can forge, the kind of equipment each one shows ({"2": "ring"}), the ingots and cloth each kind asks for by
// rarity ({ring: {common: {ingot_1: 1}}}) and how many ore or plants make one ingot or cloth
router.get('/forge/', (req, res) => {
    logger.info("request get forge")
    respond(res, itemService.getForgeCosts())
})

// forges an ordinary item of the inventory (no stats): it becomes the equipment its sprite shows (a ring, a helmet,
// a sword, an axe...), with random stats of its rarity, and keeps its id and its sprite. Answers {item, money, cost}:
// the forged item, the new balance and the price paid; 402 when the user has not enough gold, 404 when the item is
// not his, 412 {missing: {ingot_4: 1}} when he lacks ingots or cloth, 409 when it is already equipable, 422 "Item cannot be forged" when its sprite shows no equipment (a potion,
// a book, an herb...): the engine's status and message are relayed as they are
router.post('/user/:publicKey/items/:itemId/forge/', (req, res) => {
    logger.info("request forge item")
    respond(res, itemService.forgeItem(req.params.publicKey, req.get('X-PRIVATE-KEY'), parseInt(req.params.itemId)))
})

// body {material, count}: makes count ingots of an ore ("ore_3") or pieces of cloth of a plant ("plant_9"), ten units
// each. Answers {made, count, materials}, materials being all those of the user afterwards; 402 {materials, needed} when
// he has not enough of it, 422 when it is neither an ore nor a plant
router.post('/user/:publicKey/materials/refine/', (req, res) => {
    logger.info("request refine material")
    respond(res, itemService.refineMaterial(req.params.publicKey, req.get('X-PRIVATE-KEY'), req.body?.material, req.body?.count))
})

// uses an item of the inventory: a potion of experience ("item.xp_potion.name") is used up and gives its experience
// bonus. Answers {item, xpBoost}: the id of the item used up and the bonus afterwards, {factor, endsAt, remaining,
// duration} (seconds left, and seconds from its last extension to its end); 404 when the inventory has no such item,
// 422 "Item cannot be used" for any other item: the engine's status and message are relayed as they are
router.post('/user/:publicKey/items/:itemId/use/', (req, res) => {
    logger.info("request use item")
    respond(res, itemService.useItem(req.params.publicKey, req.get('X-PRIVATE-KEY'), parseInt(req.params.itemId)))
})

export default router
