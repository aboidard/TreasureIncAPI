import { test, after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { AddressInfo } from 'node:net'
import { Server } from 'node:http'
import express from 'express'

// the engine is replaced by a stub that records what is sent to it: no Redis is needed
const sent: { type: string, params: any }[] = []
let answer: any
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        request: async (type: string, params: object) => {
            sent.push({ type, params: JSON.parse(JSON.stringify(params)) })
            return answer
        },
        EngineTimeoutError: class extends Error { }
    }
} as any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const journalRoute = require('../src/routes/V1/journalRoute').default

let server: Server
let base: string
before(() => new Promise<void>((resolve) => {
    server = express().use(express.json()).use('/V1/', journalRoute).listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1/user/12345678900/journals/`
        resolve()
    })
}))
after(() => { server.close() })
beforeEach(() => {
    sent.length = 0
    answer = { status: 200, message: 'OK', payload: { journals: [] } }
})

const call = (method: string, url: string) => fetch(base + url, { method, headers: { 'X-PRIVATE-KEY': 'secret' } })
const user = { user: '12345678900', private_key: 'secret' }

test('each route of the journals reaches its request of the engine', async () => {
    const list = await call('GET', '')
    assert.deepEqual(await list.json(), { journals: [] })
    await call('POST', 'tutorial/steps/mine/claim/')
    await call('POST', 'tutorial/presented/')
    assert.deepEqual(sent, [
        { type: 'getJournals', params: user },
        { type: 'claimJournalStep', params: { ...user, journal: 'tutorial', step: 'mine' } },
        { type: 'presentJournal', params: { ...user, journal: 'tutorial' } }
    ])
})

test('the refusals of the engine keep their status', async () => {
    for (const status of [400, 401, 404, 409]) {
        answer = { status, message: 'refused' }
        const res = await call('POST', 'tutorial/steps/mine/claim/')
        assert.equal(res.status, status)
        assert.equal(await res.text(), 'refused')
    }
})

test('an engine that does not know the journals is an error, not a crash', async () => {
    answer = { error: 'unknown type' }
    assert.ok((await call('GET', '')).status >= 400)
})
