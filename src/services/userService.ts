import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

const userService = {
    login: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`user | user ${user}`)
        return request("login", { user: user, private_key: privateKey })
    },
    createUser: async function (): Promise<EngineReply> {
        logger.info(`createUser`)
        return request("createUser")
    },
    drawNickname: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`user | draw a nickname for ${user}`)
        return request("drawNickname", { user: user, private_key: privateKey })
    },
    chooseNickname: async function (user: string, privateKey: string | undefined, choice: { take?: boolean } | undefined): Promise<EngineReply> {
        const take = choice?.take
        logger.info(`user | choose a nickname for ${user}, take : ${take}`)
        return request("chooseNickname", { user: user, private_key: privateKey, take })
    },
    digCase: async function (user: string, privateKey: string | undefined, location, caseId, cost): Promise<EngineReply> {
        logger.info(`user | dig for ${user}, location : ${location}, case : ${caseId}, cost : ${cost}`)
        return request("digCase", { user: user, private_key: privateKey, location: location, case_id: caseId, cost: cost })
    },
    startExpedition: async function (user: string, privateKey: string | undefined, location, difficulty, caseId, character, treasureMap?): Promise<EngineReply> {
        logger.info(`user | expedition for ${user}, location : ${location}, difficulty : ${difficulty}, case : ${caseId}, character : ${character}, treasure map : ${treasureMap}`)
        return request("startExpedition", { user: user, private_key: privateKey, location: location, difficulty: difficulty, case_id: caseId, character: character, treasure_map: treasureMap })
    },
    getMap: async function (user: string, privateKey: string | undefined, location: string | undefined): Promise<EngineReply> {
        logger.info(`user | map for ${user}, location : ${location}`)
        return request("getMap", { user: user, private_key: privateKey, location: location })
    }
}

export default userService
