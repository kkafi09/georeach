import { expect, test } from 'bun:test'
import { fixture } from '../src/lib/api/mock'
import { compare, type LevelRecord } from '../src/lib/compare'
const merapi = fixture.active[0]
const check = (claim: string, time = '', history: LevelRecord[] = []) =>
  compare(fixture, merapi, claim, time, history).verdict

test('klaim kini dibandingkan dengan level terkini dan mencatat asumsi waktu', () => {
  expect(check('Gunung Merapi Siaga')).toBe('supported')
  expect(check('Gunung Merapi Level III (Siaga) saat ini')).toBe('supported')
  expect(check('Gunung Merapi Level IV (Awas)')).toBe('contradicted')
  expect(compare(fixture, merapi, 'Gunung Merapi Siaga', '').scope).toContain('tidak disebut')
})

test('klaim bertanggal hanya dibandingkan dengan catatan pada tanggal yang sama', () => {
  expect(check('Gunung Merapi Siaga', fixture.updatedAt)).toBe('supported')
  expect(check('Gunung Merapi Awas', '2026-12-13T08:00:00+07:00')).toBe('contradicted')
  // since.date bukan awal level, jadi klaim lama tanpa catatan bertanggal tidak dinilai
  expect(check('Gunung Merapi Siaga', '2026-12-12T01:00:00+07:00')).toBe('unverified')
  expect(check('Gunung Merapi Awas', '2026-12-12T01:00:00+07:00')).toBe('unverified')
  expect(check('Gunung Merapi Siaga', fixture.fetchedAt)).toBe('unverified')
  expect(check('Gunung Merapi Siaga', 'bukan waktu')).toBe('ambiguous')
})

test('prediksi, nama lain, dan teks tak terbaca tidak dinilai', () => {
  for (const claim of ['Gunung Merapi akan meletus', 'Gunung Merapi naik ke Siaga'])
    expect(check(claim)).toBe('unverified')
  for (const claim of ['Gunung Krakatau Siaga', '<img src=x>Gunung Merapi Siaga', ''])
    expect(check(claim)).toBe('ambiguous')
  expect(check('Gunung Merapi meletus hebat')).toBe('unverified')
})

test('usang hanya bila ada riwayat bertanda waktu', () => {
  expect(check('Gunung Merapi Waspada')).toBe('contradicted')
  const history = [{ level: 2, date: '2026-12-10', source: 'Uji' }]
  expect(check('Gunung Merapi Waspada', '', history)).toBe('outdated')
  expect(check('Gunung Merapi Waspada', '2026-12-10T09:00:00+07:00', history)).toBe('supported')
  expect(check('Gunung Merapi Awas', '', history)).toBe('contradicted')
})

test('tanpa laporan bertanggal, klaim bertanggal tidak dinilai', () => {
  const data = { ...fixture, reports: { data: [] } }
  expect(compare(data, merapi, 'Gunung Merapi Siaga', fixture.updatedAt).verdict).toBe('unverified')
  expect(compare(data, merapi, 'Gunung Merapi Siaga', '').verdict).toBe('supported')
})
