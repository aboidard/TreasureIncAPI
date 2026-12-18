import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

/** What the player buys: a rarity from the shelves "mystery" and "map", a slot and its day from the shelf "daily". */
export interface ShopOrder {
    shelf?: string
    rarity?: string
    slot?: number
    day?: string
}

const shopService = {
    getShop: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`shop | get for ${user}`)
        return request("getShop", { user: user, private_key: privateKey })
    },
    buy: async function (user: string, privateKey: string | undefined, order: ShopOrder | undefined): Promise<EngineReply> {
        const { shelf, rarity, slot, day } = order ?? {}
        logger.info(`shop | buy for ${user} : ${JSON.stringify({ shelf, rarity, slot, day })}`)
        return request("buyShopItem", { user: user, private_key: privateKey, shelf, rarity, slot, day })
    }
}

export default shopService
