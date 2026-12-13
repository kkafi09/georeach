import { Hono } from 'hono'
import type { Config } from '../config'
import type { Source } from '../types'

export const status = (config: Config, source: Source) =>
  new Hono().get('/', (c) => {
    const s = source.status()
    c.header('Cache-Control', 'no-store')
    return c.json({
      ok: true,
      mode: config.mode,
      requestedMode: config.requestedMode,
      freshness: s.freshness,
      source: s.source,
      cacheAgeSec: s.cacheAgeSec,
      quota: s.quota,
      tokenState: s.tokenState,
      tokenExpiresAt: s.tokenExpiresAt,
      version: config.version,
    })
  })
