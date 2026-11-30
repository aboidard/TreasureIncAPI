import { randomUUID } from 'crypto'
import { hostname } from 'os'

/**
 * How the requests reach the engine (see docs/redis-streams.md in TreasureIncENGINE_rebirth):
 * - "pubsub" (default): PUBLISH on the request channel; every engine instance receives every request;
 * - "streams": XADD on the request stream, read by the consumer group of the engine (one instance per request).
 * In both modes the request names the reply channel of this API instance (replyTo): the engine answers there, or on
 * the shared reply channel when it is older than replyTo.
 */
export type TransportKind = 'pubsub' | 'streams'

export interface TransportConfig {
    kind: TransportKind
    requestChannel: string
    replyChannel: string
    stream: string
    /** Approximate bound of the stream (XADD MAXLEN ~). */
    maxLen: number
    /** The reply channel of this instance: `<replyChannel>.<instance id>`. */
    instanceReplyChannel: string
}

/** The commands of an ioredis client this module uses. */
export interface Producer {
    publish(channel: string, message: string): Promise<number>
    xadd(key: string, ...args: (string | number)[]): Promise<string | null>
}

export interface Envelope {
    replyId: string
    replyTo: string
    /** Epoch ms after which the engine must not run the request: nobody waits for its reply any more. */
    expiresAt: number
    payload: { type: string, params: object }
}

export const transportConfig = (env: NodeJS.ProcessEnv = process.env, instanceId = defaultInstanceId()): TransportConfig => {
    const replyChannel = 'message-log-res'
    const kind = (env.ENGINE_TRANSPORT ?? 'pubsub').toLowerCase()
    if (kind !== 'pubsub' && kind !== 'streams') {
        throw new Error(`ENGINE_TRANSPORT must be pubsub or streams, not "${env.ENGINE_TRANSPORT}"`)
    }
    const maxLen = Number(env.ENGINE_REQUEST_STREAM_MAXLEN ?? 100000)
    return {
        kind,
        requestChannel: 'message-log',
        replyChannel,
        stream: env.ENGINE_REQUEST_STREAM ?? 'treasure_inc.requests',
        maxLen: Number.isInteger(maxLen) && maxLen > 0 ? maxLen : 100000,
        instanceReplyChannel: `${replyChannel}.${instanceId}`,
    }
}

/** Host name (the pod name in Kubernetes) and a random suffix: unique even when two processes share a host. */
const defaultInstanceId = () => `api-${hostname()}-${randomUUID().slice(0, 8)}`

/**
 * A request envelope. replyId is a UUID: the engine uses it as the idempotency key of the request, so it must never
 * be reused.
 */
export const buildEnvelope = (config: TransportConfig, type: string, params: object, timeoutMs: number,
                              now = Date.now()): Envelope => ({
    replyId: randomUUID(),
    replyTo: config.instanceReplyChannel,
    expiresAt: now + timeoutMs,
    payload: { type, params },
})

/** Sends a request to the engine with the configured transport. */
export const send = (producer: Producer, config: TransportConfig, envelope: Envelope): Promise<unknown> => {
    const json = JSON.stringify(envelope)
    if (config.kind === 'streams') {
        return producer.xadd(config.stream, 'MAXLEN', '~', config.maxLen, '*', 'body', json)
    }
    return producer.publish(config.requestChannel, json)
}
