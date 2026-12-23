import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'

// Redis is replaced by a stub that answers these settings
let stored: string | null = null
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        request: async () => { throw new Error('engine stopped') },
        getValue: async () => stored
    }
} as any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { healthcheck } = require('../src/services/healthcheck')

test('the healthcheck tells the client version under test, even without the engine', async () => {
    stored = JSON.stringify({ minClientVersion: '0.31', testClientVersion: '0.32' })
    const [status, body] = await healthcheck('1.9.0')
    assert.equal(status, 200)
    assert.equal(body.minClientVersion, '0.31')
    assert.equal(body.testClientVersion, '0.32')
})

test('no client version under test: null', async () => {
    for (const json of [null, '{}', JSON.stringify({ testClientVersion: null }), JSON.stringify({ testClientVersion: '' })]) {
        stored = json
        const [, body] = await healthcheck('1.9.0')
        assert.equal(body.testClientVersion, null)
    }
})
