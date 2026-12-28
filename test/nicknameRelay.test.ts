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
const userService = require('../src/services/userService').default

test('drawNickname relays the user to the engine', async () => {
    sent.length = 0
    await userService.drawNickname('12345678900', 'secret')
    assert.deepEqual(sent, [{ type: 'drawNickname', params: { user: '12345678900', private_key: 'secret' } }])
})

test('chooseNickname relays the choice, and nothing else of the body', async () => {
    sent.length = 0
    await userService.chooseNickname('12345678900', 'secret', { take: false, nickname: 'roi.radis', user: 'other' })
    assert.deepEqual(sent, [{
        type: 'chooseNickname', params: { user: '12345678900', private_key: 'secret', take: false }
    }])
})

test('chooseNickname without a body is left to the engine to refuse', async () => {
    sent.length = 0
    await userService.chooseNickname('12345678900', 'secret', undefined)
    assert.deepEqual(sent[0].params, { user: '12345678900', private_key: 'secret' })
})
