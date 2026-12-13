import { describe, expect, test } from 'bun:test'
import { createApp } from '../src/app'
import { createLogger } from '../src/log'
import { MagmaClient } from '../src/magma/client'
import { memoryStore } from '../src/magma/token-store'
import { MAGMA_LABEL, SIM_LABEL } from '../src/normalize'
import { createSource } from '../src/sources'
import { liveSource } from '../src/sources/live'
import { mockSource } from '../src/sources/mock'
import { snapshotSchema } from './contract'
import { APP_ID, APP_SECRET, config, fakeClock, fakeMagma, TOKEN } from './helpers'

const ORIGIN = 'https://georeach.example'
const SECRET_RE = /secret|bearer|app_id/i

function build(env: Record<string, string>) {
  const lines: string[] = []
  const cfg = config(env)
  const log = createLogger(() => [], (l) => lines.push(l))
  const { source } = createSource(cfg, log)
  return { app: createApp(cfg, source, log), lines, cfg }
}

describe('api', () => {
  for (const mode of ['mock', 'replay'] as const) {
    test(`/api/snapshot dan /api/status mode ${mode} tanpa jaringan`, async () => {
      const { app } = build({ DATA_MODE: mode })
      const res = await app.request('/api/snapshot')
      expect(res.status).toBe(200)
      const body = (await res.json()) as any
      expect(snapshotSchema.safeParse(body).success).toBe(true)
      expect(res.headers.get('x-data-freshness')).toBe(mode)
      expect(res.headers.get('x-data-source')).toBeTruthy()
      expect(Number(res.headers.get('x-data-age'))).toBeGreaterThanOrEqual(0)
      expect(body.sources.analysis).toBe(SIM_LABEL)
      if (mode === 'mock') expect(body.source).toBe(SIM_LABEL)
      if (body.source === SIM_LABEL) expect(res.headers.get('x-data-source')).toMatch(/simulasi/)
      const st = (await (await app.request('/api/status')).json()) as any
      expect(st).toMatchObject({ ok: true, mode, tokenState: 'none', quota: null })
      expect(typeof st.version).toBe('string')
    })
  }

  test('replay dengan folder kosong memakai data simulasi', async () => {
    const { app } = build({ DATA_MODE: 'replay', SNAPSHOT_DIR: '/tidak/ada' })
    const body = (await (await app.request('/api/snapshot')).json()) as any
    expect(body.source).toBe(SIM_LABEL)
    expect(JSON.stringify(body.sources)).not.toMatch(/magma/i)
  })

  test('MAGMA_MODE diterima sebagai alias', () => {
    expect(config({ MAGMA_MODE: 'mock' }).mode).toBe('mock')
    expect(config({}).mode).toBe('replay')
  })

  test('live tanpa kredensial atau TOKEN_STORE_PATH jatuh ke replay', async () => {
    const a = config({ DATA_MODE: 'live' })
    expect(a.mode).toBe('replay')
    expect(a.warnings.join(' ')).not.toMatch(SECRET_RE)
    expect(config({ DATA_MODE: 'live', MAGMA_APP_ID: APP_ID, MAGMA_APP_SECRET: APP_SECRET }).mode).toBe('replay')
    const ok = config({ DATA_MODE: 'live', MAGMA_APP_ID: APP_ID, MAGMA_APP_SECRET: APP_SECRET, TOKEN_STORE_PATH: '/data/token.json' })
    expect(ok.mode).toBe('live')
    const { app } = build({ DATA_MODE: 'live' })
    expect(((await (await app.request('/api/status')).json()) as any).mode).toBe('replay')
  })

  test('konfigurasi menolak wildcard cors dan mode tidak dikenal', () => {
    expect(() => config({ ALLOWED_ORIGINS: '*' })).toThrow()
    expect(() => config({ DATA_MODE: 'prod' })).toThrow()
  })

  test('header keamanan dan request id', async () => {
    const { app } = build({ DATA_MODE: 'mock' })
    const res = await app.request('/api/health')
    expect(await res.json()).toEqual({ ok: true })
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'")
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
    expect(res.headers.get('strict-transport-security')).toContain('max-age')
    expect(res.headers.get('x-request-id')).toMatch(/^[\w-]{8,}$/)
    expect(res.headers.get('x-powered-by')).toBeNull()
  })

  test('cors hanya untuk origin yang diizinkan', async () => {
    const { app } = build({ DATA_MODE: 'mock' })
    const ok = await app.request('/api/snapshot', { headers: { Origin: ORIGIN } })
    expect(ok.headers.get('access-control-allow-origin')).toBe(ORIGIN)
    const bad = await app.request('/api/snapshot', { headers: { Origin: 'https://jahat.example' } })
    expect(bad.headers.get('access-control-allow-origin')).toBeNull()
  })

  test('rate limit per ip dan 404 json', async () => {
    const { app } = build({ DATA_MODE: 'mock', RATE_LIMIT_PER_MIN: '2' })
    const h = { 'X-Forwarded-For': '203.0.113.9' }
    expect((await app.request('/api/status', { headers: h })).status).toBe(200)
    expect((await app.request('/api/status', { headers: h })).status).toBe(200)
    const r = await app.request('/api/status', { headers: h })
    expect(r.status).toBe(429)
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0)
    // ip lain dan nilai palsu di kiri tidak berbagi ember yang sama
    expect((await app.request('/api/status', { headers: { 'X-Forwarded-For': '1.2.3.4, 198.51.100.7, 10.0.0.2' } })).status).toBe(200)
    expect((await app.request('/api/status', { headers: { 'X-Forwarded-For': '9.9.9.9, 203.0.113.9' } })).status).toBe(429)
    expect((await app.request('/api/health', { headers: h })).status).toBe(200)
    const nf = await app.request('/api/rahasia')
    expect(nf.status).toBe(404)
    expect(await nf.json()).toEqual({ error: 'not_found' })
    expect((await app.request('/api/snapshot', { method: 'POST' })).status).toBe(404)
  })

  test('galat tak terduga tidak membocorkan detail', async () => {
    const lines: string[] = []
    const log = createLogger(() => [APP_SECRET], (l) => lines.push(l))
    const broken = { ...mockSource(), getSnapshot: async () => { throw new Error('gagal ' + APP_SECRET) } }
    const app = createApp(config({ DATA_MODE: 'mock' }), broken, log)
    const res = await app.request('/api/snapshot')
    expect(res.status).toBe(500)
    const text = await res.text()
    expect(text).not.toContain(APP_SECRET)
    expect(JSON.parse(text).requestId).toBeTruthy()
    expect(lines.join('\n')).not.toContain(APP_SECRET)
  })

  test('mode live dengan klien tiruan: tidak ada rahasia di log maupun respons', async () => {
    const m = fakeMagma()
    const clock = fakeClock()
    const client = new MagmaClient({ baseUrl: 'https://magma.test/data', appId: APP_ID, appSecret: APP_SECRET, store: memoryStore(), fetch: m.fetch, clock })
    const lines: string[] = []
    const log = createLogger(() => client.secrets(), (l) => lines.push(l))
    const cfg = { ...config({ DATA_MODE: 'mock' }), mode: 'live' as const }
    const src = liveSource({ client, fallback: mockSource(), ttlMs: 600_000, now: clock.now, log })
    const app = createApp(cfg, src, log)
    const snap = await app.request('/api/snapshot')
    const body = await snap.text()
    expect(snap.headers.get('x-data-freshness')).toBe('live')
    expect(JSON.parse(body).source).toBe(MAGMA_LABEL)
    const st = await (await app.request('/api/status')).text()
    expect(JSON.parse(st)).toMatchObject({ mode: 'live', tokenState: 'stored', freshness: 'live' })
    expect(JSON.parse(st).quota.minuteLeft).toBe(57)
    const headers = JSON.stringify([...snap.headers.entries()])
    for (const text of [body, st, headers, lines.join('\n')]) {
      expect(text).not.toContain(TOKEN)
      expect(text).not.toContain(APP_ID)
      expect(text).not.toContain(APP_SECRET)
      expect(text).not.toMatch(SECRET_RE)
    }
  })
})
