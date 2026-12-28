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
const arenaRoute = require('../src/routes/V1/arenaRoute').default

let server: Server
let base: string
before(() => new Promise<void>((resolve) => {
    server = express().use(express.json()).use('/V1/', arenaRoute).listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1/user/12345678900/arena/`
        resolve()
    })
}))
after(() => { server.close() })
beforeEach(() => {
    sent.length = 0
    answer = { status: 200, message: 'OK', payload: { open: true } }
})

const call = (method: string, url: string, body?: object) => fetch(base + url, {
    method, headers: { 'X-PRIVATE-KEY': 'secret', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
})
const user = { user: '12345678900', private_key: 'secret' }
const heroes = [14, 13, 1, 2, 3].map((num) => ({ num, skills: ['poison_1'] }))

test('each route of the arena reaches its request of the engine', async () => {
    await call('GET', '')
    await call('GET', 'opponent/abc.1/')
    await call('POST', 'opponent/abc.1/attack/')
    await call('POST', 'chest/2/open/')
    await call('GET', 'journal/')
    await call('GET', 'ranking/')
    assert.deepEqual(sent, [
        { type: 'getArena', params: user },
        { type: 'getArenaOpponent', params: { ...user, token: 'abc.1' } },
        { type: 'attackArena', params: { ...user, token: 'abc.1' } },
        { type: 'openArenaChest', params: { ...user, chest: 2 } },
        { type: 'getArenaJournal', params: user },
        { type: 'getArenaRanking', params: user }
    ])
})

test('a team is relayed without anything else of the body', async () => {
    const more = { heroes: heroes.map((h) => ({ ...h, strength: 9999 })), user: 'other', power: 1, level: 'hard' }
    await call('POST', 'team/', more)
    await call('POST', 'training/', more)
    assert.deepEqual(sent, [
        { type: 'enrolArenaTeam', params: { ...user, heroes } },
        { type: 'trainArena', params: { ...user, heroes, level: 'hard' } }
    ])
})

test('a body or a chest that makes no sense is left to the engine to refuse', async () => {
    answer = { status: 400, message: 'Bad request' }
    assert.equal((await call('POST', 'team/')).status, 400)
    assert.equal((await call('POST', 'team/', { heroes: 'all' })).status, 400)
    assert.equal((await call('POST', 'training/', { heroes: [null] })).status, 400)
    assert.equal((await call('POST', 'chest/first/open/')).status, 400)
    assert.deepEqual(sent.map((s) => s.params), [user, user, { ...user, heroes: [{}] }, { ...user, chest: null }])
})

test('the refusals of the engine keep their status', async () => {
    for (const status of [401, 403, 404, 409, 410, 429]) {
        answer = { status, message: 'refused' }
        const res = await call('POST', 'opponent/abc.1/attack/')
        assert.equal(res.status, status)
        assert.equal(await res.text(), 'refused')
    }
})
