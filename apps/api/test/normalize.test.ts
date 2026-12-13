import { describe, expect, test } from 'bun:test'
import { MAGMA_LABEL, normalize, SIM_LABEL } from '../src/normalize'
import { REKOM, vars, volcanoList, volcanoStatus } from './helpers'

const manifest = { source: MAGMA_LABEL, fetchedAt: '2026-12-13T13:39:49.184Z' }

describe('normalize', () => {
  test('membentuk snapshot tanpa mengubah level dan rekomendasi', () => {
    const n = normalize({ manifest, volcanoList, volcanoStatus, var: vars })!
    expect(n.source).toBe(MAGMA_LABEL)
    expect(n.snapshot.active.map((v) => [v.ga_code, v.ga_status])).toEqual([['MER', 3], ['AGU', 1]])
    expect(n.snapshot.activity.latest).toEqual(volcanoStatus.latest)
    expect(n.snapshot.reports.data[0].laporan_terakhir.rekomendasi).toBe(REKOM)
    expect(n.snapshot.reports.data[0].gunung_api).toEqual({ code: 'MER', status: 3 })
    expect(n.snapshot.earthquakes.data).toEqual([])
    expect(n.snapshot.movements.data).toEqual([])
    expect(n.sections.analysis).toBe(SIM_LABEL)
  })
  test('toleran terhadap berkas yang belum ada', () => {
    expect(normalize({})).toBeNull()
    expect(normalize({ manifest })).toBeNull()
    expect(normalize({ volcanoList })).toBeNull()
    expect(normalize({ manifest: { source: MAGMA_LABEL, fetchedAt: 'bukan tanggal' }, volcanoList })).toBeNull()
    expect(normalize({ manifest, volcanoList: 'rusak' })).toBeNull()
  })
  test('level diturunkan dari daftar bila berkas status tidak ada', () => {
    const n = normalize({ manifest, volcanoList })!
    expect(n.snapshot.activity.latest[2]).toEqual({ level: 3, status: 'Level III (Siaga)', jumlah: 1, daftar_gunungapi: ['Merapi'] })
    expect(n.sections.reports).toBe(SIM_LABEL)
  })
  test('baris rusak dilewati', () => {
    const n = normalize({ manifest, volcanoList: [...volcanoList, { ga_code: 'X' }, null] })!
    expect(n.snapshot.active).toHaveLength(2)
  })
})
