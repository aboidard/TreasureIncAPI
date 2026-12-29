import { test, after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { AddressInfo } from 'node:net'
import { Server } from 'node:http'
import express from 'express'

// the engine is replaced by a stub that records what is sent to it: no Redis is needed
const sent: { type: string, params: any }[] = []
let answer: any
const state = { map: 0, location: 'mordak', stamps: 2, available: true, resetIn: 60, won: null, lots: [], wheel: [] }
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
const stampRoute = require('../src/routes/V1/stampRoute').default

let server: Server
let base: string
before(() => new Promise<void>((resolve) => {
    server = express().use(express.json()).use('/V1/', stampRoute).listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1/user/12345678900/stamps/`
        resolve()
    })
}))
after(() => { server.close() })
beforeEach(() => {
    sent.length = 0
    answer = { status: 200, message: 'OK', payload: state }
})

const call = (method: string, url: string, body?: object) => fetch(base + url, {
    method, headers: { 'X-PRIVATE-KEY': 'secret', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body)
})
const user = { user: '12345678900', private_key: 'secret' }

test('each route of the stamps reaches its request of the engine', async () => {
    assert.deepEqual(await (await call('GET', '')).json(), state)
    const res = await call('POST', 'claim/', { map: 0, stamp: 3 })
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), state)
    await call('POST', 'claim/')
    assert.deepEqual(sent, [
        { type: 'getStamps', params: user },
        { type: 'claimStamp', params: { ...user, map: 0, stamp: 3 } },
        { type: 'claimStamp', params: user }
    ])
})

test('an outdated stamp is refused with the path of today', async () => {
    answer = { status: 409, message: 'Already stamped today', payload: { ...state, available: false } }
    const res = await call('POST', 'claim/', { map: 0, stamp: 3 })
    assert.equal(res.status, 409)
    assert.deepEqual(await res.json(), { ...state, available: false })
})

test('the other refusals of the engine keep their status', async () => {
    for (const status of [400, 401]) {
        answer = { status, message: 'refused' }
        for (const res of [await call('GET', ''), await call('POST', 'claim/', { map: 0, stamp: 1 })]) {
            assert.equal(res.status, status)
            assert.equal(await res.text(), 'refused')
        }
    }
})

test('an engine that does not know the stamps is an error, not a crash', async () => {
    answer = { error: 'unknown type' }
    assert.ok((await call('GET', '')).status >= 400)
    assert.ok((await call('POST', 'claim/', { map: 0, stamp: 1 })).status >= 400)
})

test('the private key is never logged', async () => {
    const written: string[] = []
    const write = process.stdout.write
    process.stdout.write = ((chunk: any) => { written.push(String(chunk)); return true }) as any
    try {
        await call('GET', '')
        await call('POST', 'claim/', { map: 0, stamp: 3 })
    } finally {
        process.stdout.write = write
    }
    assert.ok(!written.join('').includes('secret'))
})
