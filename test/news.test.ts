import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { AddressInfo } from 'node:net'
import express from 'express'

// the engine is replaced by a stub: no Redis is needed
const sent: { type: string, params: any }[] = []
let images: Record<string, any> = {}
const redisModule = require.resolve(path.join(__dirname, '../src/config/redis'))
require.cache[redisModule] = {
    id: redisModule, filename: redisModule, loaded: true,
    exports: {
        EngineTimeoutError: class extends Error { },
        request: async (type: string, params: any) => {
            sent.push({ type, params })
            if (type === 'getNews') return { status: 200, message: 'OK', payload: { news: [{ code: 'a', title: 'Titre', titleEn: null, titlePt: 'Título' }] } }
            await new Promise((r) => setTimeout(r, 5))
            const image = images[params.id]
            if (image === 'error') return { error: 'secret detail' }
            return image ? { status: 200, message: 'OK', payload: { id: params.id, ...image } } : { status: 404, message: 'Image not found' }
        }
    }
} as any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const newsRoute = require('../src/routes/V1/newsRoute').default
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { CACHE_BYTES } = require('../src/services/newsService')

const id = (n: number) => n.toString(16).padStart(32, '0')
const app = express().use('/V1/', newsRoute)
let server: any
let base = ''
before(() => new Promise<void>((done) => {
    server = app.listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/V1`
        done()
    })
}))
after(() => server.close())

test('the articles are relayed as the engine gives them', async () => {
    const res = await fetch(`${base}/news`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { news: [{ code: 'a', title: 'Titre', titleEn: null, titlePt: 'Título' }] })
})

test('a picture is served as bytes, once read from the engine', async () => {
    images = { [id(1)]: { mime: 'image/png', data: Buffer.from([1, 2, 3]).toString('base64') } }
    sent.length = 0
    const all = await Promise.all([1, 2, 3].map(() => fetch(`${base}/news/images/${id(1)}`)))
    const res = all[0]
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type'), 'image/png')
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.match(res.headers.get('cache-control')!, /max-age=31536000/)
    assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [1, 2, 3])
    await fetch(`${base}/news/images/${id(1)}`)
    assert.equal(sent.length, 1)
})

test('an unknown picture is a 404 that is not kept', async () => {
    const res = await fetch(`${base}/news/images/${id(2)}`)
    assert.equal(res.status, 404)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    images[id(2)] = { mime: 'image/jpeg', data: 'AAAA' }
    assert.equal((await fetch(`${base}/news/images/${id(2)}`)).status, 200)
})

test('a wrong id does not reach the engine', async () => {
    sent.length = 0
    for (const wrong of ['x', '..%2Fsettings', id(1).toUpperCase() + 'A']) {
        assert.equal((await fetch(`${base}/news/images/${wrong}`)).status, 404)
    }
    assert.equal(sent.length, 0)
})

test('only a PNG or a JPEG is served, and an error of the engine is not told', async () => {
    images[id(3)] = { mime: 'text/html', data: 'AAAA' }
    images[id(4)] = 'error'
    assert.equal((await fetch(`${base}/news/images/${id(3)}`)).status, 502)
    const res = await fetch(`${base}/news/images/${id(4)}`)
    assert.equal(res.status, 500)
    assert.equal(await res.text(), 'Engine error')
})

test('the memory is bounded: the pictures served long ago are read again', async () => {
    const big = Buffer.alloc(600 * 1024, 1).toString('base64')
    const count = Math.ceil(CACHE_BYTES / (600 * 1024)) + 1
    for (let n = 100; n < 100 + count; n++) {
        images[id(n)] = { mime: 'image/png', data: big }
        await (await fetch(`${base}/news/images/${id(n)}`)).arrayBuffer()
    }
    sent.length = 0
    await (await fetch(`${base}/news/images/${id(100 + count - 1)}`)).arrayBuffer()
    assert.equal(sent.length, 0)
    await (await fetch(`${base}/news/images/${id(100)}`)).arrayBuffer()
    assert.equal(sent.length, 1)
})
