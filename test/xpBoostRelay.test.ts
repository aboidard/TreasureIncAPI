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
            sent.push({ type, params })
            return { status: 200, message: 'OK', payload: {} }
        }
    }
} as any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const itemService = require('../src/services/itemService').default

test('useItem relays the item to the engine', async () => {
    sent.length = 0
    const reply = await itemService.useItem('12345678900', 'secret', 42)
    assert.equal(reply.status, 200)
    assert.deepEqual(sent, [{ type: 'useItem', params: { user: '12345678900', private_key: 'secret', item: 42 } }])
})
