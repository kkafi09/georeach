import type { Level, Report, Snapshot, Volcano } from '../../web/src/lib/api/types'

export type { Level, Report, Snapshot, Volcano }
export type Freshness = 'mock' | 'replay' | 'live' | 'cache' | 'stale'
export type Sections = { active: string; activity: string; reports: string; analysis: string }
export type SourceResult = {
  snapshot: Snapshot
  freshness: Freshness
  source: string
  fetchedAt: string
  sections: Sections
}
export type SourceStatus = {
  freshness: Freshness | null
  cacheAgeSec: number | null
  quota: { minuteLeft: number; dayLeft: number } | null
  tokenState: 'none' | 'stored' | 'cooldown' | 'blocked'
  tokenExpiresAt: string | null
  source: string | null
}
export interface Source {
  getSnapshot(): Promise<SourceResult>
  status(): SourceStatus
}
