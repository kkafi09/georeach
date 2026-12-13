import type { Source } from '../types'
import { synthetic } from './fixture'

export function mockSource(): Source {
  return {
    getSnapshot: async () => synthetic('mock'),
    status: () => ({
      freshness: 'mock',
      cacheAgeSec: null,
      quota: null,
      tokenState: 'none',
      tokenExpiresAt: null,
      source: synthetic('mock').source,
    }),
  }
}
