import { describe, expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MagmaClient, MagmaError } from '../src/magma/client'
import { Quota } from '../src/magma/quota'
import { fileStore, memoryStore, parseExpiry, type TokenStore } from '../src/magma/token-store'
import { APP_ID, APP_SECRET, fakeClock, fakeMagma, TOKEN } from './helpers'

const HOUR = 3_600_000
const make = (m: ReturnType<typeof fakeMagma>, clock = fakeClock(), store: TokenStore = memoryStore()) => ({
  clock,
  store,
  client: new MagmaClient({ baseUrl: 'https://magma.test/data', appId: APP_ID, appSecret: APP_SECRET, store, fetch: m.fetch, clock }),
})
const code = async (p: Promise<unknown>) => {
  try {
    await p
    return 'ok'
  } catch (e) {
    return e instanceof MagmaError ? e.code : 'other'
  }
}

describe('klien magma', () => {
  test('login sekali lalu token dipakai ulang dengan jeda >= 3 detik', async () => {
    const m = fakeMagma()
    const { client, clock } = make(m)
    await client.get('/api/v2/volcano/list')
    await client.get('/api/v2/volcano/list/status')
    await client.get('/api/v2/volcano/var')
    expect(m.logins()).toBe(1)
    expect(m.calls).toHaveLength(4)
    expect(clock.slept.every((ms) => ms <= 3000)).toBe(true)
    expect(clock.slept.reduce((a, b) => a + b, 0)).toBe(9000)
    const auth = new Headers(m.calls[1].init.headers).get('authorization')
    expect(auth).toBe('Bearer ' + TOKEN)
    expect(m.calls[1].init.redirect).toBe('error')
  })

  test('token tersimpan ke berkas mode 600 dan dipakai setelah restart', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'georeach-token-')), 'sub', 'token.json')
    const m = fakeMagma()
    const clock = fakeClock()
    await make(m, clock, fileStore(path)).client.get('/api/v2/volcano/list')
    expect(statSync(path).mode & 0o777).toBe(0o600)
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    expect(saved.lastLoginAt).toBe(clock.now() - 3000)
    expect(saved.expiresAt).toBe(Date.parse('2026-12-14T00:00:00Z'))
    // restart: klien baru, berkas sama
    const m2 = fakeMagma()
    await make(m2, clock, fileStore(path)).client.get('/api/v2/volcano/list')
    expect(m2.logins()).toBe(0)
  })

  test('tidak login ulang < 1 jam sejak login sukses meski token hilang', async () => {
    const m = fakeMagma()
    const clock = fakeClock()
    const store = memoryStore({ lastLoginAt: clock.now() - 30 * 60_000 })
    const { client } = make(m, clock, store)
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('login_cooldown')
    expect(m.calls).toHaveLength(0)
    expect(client.tokenState().state).toBe('cooldown')
    clock.t += 31 * 60_000
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('ok')
    expect(m.logins()).toBe(1)
  })

  test('token kedaluwarsa memicu login bila jeda 1 jam terpenuhi', async () => {
    const m = fakeMagma()
    const clock = fakeClock()
    const store = memoryStore({ token: 'lama', lastLoginAt: clock.now() - 2 * HOUR, expiresAt: clock.now() - 1 })
    expect(await code(make(m, clock, store).client.get('/api/v2/volcano/list'))).toBe('ok')
    expect(m.logins()).toBe(1)
  })

  test('429 saat login: patuhi Retry-After dan tidak mengulang', async () => {
    const m = fakeMagma({ login: () => new Response('{}', { status: 429, headers: { 'retry-after': '120' } }) })
    const { client, clock } = make(m)
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('blocked')
    expect(m.calls).toHaveLength(1)
    expect(client.tokenState().state).toBe('blocked')
    expect(['blocked', 'login_cooldown']).toContain(await code(client.get('/api/v2/volcano/list')))
    clock.t += 121_000
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('login_cooldown')
    expect(m.calls).toHaveLength(1)
  })

  test('429 pada endpoint v2: blok sesuai Retry-After tanpa retry', async () => {
    const m = fakeMagma({ v2: () => new Response('{}', { status: 429, headers: { 'retry-after': '30' } }) })
    const { client, clock } = make(m)
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('blocked')
    const n = m.calls.length
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('blocked')
    expect(m.calls.length).toBe(n)
    clock.t += 31_000
    expect(m.logins()).toBe(1)
  })

  test('401 dari v2: token dibuang, login ulang paling cepat 1 jam kemudian', async () => {
    let unauthorized = true
    const m = fakeMagma({ v2: () => (unauthorized ? new Response('{}', { status: 401 }) : new Response('[]')) })
    const clock = fakeClock()
    const store = memoryStore({ token: 'dicabut', lastLoginAt: clock.now() - 3 * HOUR, expiresAt: clock.now() + HOUR * 5 })
    const { client } = make(m, clock, store)
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('auth')
    expect(store.read().token).toBeUndefined()
    unauthorized = false
    clock.t += 59 * 60_000
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('login_cooldown')
    expect(m.logins()).toBe(0)
    clock.t += 2 * 60_000
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('ok')
    expect(m.logins()).toBe(1)
  })

  test('login gagal ditahan sebelum mencoba lagi', async () => {
    const m = fakeMagma({ login: () => new Response('{}', { status: 401 }) })
    const { client } = make(m)
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('auth')
    expect(await code(client.get('/api/v2/volcano/list'))).toBe('login_cooldown')
    expect(m.logins()).toBe(1)
  })

  test('galat jaringan tidak membocorkan url atau kredensial', async () => {
    const { client } = make({ ...fakeMagma(), fetch: async () => { throw new Error('gagal https://x?app_id=' + APP_ID) } } as never)
    try {
      await client.get('/api/v2/volcano/list')
    } catch (e) {
      expect(String(e)).not.toContain(APP_ID)
      expect(String(e)).not.toContain(APP_SECRET)
    }
  })
})

describe('kuota dan kedaluwarsa', () => {
  test('ember 60/menit dan 5000/hari', () => {
    let t = Date.parse('2026-12-13T10:00:00Z')
    const q = new Quota(() => t)
    for (let i = 0; i < 60; i++) expect(q.take()).toBe(true)
    expect(q.take()).toBe(false)
    expect(q.left()).toEqual({ minuteLeft: 0, dayLeft: 4940 })
    t += 60_000
    expect(q.take()).toBe(true)
    const d = new Quota(() => t, 1000, 3)
    d.take(), d.take(), d.take()
    expect(d.take()).toBe(false)
    t = Date.parse('2026-12-14T00:00:01Z')
    expect(d.take()).toBe(true)
  })
  test('expired_at tanggal berlaku sampai 00:00 utc hari berikutnya', () => {
    expect(parseExpiry('2026-12-13')).toBe(Date.parse('2026-12-14T00:00:00Z'))
    expect(parseExpiry(undefined)).toBeUndefined()
  })
})
