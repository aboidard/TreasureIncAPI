import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { AddressInfo } from 'node:net'
import express from 'express'

// Redis is replaced by a stub that answers these settings
let stored: string | null = null
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        EngineTimeoutError: class extends Error { },
        request: async () => { throw new Error('engine stopped') },
        getValue: async () => stored
    }
} as any
/* eslint-disable @typescript-eslint/no-var-requires */
const { healthcheck } = require('../src/services/healthcheck')
const { respond } = require('../src/services/engine')
/* eslint-enable @typescript-eslint/no-var-requires */

const reasons = { reason: 'Mise à jour', reasonEn: 'Update', reasonPt: 'Atualização' }
let server: any
let engineReply: any

before(() => {
    const app = express()
    app.get('/', (_req, res) => respond(res, Promise.resolve(engineReply)))
    server = app.listen(0)
})
after(() => server.close())

const url = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}/`

test('the healthcheck gives the reason of the maintenance in every language', async () => {
    stored = JSON.stringify({ maintenance: { enabled: true, ...reasons, start: null, end: null } })
    const [, body] = await healthcheck('1.9.0')
    assert.deepEqual(body.maintenance, { status: 'on', ...reasons, start: null, end: null })
})

test('without translations, or without a maintenance: null', async () => {
    stored = JSON.stringify({ maintenance: { enabled: true, reason: 'Mise à jour' } })
    let [, body] = await healthcheck('1.9.0')
    assert.equal(body.maintenance.reasonPt, null)
    stored = JSON.stringify({ maintenance: { enabled: false, ...reasons } });
    [, body] = await healthcheck('1.9.0')
    assert.equal(body.maintenance.reasonPt, null)
})

test('the 503 of the engine keeps the reasons', async () => {
    engineReply = { status: 503, message: 'Mise à jour', payload: { maintenance: { ...reasons, start: null, end: null } } }
    const res = await fetch(url())
    assert.equal(res.status, 503)
    const body: any = await res.json()
    assert.equal(body.maintenance.reasonEn, 'Update')
    assert.equal(body.maintenance.reasonPt, 'Atualização')
})
