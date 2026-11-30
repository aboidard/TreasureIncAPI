import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildEnvelope, Producer, send, transportConfig } from '../src/config/engineTransport'

/** Records the commands instead of sending them. */
const recorder = () => {
    const calls: { cmd: string, args: any[] }[] = []
    const producer: Producer = {
        publish: async (...args) => { calls.push({ cmd: 'publish', args }); return 1 },
        xadd: async (...args) => { calls.push({ cmd: 'xadd', args }); return '1-0' },
    }
    return { calls, producer }
}

test('pubsub is the default transport', () => {
    const config = transportConfig({}, 'api-1')
    assert.equal(config.kind, 'pubsub')
    assert.equal(config.instanceReplyChannel, 'message-log-res.api-1')
    assert.equal(config.stream, 'treasure_inc.requests')
    assert.equal(config.maxLen, 100000)
})

test('the transport and the stream are read from the environment', () => {
    const config = transportConfig({ ENGINE_TRANSPORT: 'STREAMS', ENGINE_REQUEST_STREAM: 's', ENGINE_REQUEST_STREAM_MAXLEN: '500' }, 'x')
    assert.equal(config.kind, 'streams')
    assert.equal(config.stream, 's')
    assert.equal(config.maxLen, 500)
    assert.equal(transportConfig({ ENGINE_REQUEST_STREAM_MAXLEN: 'abc' }, 'x').maxLen, 100000)
    assert.throws(() => transportConfig({ ENGINE_TRANSPORT: 'kafka' }, 'x'))
})

test('an envelope carries a unique replyId, the reply channel of the instance and its deadline', () => {
    const config = transportConfig({}, 'api-1')
    const a = buildEnvelope(config, 'recruit', { user: '12345678900' }, 5000, 1000)
    const b = buildEnvelope(config, 'recruit', { user: '12345678900' }, 5000, 1000)
    assert.match(a.replyId, /^[0-9a-f-]{36}$/)
    assert.notEqual(a.replyId, b.replyId)
    assert.equal(a.replyTo, 'message-log-res.api-1')
    assert.equal(a.expiresAt, 6000)
    assert.deepEqual(a.payload, { type: 'recruit', params: { user: '12345678900' } })
})

test('pubsub publishes the envelope on the request channel', async () => {
    const { calls, producer } = recorder()
    const config = transportConfig({}, 'api-1')
    const envelope = buildEnvelope(config, 'getItems', {}, 5000)
    await send(producer, config, envelope)
    assert.deepEqual(calls, [{ cmd: 'publish', args: ['message-log', JSON.stringify(envelope)] }])
})

test('streams adds the envelope to the bounded request stream', async () => {
    const { calls, producer } = recorder()
    const config = transportConfig({ ENGINE_TRANSPORT: 'streams' }, 'api-1')
    const envelope = buildEnvelope(config, 'getItems', {}, 5000)
    await send(producer, config, envelope)
    assert.deepEqual(calls, [{
        cmd: 'xadd',
        args: ['treasure_inc.requests', 'MAXLEN', '~', 100000, '*', 'body', JSON.stringify(envelope)]
    }])
})
