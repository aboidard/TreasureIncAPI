import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

/** What the player found in a game of the mine, as the client counted it. */
export interface MineLoot {
    plants?: number
    ore?: number
    monsters?: number
    chests?: number
    /** how many of the chests were opened in each minute of the game, from the first one */
    chestDepths?: number[]
}

const mineService = {
    start: async function (user: string, privateKey: string | undefined, character: number | undefined): Promise<EngineReply> {
        logger.info(`mine | start for ${user}, character : ${character}`)
        return request("startMine", { user: user, private_key: privateKey, character })
    },
    finish: async function (user: string, privateKey: string | undefined, mine: string, loot: MineLoot | undefined): Promise<EngineReply> {
        const { plants, ore, monsters, chests, chestDepths } = loot ?? {}
        logger.info(`mine | finish ${mine} for ${user} : ${JSON.stringify({ plants, ore, monsters, chests, chestDepths })}`)
        return request("finishMine", { user: user, private_key: privateKey, mine, plants, ore, monsters, chests, chestDepths })
    }
}

export default mineService
