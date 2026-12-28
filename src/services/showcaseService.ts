import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

const showcaseService = {
    getShowcase: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`showcase | list for ${user}`)
        return request("getShowcase", { user: user, private_key: privateKey })
    },
    exposeItem: async function (user: string, privateKey: string | undefined, place: number, itemId): Promise<EngineReply> {
        logger.info(`showcase | expose for ${user}, place : ${place}, item : ${itemId}`)
        return request("exposeItem", { user: user, private_key: privateKey, place: place, item: itemId })
    },
    removeItem: async function (user: string, privateKey: string | undefined, place: number): Promise<EngineReply> {
        logger.info(`showcase | remove for ${user}, place : ${place}`)
        return request("removeExposedItem", { user: user, private_key: privateKey, place: place })
    }
}

export default showcaseService
