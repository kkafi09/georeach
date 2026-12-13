import type { Config } from '../config'
import type { Logger } from '../log'
import { MagmaClient } from '../magma/client'
import { fileStore } from '../magma/token-store'
import type { Source } from '../types'
import { liveSource } from './live'
import { mockSource } from './mock'
import { replaySource } from './replay'

export function createSource(config: Config, log: Logger): { source: Source; secrets: () => string[] } {
  if (config.mode === 'mock') return { source: mockSource(), secrets: () => [] }
  const replay = replaySource(config.snapshotDir, log)
  if (config.mode === 'replay' || !config.magma || !config.tokenStorePath) return { source: replay, secrets: () => [] }
  const client = new MagmaClient({ ...config.magma, store: fileStore(config.tokenStorePath) })
  return {
    source: liveSource({ client, fallback: replay, ttlMs: config.cacheTtlSec * 1000, log }),
    secrets: () => client.secrets(),
  }
}
