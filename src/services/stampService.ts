import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

const stampService = {
    getStamps: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`stamps | get for ${user}`)
        return request("getStamps", { user: user, private_key: privateKey })
    },
    claimStamp: async function (user: string, privateKey: string | undefined, map, stamp): Promise<EngineReply> {
        logger.info(`stamps | claim for ${user}, map : ${map}, stamp : ${stamp}`)
        return request("claimStamp", { user: user, private_key: privateKey, map: map, stamp: stamp })
    }
}

export default stampService
