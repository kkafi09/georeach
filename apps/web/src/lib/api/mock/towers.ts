import type { Point } from '../types'
import { total } from './analysis'
export type Tower = {
  id: string
  operator: string
  km: number
  zone: string
  pos: Point
  radius: number
  people: number
}
export const towers: Tower[] = [
  {
    id: 'MR-01',
    operator: 'A',
    km: 2.8,
    zone: 'Dalam zona',
    pos: [-7.517, 110.436],
    radius: 2.5,
    people: 2780,
  },
  {
    id: 'MR-02',
    operator: 'B',
    km: 3.5,
    zone: 'Dalam zona',
    pos: [-7.548, 110.415],
    radius: 2.4,
    people: 2010,
  },
  {
    id: 'MR-03',
    operator: 'A',
    km: 3.4,
    zone: 'Dalam zona',
    pos: [-7.55, 110.475],
    radius: 3.2,
    people: 4060,
  },
  {
    id: 'MR-04',
    operator: 'C',
    km: 5.2,
    zone: 'Menjangkau zona',
    pos: [-7.586, 110.455],
    radius: 2,
    people: 2810,
  },
]
export function coverage(ids: string[]) {
  const selected = towers.filter((t) => ids.includes(t.id))
  const reached = selected.reduce((sum, t) => sum + t.people, 0)
  return {
    selected,
    reached,
    blind: total - reached,
    percent: Math.round((reached / total) * 1000) / 10,
  }
}
export const defaultIds = towers.map((t) => t.id)
