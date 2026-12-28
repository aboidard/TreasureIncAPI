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
const showcaseRoute = require('../src/routes/V1/showcaseRoute').default

let server: Server
let base: string
before(() => new Promise<void>((resolve) => {
    server = express().use(express.json()).use('/V1/', showcaseRoute).listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1/user/12345678900/showcase/`
        resolve()
    })
}))
after(() => { server.close() })
beforeEach(() => {
    sent.length = 0
    answer = { status: 200, message: 'OK', payload: { places: 10, items: {} } }
})

const call = (method: string, url: string, body?: object) => fetch(base + url, {
    method, headers: { 'X-PRIVATE-KEY': 'secret', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body)
})
const user = { user: '12345678900', private_key: 'secret' }

test('each route of the showcase reaches its request of the engine', async () => {
    const list = await call('GET', '')
    assert.deepEqual(await list.json(), { places: 10, items: {} })
    await call('POST', '3/expose/', { itemId: 4521 })
    await call('POST', '3/remove/')
    assert.deepEqual(sent, [
        { type: 'getShowcase', params: user },
        { type: 'exposeItem', params: { ...user, place: 3, item: 4521 } },
        { type: 'removeExposedItem', params: { ...user, place: 3 } }
    ])
})

test('the refusals of the engine keep their status', async () => {
    for (const status of [400, 401, 404, 422]) {
        answer = { status, message: 'refused' }
        const res = await call('POST', '3/expose/', { itemId: 1 })
        assert.equal(res.status, status)
        assert.equal(await res.text(), 'refused')
    }
})

test('an engine that does not know the showcase is an error, not a crash', async () => {
    answer = { error: 'unknown type' }
    assert.ok((await call('GET', '')).status >= 400)
})

test('the private key is never logged', async () => {
    const written: string[] = []
    const write = process.stdout.write
    process.stdout.write = ((chunk: any) => { written.push(String(chunk)); return true }) as any
    try {
        await call('POST', '3/expose/', { itemId: 4521 })
        await call('POST', '3/remove/')
    } finally {
        process.stdout.write = write
    }
    assert.ok(!written.join('').includes('secret'))
})
