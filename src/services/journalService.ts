import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

const journalService = {
    getJournals: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`journal | list for ${user}`)
        return request("getJournals", { user: user, private_key: privateKey })
    },
    claimStep: async function (user: string, privateKey: string | undefined, journal: string, step: string): Promise<EngineReply> {
        logger.info(`journal | claim for ${user}, journal : ${journal}, step : ${step}`)
        return request("claimJournalStep", { user: user, private_key: privateKey, journal: journal, step: step })
    },
    present: async function (user: string, privateKey: string | undefined, journal: string): Promise<EngineReply> {
        logger.info(`journal | presented to ${user}, journal : ${journal}`)
        return request("presentJournal", { user: user, private_key: privateKey, journal: journal })
    }
}

export default journalService
