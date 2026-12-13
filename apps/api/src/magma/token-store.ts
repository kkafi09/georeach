import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export type TokenState = {
  token?: string
  lastLoginAt?: number
  expiresAt?: number
  loginNotBefore?: number
}

export interface TokenStore {
  read(): TokenState
  write(state: TokenState): void
}

export function memoryStore(initial: TokenState = {}): TokenStore {
  let state = { ...initial }
  return { read: () => ({ ...state }), write: (s) => void (state = { ...s }) }
}

// berkas json mode 600, ditulis atomik
export function fileStore(path: string): TokenStore {
  return {
    read() {
      try {
        const o = JSON.parse(readFileSync(path, 'utf8'))
        return o && typeof o === 'object' ? (o as TokenState) : {}
      } catch {
        return {}
      }
    },
    write(state) {
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
      const tmp = path + '.tmp'
      writeFileSync(tmp, JSON.stringify(state), { mode: 0o600 })
      chmodSync(tmp, 0o600)
      renameSync(tmp, path)
    },
  }
}

// expired_at magma berupa tanggal; berlaku sampai 00:00 utc hari berikutnya
export function parseExpiry(v: unknown): number | undefined {
  if (typeof v !== 'string') return
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return Date.parse(v + 'T00:00:00Z') + 86_400_000
  const t = Date.parse(v)
  return Number.isNaN(t) ? undefined : t
}
