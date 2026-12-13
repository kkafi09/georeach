import { Quota } from './quota'
import { parseExpiry, type TokenStore } from './token-store'

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>
export type Clock = { now(): number; sleep(ms: number): Promise<void> }
export type ErrorCode = 'blocked' | 'login_cooldown' | 'quota' | 'auth' | 'http' | 'network' | 'invalid'

export class MagmaError extends Error {
  constructor(
    public code: ErrorCode,
    public status?: number,
  ) {
    super('magma: ' + code + (status ? ' ' + status : ''))
  }
}

const HOUR = 3_600_000

export type ClientOptions = {
  baseUrl: string
  appId: string
  appSecret: string
  store: TokenStore
  fetch?: FetchLike
  clock?: Clock
  minGapMs?: number
  timeoutMs?: number
}

export const realClock: Clock = { now: () => Date.now(), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) }

export class MagmaClient {
  readonly quota: Quota
  private blockedUntil = 0
  private lastRequestAt = -Infinity
  private chain: Promise<unknown> = Promise.resolve()
  private fetch: FetchLike
  private clock: Clock
  private minGapMs: number
  private timeoutMs: number

  constructor(private o: ClientOptions) {
    this.fetch = o.fetch ?? ((u, i) => fetch(u, i))
    this.clock = o.clock ?? realClock
    this.minGapMs = o.minGapMs ?? 3000
    this.timeoutMs = o.timeoutMs ?? 15000
    this.quota = new Quota(() => this.clock.now())
  }

  secrets() {
    return [this.o.appId, this.o.appSecret, this.o.store.read().token ?? '']
  }

  tokenState(): { state: 'none' | 'stored' | 'cooldown' | 'blocked'; expiresAt: string | null } {
    const s = this.o.store.read()
    const now = this.clock.now()
    const expiresAt = s.expiresAt ? new Date(s.expiresAt).toISOString() : null
    if (now < this.blockedUntil) return { state: 'blocked', expiresAt }
    if (s.token && (!s.expiresAt || now < s.expiresAt)) return { state: 'stored', expiresAt }
    if (!this.loginAllowed()) return { state: 'cooldown', expiresAt }
    return { state: 'none', expiresAt }
  }

  private loginAllowed() {
    const s = this.o.store.read()
    const now = this.clock.now()
    if (s.lastLoginAt !== undefined && now - s.lastLoginAt < HOUR) return false
    if (s.loginNotBefore !== undefined && now < s.loginNotBefore) return false
    return true
  }

  // semua request magma berurutan dengan jeda minimal
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(fn, fn)
    this.chain = run.catch(() => undefined)
    return run
  }

  private async send(url: string, init: RequestInit) {
    const now = this.clock.now()
    if (now < this.blockedUntil) throw new MagmaError('blocked')
    const wait = this.lastRequestAt + this.minGapMs - now
    if (wait > 0) await this.clock.sleep(wait)
    this.lastRequestAt = this.clock.now()
    let res: Response
    try {
      res = await this.fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(this.timeoutMs) })
    } catch {
      throw new MagmaError('network')
    }
    if (res.status === 429 || res.status === 403) {
      const ra = Number(res.headers.get('retry-after'))
      const sec = Number.isFinite(ra) && ra > 0 ? ra : res.status === 403 ? 3600 : 60
      this.blockedUntil = this.clock.now() + sec * 1000
      throw new MagmaError('blocked', res.status)
    }
    return res
  }

  private async token(): Promise<string> {
    const s = this.o.store.read()
    const now = this.clock.now()
    if (s.token && (!s.expiresAt || now < s.expiresAt)) return s.token
    if (!this.loginAllowed()) throw new MagmaError('login_cooldown')
    const url = new URL(this.o.baseUrl + '/api/login/stakeholder')
    url.searchParams.set('app_id', this.o.appId)
    url.searchParams.set('secret_key', this.o.appSecret)
    // percobaan gagal ikut ditahan 7 menit agar tidak menabrak batas 10/jam
    this.o.store.write({ ...s, token: undefined, loginNotBefore: now + 420_000 })
    const res = await this.send(url.toString(), { method: 'POST', headers: { Accept: 'application/json' } })
    if (!res.ok) throw new MagmaError('auth', res.status)
    const body = (await res.json().catch(() => null)) as { token?: unknown; expired_at?: unknown } | null
    if (!body || typeof body.token !== 'string' || !body.token) throw new MagmaError('invalid')
    this.o.store.write({ token: body.token, lastLoginAt: this.clock.now(), expiresAt: parseExpiry(body.expired_at) })
    return body.token
  }

  get(path: string): Promise<unknown> {
    return this.serial(async () => {
      const token = await this.token()
      if (!this.quota.take()) throw new MagmaError('quota')
      const res = await this.send(this.o.baseUrl + path, {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      })
      if (res.status === 401) {
        const s = this.o.store.read()
        this.o.store.write({ ...s, token: undefined, loginNotBefore: this.clock.now() + HOUR })
        throw new MagmaError('auth', 401)
      }
      if (!res.ok) throw new MagmaError('http', res.status)
      try {
        return await res.json()
      } catch {
        throw new MagmaError('invalid')
      }
    })
  }
}
