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
const userService = require('../src/services/userService').default

test('getMap relays the location to the engine', async () => {
    sent.length = 0
    const reply = await userService.getMap('12345678900', 'secret', 'mordak')
    assert.equal(reply.status, 200)
    assert.deepEqual(sent, [{ type: 'getMap', params: { user: '12345678900', private_key: 'secret', location: 'mordak' } }])
})

test('startExpedition relays the case and the treasure map', async () => {
    sent.length = 0
    await userService.startExpedition('12345678900', 'secret', 'mordak', 10, 8, 1, 500)
    assert.equal(sent[0].type, 'startExpedition')
    assert.deepEqual(sent[0].params, {
        user: '12345678900', private_key: 'secret', location: 'mordak', difficulty: 10, case_id: 8, character: 1,
        treasure_map: 500
    })
})

test('startExpedition sends no treasure map when the client gives none', async () => {
    sent.length = 0
    await userService.startExpedition('12345678900', 'secret', 'mordak', 10, 8, 1)
    // undefined is left out of the JSON message
    assert.equal(JSON.parse(JSON.stringify(sent[0].params)).treasure_map, undefined)
})
