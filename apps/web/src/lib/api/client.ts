import { createContext, useContext, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Snapshot } from './types'
export type DataMode = 'mock' | 'api'
// analisis (penduduk, bts, zona sasaran) selalu sintetis di kedua mode
export const mode: DataMode =
  new URLSearchParams(location.search).get('demo') === '1' ||
  import.meta.env.VITE_DATA_MODE !== 'api'
    ? 'mock'
    : 'api'
export const mock = mode === 'mock'
function proxy(path: string | undefined) {
  if (!path) return ''
  const url = new URL(path, location.origin)
  if (url.origin !== location.origin)
    throw new Error('Gunakan proxy GEOREACH pada origin yang sama')
  return url.pathname.replace(/\/$/, '')
}
// wms publik dimuat langsung oleh browser, tanpa proxy
export const wms: string = import.meta.env.VITE_WMS_URL ?? ''
export function useSnapshot() {
  return useQuery({
    queryKey: ['snapshot', mock],
    queryFn: async (): Promise<Snapshot> => {
      if (mock) return (await import('./mock')).fixture
      const base = proxy(import.meta.env.VITE_API_BASE_URL)
      if (!base) throw new Error('Proxy belum disetel')
      const res = await fetch(base + '/snapshot', { redirect: 'error' })
      if (!res.ok) throw new Error('Snapshot tidak tersedia')
      const body: Snapshot = await res.json()
      return {
        ...body,
        source: res.headers.get('X-Data-Source') ?? body.source,
        freshness: res.headers.get('X-Data-Freshness') ?? body.freshness,
      }
    },
    staleTime: 60000,
    retry: false,
  })
}
export const DataContext = createContext<Snapshot | null>(null)
export function useData() {
  return useContext(DataContext)!
}
export type Origin = 'synthetic' | 'recorded' | 'live' | 'unknown'
export function origin({ source = '', freshness = '' }: Snapshot): Origin {
  if (mock || freshness === 'mock' || /mock|simulasi|sintetis|synthetic/i.test(source))
    return 'synthetic'
  if (/replay|rekaman|recorded/i.test(source + ' ' + freshness)) return 'recorded'
  if (/magma|live/i.test(source)) return 'live'
  return /demo/i.test(freshness) ? 'synthetic' : 'unknown'
}
export const sourceName: Record<Origin, string> = {
  synthetic: 'GEOREACH — data simulasi',
  recorded: 'MAGMA Indonesia, PVMBG',
  live: 'MAGMA Indonesia, PVMBG',
  unknown: 'server GEOREACH (asal data tidak dilaporkan)',
}
export const useOrigin = () => origin(useData())
let staleDemo = new URLSearchParams(location.search).get('stale') === '1'
const listeners = new Set<() => void>()
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export function setStaleDemo(value: boolean) {
  staleDemo = value
  listeners.forEach((f) => f())
}
export const useStaleDemo = () => useSyncExternalStore(subscribe, () => staleDemo)
// rekaman sengaja tidak dianggap kedaluwarsa agar alur sandbox tetap bisa diperagakan
export function isStale(data: Snapshot, demo: boolean, now = Date.now()) {
  if (demo) return true
  const kind = origin(data)
  if (kind === 'synthetic' || kind === 'recorded') return false
  const age = now - Date.parse(data.fetchedAt)
  return /stale|unavailable/i.test(data.freshness ?? '') || !(age < 120 * 60000)
}
