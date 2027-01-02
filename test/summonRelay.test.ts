import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { Server } from 'node:http'
import { AddressInfo } from 'node:net'
import express from 'express'

// the engine is replaced by a stub that records what is sent to it: no Redis is needed
const sent: { type: string, params: any }[] = []
let answer: any = { status: 200, message: 'OK', payload: {} }
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        request: async (type: string, params: object) => {
            sent.push({ type, params: JSON.parse(JSON.stringify(params)) })
            return answer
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

test('conversionSeen relays the user to the engine', async () => {
    sent.length = 0
    await summonService.conversionSeen('12345678900', 'secret')
    assert.deepEqual(sent, [{ type: 'conversionSeen', params: { user: '12345678900', private_key: 'secret' } }])
})

test('exchange relays the character and the copies, and nothing else of the body', async () => {
    sent.length = 0
    await summonService.exchange('12345678900', 'secret', { num: 20, copies: 0, user: 'other', price: 1 })
    assert.deepEqual(sent, [{
        type: 'exchangeCharacter',
        params: { user: '12345678900', private_key: 'secret', num: 20, copies: 0 }
    }])
})

test('recruit relays the daily discount only when it is asked for', async () => {
    const characterService = require('../src/services/characterService').default
    sent.length = 0
    await characterService.recruit('12345678900', 'secret', 'pacte', 1, true)
    await characterService.recruit('12345678900', 'secret', 'pacte', 10, undefined)
    const params = { user: '12345678900', private_key: 'secret', portal: 'pacte' }
    assert.deepEqual(sent, [
        { type: 'recruit', params: { ...params, count: 1, discount: true } },
        { type: 'recruit', params: { ...params, count: 10 } },
    ])
})

test('exchange without a body is left to the engine to refuse', async () => {
    sent.length = 0
    await summonService.exchange('12345678900', 'secret', undefined)
    assert.deepEqual(sent[0].params, { user: '12345678900', private_key: 'secret' })
})

test('a refused exchange comes with the summons up to date, any other refusal with its message', async () => {
    const summonRoute = require('../src/routes/V1/summonRoute').default
    const server: Server = await new Promise(resolve => {
        const s = express().use(express.json()).use('/V1/', summonRoute).listen(0, () => resolve(s))
    })
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1/user/12345678900/summons/exchange/`
    const exchange = () => fetch(url, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ num: 20, copies: 0 })
    })
    const payload = { price: 2000, tokens: 100, summons: { tokens: 100, pity: {}, characters: [] } }
    try {
        for (const status of [402, 404, 409, 410]) {
            answer = { status, message: 'Refused', payload }
            const res = await exchange()
            assert.equal(res.status, status)
            assert.deepEqual(await res.json(), payload)
        }
        answer = { status: 401, message: 'Unauthorized' }
        const res = await exchange()
        assert.equal(res.status, 401)
        assert.equal(await res.text(), 'Unauthorized')
    } finally {
        server.close()
    }
})
