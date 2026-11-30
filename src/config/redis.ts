const Redis = require('ioredis');
import { buildEnvelope, send, transportConfig } from './engineTransport';
import logger from './logger';
import * as dotenv from 'dotenv';

// loading conf
dotenv.config({ quiet: true });

// pubsub (default) or streams: ENGINE_TRANSPORT, see engineTransport.ts
const transport = transportConfig()

// pending requests, by replyId; an entry is removed on reply or timeout
const callbacks: Record<string, (payload: any) => void> = {};
const redisConf = {
    port: process.env.REDIS_PORT,
    host: process.env.REDIS_HOST,
    password: process.env.REDIS_PASSWORD,
    // ioredis 6 speaks RESP3 by default: keep the RESP2 protocol of ioredis 5 for the pub/sub with the engine
    protocol: 2
};
const consumer = new Redis(redisConf);
const producer = new Redis(redisConf);

const subscribe = function (...channels: string[]) {
    console.log("Subscribing to channels :", channels.join(", "));
    consumer.subscribe(...channels, (err, count) => {
        if (err) {
            console.error("Failed to subscribe: %s", err.message);
        } else {
            console.log(
                `Subscribed successfully! This client is currently subscribed to ${count} channels.`
            );
        }
    });
}

export const consume = async () => {
    consumer.on('message', async (channel, message) => {
        try {
            logger.info(`message recieved ${message}`)
            const result = JSON.parse(message)
            const callback = callbacks[result.replyId]
            try {
                if (!callback) {
                    logger.error(`consume : no callback for message ${result.replyId}`)
                    return
                }
                callback(result.payload)
            } catch (err) {
                logger.error(`consume : could not read message ${err}`)
                callback({ status: 500, message: `could not read message : ${err}` })
            }
        } catch (err) {
            console.error(`could not read message ${err}`)
        }
    });

    consumer.on("error", function (err) {
        console.log("Error " + err);
    });

    consumer.on("end", function () {
        console.log("Redis connection ended");
    });

    consumer.on("connect", function () {
        console.log("Redis connected");
        // the reply channel of this instance (requests with replyTo), and the shared one (older engines)
        subscribe(transport.instanceReplyChannel, transport.replyChannel);
    });

    consumer.on("reconnecting", function () {
        console.log("Redis reconnecting");
    });
}

export class EngineTimeoutError extends Error {
    constructor(type: string, timeoutMs: number) {
        super(`engine did not answer "${type}" within ${timeoutMs} ms`);
    }
}

/** Reads a Redis string key (null when absent). Uses the producer: the consumer connection is in subscriber mode. */
export const getValue = (key: string): Promise<string | null> => producer.get(key)

/**
 * Sends a request to the engine and resolves with its reply payload ({status, message, payload}, or {error}).
 * Rejects with EngineTimeoutError when the engine does not answer in time.
 */
export const request = (type: string, params: object = {}, timeoutMs = 5000): Promise<any> =>
    new Promise((resolve, reject) => {
        const envelope = buildEnvelope(transport, type, params, timeoutMs)
        const replyId = envelope.replyId
        const done = () => {
            clearTimeout(timer)
            delete callbacks[replyId]
        }
        const timer = setTimeout(() => {
            done()
            logger.error(`no reply for ${replyId} | ${type}`)
            reject(new EngineTimeoutError(type, timeoutMs))
        }, timeoutMs)
        callbacks[replyId] = (payload) => {
            done()
            resolve(payload)
        }
        send(producer, transport, envelope)
            .then(() => logger.info(`message sent ${replyId} | ${type} | ${transport.kind}`))
            .catch((err) => {
                done()
                logger.error(`could not write message ${err}`)
                reject(err)
            })
    })
