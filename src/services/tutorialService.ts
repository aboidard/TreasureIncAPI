import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

// the tutorial of a new player (Marius, in the client): the engine keeps its step and gives what is always the same in it
const tutorialService = {
    getTutorial: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`tutorial | get for ${user}`)
        return request("getTutorial", { user: user, private_key: privateKey })
    },
    setTutorialStep: async function (user: string, privateKey: string | undefined, step): Promise<EngineReply> {
        logger.info(`tutorial | step for ${user} : ${step}`)
        return request("setTutorialStep", { user: user, private_key: privateKey, step: step })
    },
    startTutorialExpedition: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`tutorial | expedition for ${user}`)
        return request("startTutorialExpedition", { user: user, private_key: privateKey })
    },
    tutorialRecruit: async function (user: string, privateKey: string | undefined, portal): Promise<EngineReply> {
        logger.info(`tutorial | recruit for ${user}, portal : ${portal}`)
        return request("tutorialRecruit", { user: user, private_key: privateKey, portal: portal })
    }
}

export default tutorialService
