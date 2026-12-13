import { useState } from 'react'
import { coverage, defaultIds } from './api/mock/towers'
export function useTargets() {
  const [ids, set] = useState(
    () =>
      sessionStorage
        .getItem('gr-targets')
        ?.split(',')
        .filter((i) => defaultIds.includes(i)) ?? defaultIds,
  )
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
    sessionStorage.setItem('gr-targets', next.join(','))
    set(next)
  }
  return { ...coverage(ids), ids, toggle }
}
