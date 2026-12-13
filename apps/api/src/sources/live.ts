import { MAGMA_LABEL, normalize } from '../normalize'
import type { Logger } from '../log'
import type { Source, SourceResult } from '../types'
import { MagmaError, type MagmaClient } from '../magma/client'

export type LiveOptions = {
  client: Pick<MagmaClient, 'get' | 'tokenState' | 'quota'>
  fallback: Source
  ttlMs: number
  now?: () => number
  retryAfterFailMs?: number
  log?: Logger
}

export function liveSource(o: LiveOptions): Source & { refresh(): Promise<SourceResult> } {
  const now = o.now ?? (() => Date.now())
  const failGap = o.retryAfterFailMs ?? 60_000
  let cache: { result: SourceResult; at: number } | undefined
  let inflight: Promise<SourceResult> | undefined
  let failedAt = -Infinity
  let last: SourceResult | undefined

  async function fetchLive(): Promise<SourceResult> {
    const volcanoList = await o.client.get('/api/v2/volcano/list')
    const volcanoStatus = await o.client.get('/api/v2/volcano/list/status')
    const vars = await o.client.get('/api/v2/volcano/var')
    const fetchedAt = new Date(now()).toISOString()
    const n = normalize({ manifest: { source: MAGMA_LABEL, fetchedAt }, volcanoList, volcanoStatus, var: vars })
    if (!n) throw new MagmaError('invalid')
    const result: SourceResult = { ...n, freshness: 'live' }
    cache = { result, at: now() }
    return result
  }

  // satu-satunya jalur cadangan: live -> cache -> replay
  async function withFallback(): Promise<SourceResult> {
    if (cache && now() - cache.at < o.ttlMs) return { ...cache.result, freshness: 'cache' }
    if (now() - failedAt >= failGap) {
      try {
        return await (inflight ??= fetchLive().finally(() => (inflight = undefined)))
      } catch (e) {
        failedAt = now()
        o.log?.warn('pengambilan live gagal', { code: e instanceof MagmaError ? e.code : 'unknown' })
      }
    }
    if (cache) return { ...cache.result, freshness: 'stale' }
    return o.fallback.getSnapshot()
  }

  return {
    refresh: fetchLive,
    async getSnapshot() {
      last = await withFallback()
      return last
    },
    status() {
      const t = o.client.tokenState()
      return {
        freshness: last?.freshness ?? null,
        cacheAgeSec: cache ? Math.round((now() - cache.at) / 1000) : null,
        quota: o.client.quota.left(),
        tokenState: t.state,
        tokenExpiresAt: t.expiresAt,
        source: last?.source ?? null,
      }
    },
  }
}
