import { test, expect } from 'bun:test'
import {
  band,
  dimensions,
  scoreVillage,
  type Answer,
  type DimensionKey,
  type Item,
} from '../src/lib/readiness'
const now = Date.parse('2026-12-13T12:00:00Z')
const item = (dimension: DimensionKey, answer: Answer, extra: Partial<Item> = {}): Item => ({
  id: dimension,
  dimension,
  label: dimension,
  answer,
  note: '',
  source: 'uji',
  checked_at: '2026-12-01T00:00:00Z',
  ...extra,
})
const list = (answer: Answer) => dimensions.map((d) => item(d.key, answer))
const replace = (key: DimensionKey, next: Item) =>
  list('yes').map((i) => (i.dimension === key ? next : i))
test('semua yes = 100, semua no = 0', () => {
  expect(scoreVillage(list('yes'), now).overall).toBe(100)
  expect(scoreVillage(list('no'), now).overall).toBe(0)
})
test('satu unknown = tidak tersedia, bukan 0', () => {
  const r = scoreVillage(replace('evakuasi', item('evakuasi', 'unknown')), now)
  expect(r.overall).toBeNull()
  expect(r.completeness).toBe(80)
  expect(r.outstanding.map((o) => o.why)).toEqual(['tidak diketahui'])
})
test('not_applicable tanpa alasan ditolak', () => {
  const bad = replace('sumber', item('sumber', 'not_applicable', { reason: '  ' }))
  expect(() => scoreVillage(bad, now)).toThrow()
})
test('dimensi tanpa butir berlaku = tidak tersedia', () => {
  const na = replace('sumber', item('sumber', 'not_applicable', { reason: 'tidak ada gudang' }))
  const r = scoreVillage(na, now)
  expect(r.overall).toBeNull()
  expect(r.dimensions.at(-1)!.score).toBeNull()
})
test('bukti lebih tua dari 30 hari atau tanpa tanggal = tidak tersedia', () => {
  for (const checked_at of ['2026-11-01T00:00:00Z', '']) {
    const old = replace('komunikasi', item('komunikasi', 'yes', { checked_at }))
    const r = scoreVillage(old, now)
    expect(r.overall).toBeNull()
    expect(r.outstanding.map((o) => o.why)).toEqual(['kedaluwarsa'])
  }
})
test('bobot mengikuti dimensi', () => {
  const only = (key: DimensionKey) =>
    scoreVillage(
      list('no').map((i) => (i.dimension === key ? item(key, 'yes') : i)),
      now,
    ).overall
  expect(dimensions.map((d) => only(d.key))).toEqual([25, 25, 20, 15, 15])
})
test('skor dimensi dari butir berlaku dan komponen terlemah', () => {
  const r = scoreVillage([...list('yes'), item('evakuasi', 'no', { id: 'tambahan' })], now)
  expect(r.overall).toBe(90)
  expect(r.weakest).toEqual(['Perencanaan evakuasi'])
})
test('batas kelas peta', () => {
  expect([0, 39.9, 40, 59.9, 60, 79.9, 80, 100].map(band)).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
})
