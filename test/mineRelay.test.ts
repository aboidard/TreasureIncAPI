import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'

// the engine is replaced by a stub that records what is sent to it: no Redis is needed
const sent: { type: string, params: any }[] = []
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        request: async (type: string, params: object) => {
            sent.push({ type, params: JSON.parse(JSON.stringify(params)) })
            return { status: 200, message: 'OK', payload: {} }
        }
    }
} as any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mineService = require('../src/services/mineService').default

test('start relays the character', async () => {
    sent.length = 0
    await mineService.start('12345678900', 'secret', 2)
    assert.deepEqual(sent, [{ type: 'startMine', params: { user: '12345678900', private_key: 'secret', character: 2 } }])
})

test('finish relays the counts, and nothing else of the body', async () => {
    sent.length = 0
    await mineService.finish('12345678900', 'secret', 'abc', { plants: 4, ore: 5, monsters: 2, chests: 3, chestDepths: [1, 0, 2], items: [1], user: 'other' })
    assert.deepEqual(sent, [{
        type: 'finishMine',
        params: { user: '12345678900', private_key: 'secret', mine: 'abc', plants: 4, ore: 5, monsters: 2, chests: 3, chestDepths: [1, 0, 2] }
    }])
})

test('finish without a body is left to the engine', async () => {
    sent.length = 0
    await mineService.finish('12345678900', 'secret', 'abc', undefined)
    assert.deepEqual(sent[0].params, { user: '12345678900', private_key: 'secret', mine: 'abc' })
})
