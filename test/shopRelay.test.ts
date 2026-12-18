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
const shopService = require('../src/services/shopService').default

test('getShop relays the user to the engine', async () => {
    sent.length = 0
    await shopService.getShop('12345678900', 'secret')
    assert.deepEqual(sent, [{ type: 'getShop', params: { user: '12345678900', private_key: 'secret' } }])
})

test('buy relays the order, and nothing else of the body', async () => {
    sent.length = 0
    await shopService.buy('12345678900', 'secret', { shelf: 'daily', slot: 2, day: '2026-12-18', user: 'other', price: 1 })
    assert.deepEqual(sent, [{
        type: 'buyShopItem',
        params: { user: '12345678900', private_key: 'secret', shelf: 'daily', slot: 2, day: '2026-12-18' }
    }])
})

test('buy without a body is left to the engine to refuse', async () => {
    sent.length = 0
    await shopService.buy('12345678900', 'secret', undefined)
    assert.deepEqual(sent[0].params, { user: '12345678900', private_key: 'secret' })
})
