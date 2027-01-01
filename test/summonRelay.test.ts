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
const summonService = require('../src/services/summonService').default

test('getSummons relays the user to the engine', async () => {
    sent.length = 0
    await summonService.getSummons('12345678900', 'secret')
    assert.deepEqual(sent, [{ type: 'getSummons', params: { user: '12345678900', private_key: 'secret' } }])
})

test('exchange relays the character and the copies, and nothing else of the body', async () => {
    sent.length = 0
    await summonService.exchange('12345678900', 'secret', { num: 20, copies: 0, user: 'other', price: 1 })
    assert.deepEqual(sent, [{
        type: 'exchangeCharacter',
        params: { user: '12345678900', private_key: 'secret', num: 20, copies: 0 }
    }])
})

test('exchange without a body is left to the engine to refuse', async () => {
    sent.length = 0
    await summonService.exchange('12345678900', 'secret', undefined)
    assert.deepEqual(sent[0].params, { user: '12345678900', private_key: 'secret' })
})
