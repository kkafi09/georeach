import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { normalize, SIM_LABEL, type RawFiles } from '../normalize'
import type { Logger } from '../log'
import type { Source, SourceResult } from '../types'
import { synthetic } from './fixture'

const MAX_BYTES = 5 * 1024 * 1024

function readJson(dir: string, file: string): unknown {
  try {
    const path = join(dir, file)
    if (statSync(path).size > MAX_BYTES) return undefined
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

export function readSnapshotDir(dir: string): RawFiles {
  return {
    manifest: readJson(dir, 'manifest.json'),
    volcanoList: readJson(dir, 'volcano-list.json'),
    volcanoStatus: readJson(dir, 'volcano-status.json'),
    dashboardGunungApi: readJson(dir, 'dashboard-gunung-api.json'),
    var: readJson(dir, 'var.json'),
  }
}

export function loadReplay(dir: string): SourceResult {
  const n = normalize(readSnapshotDir(dir))
  if (!n) return synthetic('replay')
  return { ...n, freshness: 'replay' }
}

// berkas dibaca ulang paling sering sekali per menit
export function replaySource(dir: string, log?: Logger, now = () => Date.now()): Source {
  let cached: { result: SourceResult; at: number } | undefined
  const get = () => {
    if (!cached || now() - cached.at > 60_000) {
      const result = loadReplay(dir)
      if (!cached && result.source === SIM_LABEL) log?.warn('snapshot belum lengkap, memakai data simulasi')
      cached = { result, at: now() }
    }
    return cached.result
  }
  return {
    getSnapshot: async () => get(),
    status: () => {
      const r = get()
      return {
        freshness: 'replay',
        cacheAgeSec: Math.max(0, Math.round((now() - Date.parse(r.fetchedAt)) / 1000)),
        quota: null,
        tokenState: 'none',
        tokenExpiresAt: null,
        source: r.source,
      }
    },
  }
}
