import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

/** What the player exchanges tokens for: a character, and how many copies of it the player believes it has. */
export interface ExchangeOrder {
    num?: number
    copies?: number
}

const summonService = {
    getSummons: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`summons | get for ${user}`)
        return request("getSummons", { user: user, private_key: privateKey })
    },
    conversionSeen: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`summons | conversion seen by ${user}`)
        return request("conversionSeen", { user: user, private_key: privateKey })
    },
    exchange: async function (user: string, privateKey: string | undefined, order: ExchangeOrder | undefined): Promise<EngineReply> {
        const { num, copies } = order ?? {}
        logger.info(`summons | exchange for ${user} : ${JSON.stringify({ num, copies })}`)
        return request("exchangeCharacter", { user: user, private_key: privateKey, num, copies })
    }
}

export default summonService
