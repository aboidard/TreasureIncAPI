import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeReply, mask, maskedContent, MASK } from '../src/config/logRedaction'

const PRIVATE_KEY = 'Ab3dEfGh1jKlMn0pQrStUvWxYz0123'

// the reply of the engine to createUser: the only time the private key travels back
const createUserReply = JSON.stringify({
    replyId: 'k2j4h5g6f7',
    payload: {
        status: 201, message: 'Created',
        payload: { user: { id: 7, public_key: '12345678900', private_key: PRIVATE_KEY, money: 10000, gems: 0 } }
    }
})

test('describeReply gives the replyId, the status and the size, never the content', () => {
    const line = describeReply(createUserReply)
    assert.equal(line, `replyId=k2j4h5g6f7 status=201 bytes=${Buffer.byteLength(createUserReply)}`)
    assert.ok(!line.includes(PRIVATE_KEY))
})

test('describeReply reports an engine error without its content', () => {
    const line = describeReply(JSON.stringify({ replyId: 'abc', payload: { error: 'boom ' + PRIVATE_KEY } }))
    assert.match(line, /^replyId=abc status=error bytes=\d+$/)
})

test('describeReply does not quote a message that is not JSON', () => {
    const line = describeReply(`{"replyId":"abc","private_key":"${PRIVATE_KEY}"`)
    assert.match(line, /^malformed reply bytes=\d+$/)
    assert.ok(!line.includes(PRIVATE_KEY))
})

test('mask hides the sensitive fields at any depth and in arrays', () => {
    const masked = mask({
        replyId: 'abc',
        payload: {
            type: 'login',
            params: { user: '12345678900', private_key: PRIVATE_KEY, privateKey: PRIVATE_KEY, 'X-PRIVATE-KEY': PRIVATE_KEY },
            list: [{ token: 't', password: 'p', id: 1 }]
        }
    })
    assert.deepEqual(masked, {
        replyId: 'abc',
        payload: {
            type: 'login',
            params: { user: '12345678900', private_key: MASK, privateKey: MASK, 'X-PRIVATE-KEY': MASK },
            list: [{ token: MASK, password: MASK, id: 1 }]
        }
    })
})

test('the bytes of a picture are not logged', () => {
    const line = maskedContent(JSON.stringify({ replyId: 'abc', payload: { status: 200, payload: { mime: 'image/png', data: 'iVBORw0KGgo=' } } }))
    assert.ok(!line.includes('iVBOR'))
    assert.equal(JSON.parse(line).payload.payload.data, '(12 characters)')
})

test('maskedContent keeps the reply readable without the private key', () => {
    const content = maskedContent(createUserReply)
    assert.ok(!content.includes(PRIVATE_KEY))
    assert.equal(JSON.parse(content).payload.payload.user.public_key, '12345678900')
    assert.equal(maskedContent('not json ' + PRIVATE_KEY), '(not JSON)')
})
