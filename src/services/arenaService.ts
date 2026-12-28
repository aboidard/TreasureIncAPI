import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

/** A character of a team and the skills it uses, two at most. The first two of the five are in front. */
export interface ArenaHero {
    num?: number
    skills?: string[]
}

/** Only what the engine reads: nothing else of the body of the client is relayed. */
const team = (heroes: ArenaHero[] | undefined) =>
    Array.isArray(heroes) ? heroes.map((hero) => ({ num: hero?.num, skills: hero?.skills })) : undefined

const arenaService = {
    getArena: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`arena | get for ${user}`)
        return request("getArena", { user: user, private_key: privateKey })
    },
    enrol: async function (user: string, privateKey: string | undefined, body: { heroes?: ArenaHero[] } | undefined): Promise<EngineReply> {
        const heroes = team(body?.heroes)
        logger.info(`arena | enrol the team of ${user} : ${JSON.stringify(heroes)}`)
        return request("enrolArenaTeam", { user: user, private_key: privateKey, heroes })
    },
    getOpponent: async function (user: string, privateKey: string | undefined, token: string): Promise<EngineReply> {
        logger.info(`arena | opponent ${token} for ${user}`)
        return request("getArenaOpponent", { user: user, private_key: privateKey, token })
    },
    attack: async function (user: string, privateKey: string | undefined, token: string): Promise<EngineReply> {
        logger.info(`arena | ${user} attacks ${token}`)
        return request("attackArena", { user: user, private_key: privateKey, token })
    },
    train: async function (user: string, privateKey: string | undefined, body: { heroes?: ArenaHero[], level?: string } | undefined): Promise<EngineReply> {
        const heroes = team(body?.heroes)
        const level = body?.level
        logger.info(`arena | training for ${user}, level : ${level}, team : ${JSON.stringify(heroes)}`)
        return request("trainArena", { user: user, private_key: privateKey, heroes, level })
    },
    openChest: async function (user: string, privateKey: string | undefined, chest: number): Promise<EngineReply> {
        logger.info(`arena | open chest ${chest} for ${user}`)
        return request("openArenaChest", { user: user, private_key: privateKey, chest })
    },
    getJournal: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`arena | journal for ${user}`)
        return request("getArenaJournal", { user: user, private_key: privateKey })
    },
    getRanking: async function (user: string, privateKey: string | undefined): Promise<EngineReply> {
        logger.info(`arena | ranking for ${user}`)
        return request("getArenaRanking", { user: user, private_key: privateKey })
    }
}

export default arenaService
