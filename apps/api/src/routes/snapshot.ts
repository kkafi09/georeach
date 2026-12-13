import { Hono } from 'hono'
import type { Source } from '../types'

// nilai header harus ascii
const ascii = (s: string) => s.replace(/[—–]/g, '-').replace(/[^\x20-\x7e]/g, '')

export const snapshot = (source: Source) =>
  new Hono().get('/', async (c) => {
    const r = await source.getSnapshot()
    const age = Math.max(0, Math.round((Date.now() - Date.parse(r.fetchedAt)) / 1000))
    c.header('X-Data-Source', ascii(r.source))
    c.header('X-Data-Freshness', r.freshness)
    c.header('X-Data-Age', String(Number.isFinite(age) ? age : 0))
    c.header('Cache-Control', 'public, max-age=60')
    return c.json({ ...r.snapshot, source: r.source, freshness: r.freshness, sources: r.sections })
  })
