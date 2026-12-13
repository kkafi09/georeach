import type { MiddlewareHandler } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'

export const security = (): MiddlewareHandler =>
  secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    strictTransportSecurity: 'max-age=31536000; includeSubDomains',
    crossOriginResourcePolicy: 'same-site',
    referrerPolicy: 'no-referrer',
    xFrameOptions: 'DENY',
  })

// tanpa wildcard: origin di luar daftar tidak mendapat header cors
export const corsFrom = (allowed: string[]): MiddlewareHandler =>
  cors({
    origin: (origin) => (allowed.includes(origin) ? origin : null),
    allowMethods: ['GET', 'OPTIONS'],
    exposeHeaders: ['X-Data-Source', 'X-Data-Freshness', 'X-Data-Age', 'X-Request-Id'],
    maxAge: 600,
  })
