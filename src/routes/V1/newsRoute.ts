import { Router } from 'express';
import logger from '../../config/logger'
import { EngineTimeoutError } from '../../config/redis'
import { respond } from '../../services/engine'
import newsService from '../../services/newsService'

const router = Router();

// the published articles, in their order, written from Maestro: {news: [{code, category ("update", "event" or "tip"),
// title, titleEn, titlePt, summary, summaryEn, summaryPt, image, body, bodyEn, bodyPt, publishedAt}]}; the same for
// every player. A picture (image, or in a body) is "upload:<id>" (see below), an https address or the name of a
// sprite of the client; the English and Portuguese texts are null when there is none
router.get('/news/', (req, res) => {
    logger.info("request get news")
    respond(res, newsService.getNews())
})

// the bytes of a picture sent from Maestro. The id depends on its content: it may be kept for ever
router.get('/news/images/:id', (req, res) => {
    newsService.getImage(req.params.id).then(({ status, message, image }) => {
        if (!image) {
            res.status(status ?? 500).type('text/plain').set('Cache-Control', 'no-store').end(message ?? 'Engine error')
            return
        }
        res.set({
            'Content-Type': image.mime,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'public, max-age=31536000, immutable',
        }).send(image.data)
    }).catch((err) => {
        logger.error(`news image failed: ${err}`)
        res.status(err instanceof EngineTimeoutError ? 504 : 500).type('text/plain').set('Cache-Control', 'no-store').end('Engine error')
    })
})

export default router
