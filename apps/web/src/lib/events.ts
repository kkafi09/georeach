import type { Snapshot, Volcano, Point } from './api/types'
export type EventPoint = {
  key: string
  kind: string
  name: string
  pos: Point
  time: string
  province: string
  level?: number
  info: string
  code?: string
}
export const kinds = ['Gunung Api']
export const position = (g: Volcano): Point => [g.ga_lat_gapi, g.ga_lon_gapi]
export const volcanoPoint = (g: Volcano): EventPoint => ({
  key: g.ga_code,
  code: g.ga_code,
  kind: kinds[0],
  name: g.ga_nama_gapi,
  pos: position(g),
  province: g.ga_prov_gapi,
  time: g.since.date + 'T00:00:00+07:00',
  level: g.ga_status,
  info: g.ga_kab_gapi + ', ' + g.ga_prov_gapi,
})
export const events = (d: Snapshot): EventPoint[] =>
  d.active.map(volcanoPoint).sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
