import { Hono } from 'hono'
import type { Config } from './config'
import type { Logger } from './log'
import { requestId } from './middleware/request-id'
import { rateLimit } from './middleware/ratelimit'
import { corsFrom, security } from './middleware/security'
import { health } from './routes/health'
import { snapshot } from './routes/snapshot'
import { status } from './routes/status'
import type { Source } from './types'

export function createApp(config: Config, source: Source, log: Logger) {
  const app = new Hono<{ Variables: { requestId: string } }>()
  app.use('*', requestId())
  app.use('*', async (c, next) => {
    const t = performance.now()
    await next()
    if (c.req.path === '/api/health') return
    // path saja, tanpa query
    log.info('request', {
      id: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round(performance.now() - t),
    })
  })
  app.use('*', security())
  app.use('/api/*', corsFrom(config.allowedOrigins))
  app.route('/api/health', health)
  app.use('/api/*', rateLimit(config.rateLimitPerMin))
  app.route('/api/status', status(config, source))
  app.route('/api/snapshot', snapshot(source))
  app.notFound((c) => c.json({ error: 'not_found' }, 404))
  app.onError((err, c) => {
    log.error('unhandled', { id: c.get('requestId'), name: err.name })
    return c.json({ error: 'internal_error', requestId: c.get('requestId') }, 500)
  })
  return app
}
