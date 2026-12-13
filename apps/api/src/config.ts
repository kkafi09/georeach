import { z } from 'zod'

export const modes = ['mock', 'replay', 'live'] as const
export type Mode = (typeof modes)[number]

// coolify sering mengirim variabel kosong; anggap sama dengan tidak diisi
const opt = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), s.optional())

const schema = z.object({
  DATA_MODE: opt(z.enum(modes)),
  MAGMA_MODE: opt(z.enum(modes)),
  SNAPSHOT_DIR: opt(z.string()),
  ALLOWED_ORIGINS: opt(z.string()),
  MAGMA_APP_ID: opt(z.string()),
  MAGMA_APP_SECRET: opt(z.string()),
  MAGMA_BASE_URL: opt(z.url({ protocol: /^https$/ })),
  TOKEN_STORE_PATH: opt(z.string()),
  CACHE_TTL_SEC: opt(z.coerce.number().int().min(60).max(86400)),
  RATE_LIMIT_PER_MIN: opt(z.coerce.number().int().min(1).max(10000)),
  HOST: opt(z.string()),
  PORT: opt(z.coerce.number().int().min(1).max(65535)),
  APP_VERSION: opt(z.string().max(64)),
})

export type Config = {
  mode: Mode
  requestedMode: Mode
  snapshotDir: string
  allowedOrigins: string[]
  magma: { appId: string; appSecret: string; baseUrl: string } | null
  tokenStorePath?: string
  cacheTtlSec: number
  rateLimitPerMin: number
  host: string
  port: number
  version: string
  warnings: string[]
}

function origins(raw: string | undefined) {
  const list = (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const o of list) {
    if (o.includes('*')) throw new Error('ALLOWED_ORIGINS tidak boleh memakai wildcard')
    const u = new URL(o)
    if (u.origin !== o.replace(/\/$/, '')) throw new Error('ALLOWED_ORIGINS harus berupa origin: ' + o)
  }
  return list.map((o) => o.replace(/\/$/, ''))
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = schema.safeParse(env)
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new Error('konfigurasi tidak valid: ' + keys)
  }
  const e = parsed.data
  const warnings: string[] = []
  const requestedMode = e.DATA_MODE ?? e.MAGMA_MODE ?? 'replay'
  const hasCreds = Boolean(e.MAGMA_APP_ID && e.MAGMA_APP_SECRET)
  let mode = requestedMode
  if (mode === 'live' && !hasCreds) {
    mode = 'replay'
    warnings.push('mode live tanpa kredensial MAGMA, beralih ke replay')
  } else if (mode === 'live' && !e.TOKEN_STORE_PATH) {
    // tanpa penyimpanan token, restart bisa memicu login berulang
    mode = 'replay'
    warnings.push('mode live tanpa TOKEN_STORE_PATH, beralih ke replay')
  }
  return {
    mode,
    requestedMode,
    snapshotDir: e.SNAPSHOT_DIR ?? new URL('../data/snapshots', import.meta.url).pathname,
    allowedOrigins: origins(e.ALLOWED_ORIGINS),
    magma:
      mode === 'live'
        ? {
            appId: e.MAGMA_APP_ID!,
            appSecret: e.MAGMA_APP_SECRET!,
            baseUrl: (e.MAGMA_BASE_URL ?? 'https://vsi.esdm.go.id/data').replace(/\/$/, ''),
          }
        : null,
    tokenStorePath: e.TOKEN_STORE_PATH,
    cacheTtlSec: e.CACHE_TTL_SEC ?? 600,
    rateLimitPerMin: e.RATE_LIMIT_PER_MIN ?? 120,
    host: e.HOST ?? '0.0.0.0',
    port: e.PORT ?? 3000,
    version: e.APP_VERSION ?? '0.1.0',
    warnings,
  }
}
