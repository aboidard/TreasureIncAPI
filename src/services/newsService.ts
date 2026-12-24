import logger from '../config/logger'
import { request } from '../config/redis'
import { EngineReply } from './engine'

export interface NewsImage {
    mime: string
    data: Buffer
}

/** An id as the engine makes them: the start of the SHA-256 of the picture, in hexadecimal. */
export const IMAGE_ID = /^[0-9a-f]{32}$/
/** What the API serves, whatever the engine says. */
const MIMES = ['image/png', 'image/jpeg']
/** The pictures served last are kept in memory, up to this many bytes in all (a picture is 600 KB at most). */
export const CACHE_BYTES = 12 * 1024 * 1024

// the least recently served first; the picture of an id never changes
const cache = new Map<string, NewsImage>()
let cached = 0
// the pictures being read, so that many players asking for the same one at once make one request
const pending = new Map<string, Promise<EngineReply & { image?: NewsImage }>>()

const remember = (id: string, image: NewsImage) => {
    if (cache.has(id)) return
    cache.set(id, image)
    cached += image.data.length
    for (const [oldest, old] of cache) {
        if (cached <= CACHE_BYTES) break
        cache.delete(oldest)
        cached -= old.data.length
    }
}

const readImage = async (id: string): Promise<EngineReply & { image?: NewsImage }> => {
    const reply: EngineReply = await request('getNewsImage', { id })
    if (reply.status !== 200) {
        return { status: reply.status ?? 500, message: reply.message ?? 'Engine error' }
    }
    const { mime, data } = reply.payload ?? {}
    if (!MIMES.includes(mime) || typeof data !== 'string') {
        logger.error(`news | image ${id} : unexpected reply of the engine`)
        return { status: 502, message: 'Unexpected image' }
    }
    const image = { mime, data: Buffer.from(data, 'base64') }
    remember(id, image)
    return { status: 200, image }
}

const newsService = {
    getNews: async function (): Promise<EngineReply> {
        return request('getNews')
    },
    /** The picture of this id, from the memory or from the engine: {status, image} or {status, message}. */
    getImage: async function (id: string): Promise<EngineReply & { image?: NewsImage }> {
        if (!IMAGE_ID.test(id)) return { status: 404, message: 'Image not found' }
        const known = cache.get(id)
        if (known) {
            cache.delete(id)
            cache.set(id, known)
            return { status: 200, image: known }
        }
        let reading = pending.get(id)
        if (!reading) {
            reading = readImage(id).finally(() => pending.delete(id))
            pending.set(id, reading)
        }
        return reading
    },
}

export default newsService
