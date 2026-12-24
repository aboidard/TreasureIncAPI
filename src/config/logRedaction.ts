/**
 * What may be written in the logs about the messages exchanged with the engine.
 *
 * A message carries credentials: the requests hold the private key of the player (`private_key`) and the reply to
 * `createUser` holds the private key of the new player. The logs therefore never get a raw message: only a summary
 * (replyId, type, status, size) or a copy with the sensitive fields masked.
 */

/** Keys whose value is masked, whatever their case and wherever they are in the message. */
const SENSITIVE_KEY = /private[_-]?key|password|secret|token|authorization/i

export const MASK = '***'

/** A copy of `value` where every field with a sensitive name is replaced by {@link MASK}. */
export const mask = (value: any): any => {
    if (Array.isArray(value)) return value.map(mask)
    if (value !== null && typeof value === 'object') {
        const copy: Record<string, any> = {}
        for (const [key, v] of Object.entries(value)) {
            copy[key] = SENSITIVE_KEY.test(key) ? MASK
                // the bytes of a picture of the news, in base64
                : key === 'data' && typeof v === 'string' ? `(${v.length} characters)` : mask(v)
        }
        return copy
    }
    return value
}

/** Size in bytes of a message as received from Redis. */
const size = (message: string): number => Buffer.byteLength(message, 'utf8')

/**
 * One log line about a reply of the engine: `replyId=... status=... bytes=...`, never its content.
 * A message that is not JSON is described by its size only (a parse error could quote a piece of it).
 */
export const describeReply = (message: string): string => {
    let parsed: any
    try {
        parsed = JSON.parse(message)
    } catch {
        return `malformed reply bytes=${size(message)}`
    }
    const replyId = typeof parsed?.replyId === 'string' ? parsed.replyId : 'n/a'
    const payload = parsed?.payload
    const status = payload?.status ?? (payload?.error !== undefined ? 'error' : 'n/a')
    return `replyId=${replyId} status=${status} bytes=${size(message)}`
}

/** Content of a message for a debug log line: JSON with the sensitive fields masked, or nothing if it is not JSON. */
export const maskedContent = (message: string): string => {
    try {
        return JSON.stringify(mask(JSON.parse(message)))
    } catch {
        return '(not JSON)'
    }
}
