import { describe, expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MAGMA_LABEL, SIM_LABEL } from '../src/normalize'
import { loadReplay } from '../src/sources/replay'
import { volcanoList, volcanoStatus } from './helpers'

const dir = () => mkdtempSync(join(tmpdir(), 'georeach-replay-'))

describe('replay', () => {
  test('folder kosong memakai cadangan sintetis yang tidak berlabel magma', () => {
    const r = loadReplay(join(dir(), 'tidak-ada'))
    expect(r.source).toBe(SIM_LABEL)
    expect(JSON.stringify(r.sections)).not.toMatch(/magma/i)
    expect(r.snapshot.active.length).toBeGreaterThan(0)
    expect(r.snapshot.earthquakes.data).toEqual([])
  })
  test('tanpa manifest tetap sintetis', () => {
    const d = dir()
    writeFileSync(join(d, 'volcano-list.json'), JSON.stringify(volcanoList))
    expect(loadReplay(d).source).toBe(SIM_LABEL)
  })
  test('manifest sintetis dari plan 027 tetap berlabel simulasi', () => {
    const d = dir()
    writeFileSync(join(d, 'manifest.json'), JSON.stringify({ source: SIM_LABEL, fetchedAt: '2026-12-13T13:00:00Z' }))
    writeFileSync(join(d, 'volcano-list.json'), JSON.stringify(volcanoList))
    expect(loadReplay(d).source).toBe(SIM_LABEL)
  })
  test('json rusak tidak membuat server jatuh', () => {
    const d = dir()
    writeFileSync(join(d, 'manifest.json'), '{rusak')
    expect(loadReplay(d).source).toBe(SIM_LABEL)
  })
  test('berkas lengkap dibaca dengan label manifest', () => {
    const d = dir()
    writeFileSync(join(d, 'manifest.json'), JSON.stringify({ source: MAGMA_LABEL, fetchedAt: '2026-12-13T13:39:49Z' }))
    writeFileSync(join(d, 'volcano-list.json'), JSON.stringify(volcanoList))
    writeFileSync(join(d, 'volcano-status.json'), JSON.stringify(volcanoStatus))
    const r = loadReplay(d)
    expect(r.source).toBe(MAGMA_LABEL)
    expect(r.freshness).toBe('replay')
    expect(r.snapshot.fetchedAt).toBe('2026-12-13T13:39:49Z')
  })
  test('snapshot repo (bila ada) dapat dinormalisasi', () => {
    const r = loadReplay(new URL('../data/snapshots', import.meta.url).pathname)
    expect([MAGMA_LABEL, SIM_LABEL]).toContain(r.source)
    expect(r.snapshot.active.length).toBeGreaterThan(0)
    if (r.source === MAGMA_LABEL) expect(r.snapshot.active.some((v) => v.ga_code === 'MER')).toBe(true)
  })
})
