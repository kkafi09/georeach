import { fixture } from '../../../web/src/lib/api/mock/index.ts'
import { SIM_LABEL } from '../normalize'
import type { Freshness, SourceResult } from '../types'

export function synthetic(freshness: Freshness): SourceResult {
  return {
    snapshot: { ...structuredClone(fixture), earthquakes: { data: [] }, movements: { data: [] } },
    freshness,
    source: SIM_LABEL,
    fetchedAt: fixture.fetchedAt,
    sections: { active: SIM_LABEL, activity: SIM_LABEL, reports: SIM_LABEL, analysis: SIM_LABEL },
  }
}
