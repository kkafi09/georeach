import type { Context, MiddlewareHandler } from 'hono'

const isPrivate = (ip: string) =>
  /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|f[cd]|fe80:|::ffff:(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.))/i.test(
    ip,
  )

// ambil ip publik paling kanan agar nilai palsu di kiri x-forwarded-for tidak dipakai
export function clientIp(c: Context, fallback = 'unknown') {
  const xff = (c.req.header('x-forwarded-for') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (let i = xff.length - 1; i >= 0; i--) if (!isPrivate(xff[i])) return xff[i]
  return xff[0] ?? fallback
}

export function rateLimit(perMinute: number, now = () => Date.now(), ipOf = clientIp): MiddlewareHandler {
  let windowStart = now()
  let hits = new Map<string, number>()
  return async (c, next) => {
    const t = now()
    if (t - windowStart >= 60_000) {
      windowStart = t
      hits = new Map()
    }
    const ip = ipOf(c)
    const n = (hits.get(ip) ?? 0) + 1
    hits.set(ip, n)
    c.header('RateLimit-Limit', String(perMinute))
    c.header('RateLimit-Remaining', String(Math.max(0, perMinute - n)))
    if (n > perMinute) {
      c.header('Retry-After', String(Math.ceil((windowStart + 60_000 - t) / 1000)))
      return c.json({ error: 'rate_limited' }, 429)
    }
    await next()
  }
}
