import { describe, expect, test } from 'bun:test'
import { createLogger } from '../src/log'
import { MagmaClient } from '../src/magma/client'
import { memoryStore } from '../src/magma/token-store'
import { MAGMA_LABEL, SIM_LABEL } from '../src/normalize'
import { liveSource } from '../src/sources/live'
import { mockSource } from '../src/sources/mock'
import { APP_ID, APP_SECRET, fakeClock, fakeMagma, REKOM, TOKEN } from './helpers'

function setup(m = fakeMagma(), store = memoryStore()) {
  const clock = fakeClock()
  const lines: string[] = []
  const client = new MagmaClient({ baseUrl: 'https://magma.test/data', appId: APP_ID, appSecret: APP_SECRET, store, fetch: m.fetch, clock })
  const log = createLogger(() => client.secrets(), (l) => lines.push(l))
  const src = liveSource({ client, fallback: mockSource(), ttlMs: 600_000, now: clock.now, log })
  return { m, clock, client, src, lines }
}

describe('sumber live', () => {
  test('ambil live lalu cache sampai ttl habis', async () => {
    const { m, clock, src } = setup()
    const a = await src.getSnapshot()
    expect(a.freshness).toBe('live')
    expect(a.source).toBe(MAGMA_LABEL)
    expect(a.snapshot.reports.data[0].laporan_terakhir.rekomendasi).toBe(REKOM)
    const n = m.calls.length
    clock.t += 420_000
    expect((await src.getSnapshot()).freshness).toBe('cache')
    expect(m.calls.length).toBe(n)
    clock.t += 301_000
    expect((await src.getSnapshot()).freshness).toBe('live')
    expect(m.calls.length).toBe(n + 3)
    expect(m.logins()).toBe(1)
  })

  test('request bersamaan digabung menjadi satu pengambilan', async () => {
    const { m, src } = setup()
    const all = await Promise.all([src.getSnapshot(), src.getSnapshot(), src.getSnapshot()])
    expect(all.every((r) => r.source === MAGMA_LABEL)).toBe(true)
    expect(m.calls).toHaveLength(4)
  })

  test('stale-while-error: galat setelah cache menyajikan data lama', async () => {
    let fail = false
    const base = fakeMagma()
    const m = { ...base, fetch: async (u: string, i: RequestInit) => (fail && !u.includes('/login/') ? new Response('{}', { status: 500 }) : base.fetch(u, i)) }
    const { clock, src } = setup(m as never)
    await src.getSnapshot()
    fail = true
    clock.t += 700_000
    const r = await src.getSnapshot()
    expect(r.freshness).toBe('stale')
    expect(r.source).toBe(MAGMA_LABEL)
  })

  test('tanpa cache dan magma gagal: jatuh ke cadangan berlabel simulasi', async () => {
    const m = fakeMagma({ login: () => new Response('{}', { status: 429, headers: { 'retry-after': '60' } }) })
    const { src, lines } = setup(m)
    const r = await src.getSnapshot()
    expect(r.source).toBe(SIM_LABEL)
    expect(m.calls).toHaveLength(1)
    // tidak mencoba lagi pada request berikutnya
    await src.getSnapshot()
    expect(m.calls).toHaveLength(1)
    expect(lines.join('\n')).toContain('blocked')
  })

  test('token tidak muncul di status maupun log', async () => {
    const { src, lines, client } = setup()
    await src.getSnapshot()
    const s = JSON.stringify(src.status())
    expect(src.status().tokenState).toBe('stored')
    expect(src.status().tokenExpiresAt).toBe('2026-12-14T00:00:00.000Z')
    expect(s).not.toContain(TOKEN)
    createLogger(() => client.secrets(), (l) => lines.push(l)).warn('uji ' + TOKEN + ' ' + APP_SECRET + ' Bearer ' + TOKEN)
    const all = lines.join('\n')
    expect(all).not.toContain(TOKEN)
    expect(all).not.toContain(APP_SECRET)
    expect(all).not.toContain(APP_ID)
  })
})
