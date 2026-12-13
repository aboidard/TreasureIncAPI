import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

const eventService = {
    // raids: whether the client knows the raids (from 1.5.0); an older client is not shown them
    getEvents: async function (user: string, privateKey: string | undefined, raids: boolean = false): Promise<EngineReply> {
        logger.info(`event | list for ${user}`)
        return request("getEvents", { user: user, private_key: privateKey, raids: raids })
    },
    startEventExpedition: async function (user: string, privateKey: string | undefined, event: string, character): Promise<EngineReply> {
        logger.info(`event | expedition for ${user}, event : ${event}, character : ${character}`)
        return request("startEventExpedition", { user: user, private_key: privateKey, event: event, character: character })
    },
    startRaid: async function (user: string, privateKey: string | undefined, event: string, characters): Promise<EngineReply> {
        logger.info(`event | raid for ${user}, event : ${event}, characters : ${JSON.stringify(characters)}`)
        return request("startRaid", { user: user, private_key: privateKey, event: event, characters: characters })
    }
}

export default eventService
