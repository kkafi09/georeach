import { test, expect, describe } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  apply,
  candidatesOf,
  digestOf,
  draftTtlMin,
  km,
  emptyState,
  parseState,
  reportVersion,
  sentIds,
  sha256,
  type Action,
  type AlertState,
  type AlertStatus,
  type Cell,
  type Command,
  type Ctx,
  type Input,
} from '../src/lib/alert'
import { capXml, banner } from '../src/lib/cap'
import { center, radius } from '../src/lib/api/mock/analysis'
import { towers, coverage } from '../src/lib/api/mock/towers'

const t0 = Date.parse('2026-12-13T14:00:00Z')
const zone = { center, radiusKm: radius, version: 'sintetis-1' }
const cells: Cell[] = towers.map((t) => ({
  id: t.id,
  pos: t.pos,
  radiusKm: t.radius,
  online: true,
}))
const evidence = {
  origin: 'synthetic' as const,
  sourceLabel: 'GEOREACH — data simulasi',
  level: 3,
  levelLabel: 'Level III (Siaga)',
  noticenumber: 'MER-001',
  tanggal: '2026-12-13',
  rekomendasi: 'Tidak melakukan kegiatan dalam radius bahaya.',
}
const rv = reportVersion(evidence)
const input: Input = {
  texts: { 'id-ID': 'Simulasi Merapi', 'en-US': 'Merapi simulation' },
  evidence,
  zone,
  ids: towers.map((t) => t.id),
  cells,
  estimate: { reached: 100, blind: 10, label: 'estimasi' },
}
const operator = { role: 'operator' as const, id: 'operator-demo' }
const ctx = (over: Partial<Ctx> = {}): Ctx => ({
  now: t0,
  actor: operator,
  stale: false,
  reportVersion: rv,
  ...over,
})
let n = 0
const key = () => 'k' + ++n
function run(state: AlertState, cmd: Command, c = ctx()) {
  return apply(state, cmd, c)
}
function created(i = input, c = ctx()) {
  const out = run(emptyState(), { type: 'create', key: key(), input: i }, c)
  if (!out.result.ok) throw new Error(out.result.code)
  return { state: out.state, id: out.result.value.id }
}
function to(status: AlertStatus) {
  let { state, id } = created()
  const steps: Partial<Record<AlertStatus, Action[]>> = {
    DRAFT: [],
    APPROVED: ['approve'],
    DISPATCHED: ['approve', 'dispatch'],
    CANCELLED: ['cancel'],
  }
  for (const type of steps[status] ?? []) {
    const out = run(state, { type, key: key(), id } as Command)
    if (!out.result.ok) throw new Error(out.result.code)
    state = out.state
  }
  if (status === 'FAILED') {
    state = run(state, { type: 'approve', key: key(), id }).state
    state = run(state, { type: 'dispatch', key: key(), id }, ctx({ offline: input.ids })).state
  }
  if (status === 'EXPIRED')
    state = run(
      state,
      { type: 'cancel', key: 'x', id: 'none' },
      ctx({ now: t0 + draftTtlMin * 60000 }),
    ).state
  return { state, id, rec: state.items.find((r) => r.id === id)! }
}
const statusOf = (s: AlertState, id: string) => s.items.find((r) => r.id === id)?.status

describe('mesin status', () => {
  test('sha256 sama dengan node:crypto', () => {
    for (const s of ['', 'abc', 'Merapi · Siaga', 'x'.repeat(1000)])
      expect(sha256(s)).toBe(createHash('sha256').update(s).digest('hex'))
  })

  test('jalur normal create → approve → dispatch → cancel', () => {
    let { state, id } = created()
    expect(statusOf(state, id)).toBe('DRAFT')
    for (const [type, want] of [
      ['approve', 'APPROVED'],
      ['dispatch', 'DISPATCHED'],
      ['cancel', 'CANCELLED'],
    ] as const) {
      const out = run(state, { type, key: key(), id })
      expect(out.result.ok).toBeTrue()
      state = out.state
      expect(statusOf(state, id)).toBe(want)
    }
    expect(state.events.map((e) => e.action).reverse()).toEqual([
      'create',
      'approve',
      'dispatch',
      'cancel',
    ])
    const rec = state.items[0]
    expect(rec.cap).toEqual({ status: 'Test', scope: 'Private' })
    expect(rec.approvedBy).toBe(operator.id)
  })

  test('transisi ilegal ditolak dan state tidak berubah', () => {
    const legal: Record<string, AlertStatus[]> = {
      edit: ['DRAFT'],
      approve: ['DRAFT'],
      dispatch: ['APPROVED'],
      cancel: ['DRAFT', 'APPROVED', 'DISPATCHED'],
      revise: ['APPROVED', 'DISPATCHED', 'FAILED', 'EXPIRED'],
    }
    const all: AlertStatus[] = ['DRAFT', 'APPROVED', 'DISPATCHED', 'FAILED', 'CANCELLED', 'EXPIRED']
    for (const status of all) {
      const { state, id, rec } = to(status)
      expect(rec.status).toBe(status)
      for (const type of Object.keys(legal) as Exclude<Action, 'create'>[]) {
        if (legal[type].includes(status)) continue
        const out = run(
          state,
          { type, key: key(), id, texts: input.texts, input } as Command,
          ctx({ now: t0 + 1 }),
        )
        expect(out.result.ok).toBeFalse()
        if (!out.result.ok)
          expect(out.result.code).toBe(status === 'EXPIRED' ? 'EXPIRED' : 'INVALID_TRANSITION')
        expect(out.state).toEqual(state)
      }
    }
  })

  test('loncatan DRAFT → dispatch ditolak', () => {
    const { state, id } = created()
    const out = run(state, { type: 'dispatch', key: key(), id })
    expect(out.result.ok || out.result.code).toBe('INVALID_TRANSITION')
  })

  test('edit dan revisi', () => {
    const { state, id, rec } = to('DRAFT')
    const texts = { 'id-ID': 'Simulasi Merapi diubah', 'en-US': 'Merapi simulation changed' }
    const edited = run(state, { type: 'edit', key: key(), id, texts })
    if (!edited.result.ok) throw new Error()
    expect(edited.result.value.revision).toBe(2)
    expect(edited.result.value.digest).not.toBe(rec.digest)
    const approved = to('APPROVED')
    const bad = run(approved.state, { type: 'edit', key: key(), id: approved.id, texts })
    expect(bad.result.ok || bad.result.code).toBe('INVALID_TRANSITION')
    const revised = run(approved.state, { type: 'revise', key: key(), id: approved.id, input })
    if (!revised.result.ok) throw new Error()
    expect(revised.result.value.status).toBe('DRAFT')
    expect(revised.result.value.revisionOf).toBe(approved.id)
    expect(revised.state.items.find((r) => r.id === approved.id)).toEqual(approved.rec)
  })

  test('digest diubah di penyimpanan ditolak', () => {
    const { state, id } = to('DRAFT')
    const tampered = {
      ...state,
      items: state.items.map((r) => ({ ...r, texts: { ...r.texts, 'id-ID': 'teks lain' } })),
    }
    const out = run(tampered, { type: 'approve', key: key(), id })
    expect(out.result.ok || out.result.code).toBe('DIGEST_MISMATCH')
    expect(digestOf(tampered.items[0])).not.toBe(tampered.items[0].digest)
  })

  test('laporan berubah saat approve dan dispatch', () => {
    const d = to('DRAFT')
    const a = run(
      d.state,
      { type: 'approve', key: key(), id: d.id },
      ctx({ reportVersion: 'lain' }),
    )
    expect(a.result.ok || a.result.code).toBe('EVIDENCE_CHANGED')
    const p = to('APPROVED')
    const b = run(
      p.state,
      { type: 'dispatch', key: key(), id: p.id },
      ctx({ reportVersion: 'lain' }),
    )
    expect(b.result.ok || b.result.code).toBe('EVIDENCE_CHANGED')
  })

  test('kedaluwarsa', () => {
    for (const status of ['DRAFT', 'APPROVED', 'DISPATCHED'] as const) {
      const { state, id } = to(status)
      const late = ctx({ now: t0 + draftTtlMin * 60000 })
      const out = run(state, { type: 'cancel', key: key(), id }, late)
      expect(out.result.ok || out.result.code).toBe('EXPIRED')
      expect(statusOf(out.state, id)).toBe('EXPIRED')
      const again = run(out.state, { type: 'approve', key: key(), id }, late)
      expect(again.result.ok || again.result.code).toBe('EXPIRED')
      expect(again.state.events.filter((e) => e.action === 'expire')).toHaveLength(1)
    }
    const early = to('DRAFT')
    const ok = run(
      early.state,
      { type: 'approve', key: key(), id: early.id },
      ctx({ now: t0 + draftTtlMin * 60000 - 1 }),
    )
    expect(ok.result.ok).toBeTrue()
  })

  test('semua kandidat offline berakhir FAILED', () => {
    const { rec } = to('FAILED')
    expect(rec.status).toBe('FAILED')
    expect(rec.failReason).toContain('offline')
    expect(rec.results?.every((r) => r.outcome === 'offline_not_sent')).toBeTrue()
  })

  test('pesan pembatalan hanya dari DISPATCHED', () => {
    const d = to('DISPATCHED')
    const c = run(d.state, { type: 'cancel', key: key(), id: d.id })
    if (!c.result.ok) throw new Error()
    expect(c.result.value.cancelCap?.msgType).toBe('Cancel')
    expect(c.result.value.cancelCap?.references).toContain(
      'GEOREACH-TEST-' + Date.parse(d.rec.dispatchedAt!),
    )
    const draft = to('CANCELLED')
    expect(draft.rec.cancelCap).toBeUndefined()
  })

  test('estimasi tidak memengaruhi transisi dan mesin tidak mengimpor analitik', async () => {
    let { state, id } = created({ ...input, estimate: null })
    for (const type of ['approve', 'dispatch'] as const) {
      const out = run(state, { type, key: key(), id })
      expect(out.result.ok).toBeTrue()
      state = out.state
    }
    const src = await Bun.file(import.meta.dir + '/../src/lib/alert.ts').text()
    const imports = src.split('\n').filter((l) => l.startsWith('import'))
    expect(imports.join('\n')).not.toMatch(/analysis|readiness|useTargets|towers/)
  })

  test('transisi gagal tidak menambah event dan kunci', () => {
    const { state, id } = to('DRAFT')
    const out = run(state, { type: 'approve', key: key(), id }, ctx({ stale: true }))
    expect(out.state).toEqual(state)
  })

  test('penyimpan: json rusak, versi asing, batas 20 rekaman', () => {
    expect(parseState('{rusak')).toEqual(emptyState())
    expect(parseState(JSON.stringify({ v: 2, items: [], events: [] }))).toEqual(emptyState())
    expect(parseState(null)).toEqual(emptyState())
    let state = emptyState()
    for (let i = 0; i < 25; i++) state = run(state, { type: 'create', key: key(), input }).state
    expect(state.items).toHaveLength(20)
    expect(parseState(JSON.stringify(state))).toEqual(state)
  })
})

describe('AC-03', () => {
  test('1. menara luar zona dengan footprint beririsan terpilih', () => {
    const c = candidatesOf(cells, zone).find((x) => x.cellId === 'MR-04')
    expect(c?.relation).toBe('menjangkau_zona')
  })

  test('2. menara dalam zona dengan footprint tidak beririsan tidak terpilih', () => {
    const shifted: Cell = {
      id: 'UJI',
      pos: center,
      footprint: [center[0] - 9 / 111.2, center[1]],
      radiusKm: 2,
      online: true,
    }
    expect(candidatesOf([shifted], { ...zone, radiusKm: 5 })).toEqual([])
    const touching: Cell = {
      id: 'BATAS',
      pos: [center[0] - 0.07, center[1]],
      radiusKm: 2,
      online: true,
    }
    const d = km(touching.pos, center)
    expect(candidatesOf([touching], { ...zone, radiusKm: d - 2 })).toEqual([])
    expect(candidatesOf([touching], { ...zone, radiusKm: d - 1.99 })).toHaveLength(1)
  })

  test('3. outage tetap sasaran tetapi tidak disimulasikan terkirim', () => {
    let { state, id } = created({
      ...input,
      cells: cells.map((c) => ({ ...c, online: c.id !== 'MR-02' })),
    })
    expect(state.items[0].candidates.map((c) => c.cellId)).toContain('MR-02')
    state = run(state, { type: 'approve', key: key(), id }).state
    const out = run(state, { type: 'dispatch', key: key(), id })
    if (!out.result.ok) throw new Error()
    const rec = out.result.value
    expect(rec.results?.find((r) => r.cellId === 'MR-02')?.outcome).toBe('offline_not_sent')
    expect(rec.results?.find((r) => r.cellId === 'MR-01')?.outcome).toBe('simulated_sent')
    expect(sentIds(rec)).not.toContain('MR-02')
    expect(coverage(sentIds(rec)).reached).toBeLessThan(coverage(input.ids).reached)
  })

  test('4. geometri, laporan, atau bukti stale diblokir', () => {
    for (const [over, code] of [
      [{ ids: [] }, 'GEOMETRY_MISSING'],
      [{ zone: null }, 'GEOMETRY_MISSING'],
      [{ evidence: null }, 'REPORT_MISSING'],
      [{ evidence: { ...evidence, rekomendasi: ' ' } }, 'REPORT_MISSING'],
      [{ texts: { 'id-ID': '', 'en-US': 'x' } }, 'INVALID_MESSAGE'],
      [{ zone: { ...zone, center: [0, 0] as [number, number] } }, 'NO_CANDIDATE'],
    ] as const) {
      const out = run(emptyState(), {
        type: 'create',
        key: key(),
        input: { ...input, ...over } as Input,
      })
      expect(out.result.ok || out.result.code).toBe(code)
    }
    for (const status of ['DRAFT', 'APPROVED'] as const) {
      const { state, id } = to(status)
      const type = status === 'DRAFT' ? 'approve' : 'dispatch'
      const out = run(state, { type, key: key(), id }, ctx({ stale: true }))
      expect(out.result.ok || out.result.code).toBe('STALE_EVIDENCE')
      expect(statusOf(out.state, id)).toBe(status)
      const cancel = run(state, { type: 'cancel', key: key(), id }, ctx({ stale: true }))
      expect(cancel.result.ok).toBeTrue()
    }
  })

  test('5. tulis tanpa otorisasi gagal', () => {
    const { state, id } = to('DRAFT')
    const publik = ctx({ actor: { role: 'publik', id: 'publik' } })
    for (const cmd of [
      { type: 'create', key: key(), input },
      { type: 'edit', key: key(), id, texts: input.texts },
      { type: 'approve', key: key(), id },
      { type: 'dispatch', key: key(), id },
      { type: 'cancel', key: key(), id },
      { type: 'revise', key: key(), id, input },
    ] as Command[]) {
      const out = run(state, cmd, publik)
      expect(out.result.ok || out.result.code).toBe('FORBIDDEN')
      expect(out.state).toEqual(state)
    }
  })

  test('6. dispatch, cancel, dan revise idempoten', () => {
    let { state, id } = to('APPROVED')
    const k = key()
    const first = run(state, { type: 'dispatch', key: k, id })
    const second = run(first.state, { type: 'dispatch', key: k, id })
    expect(second.result.ok && second.result.replayed).toBeTrue()
    expect(second.state).toEqual(first.state)
    if (first.result.ok && second.result.ok) expect(second.result.value).toEqual(first.result.value)
    expect(first.state.events.filter((e) => e.action === 'dispatch')).toHaveLength(1)
    const other = run(first.state, { type: 'dispatch', key: key(), id })
    expect(other.result.ok || other.result.code).toBe('INVALID_TRANSITION')
    state = first.state
    const ck = key()
    const c1 = run(state, { type: 'cancel', key: ck, id })
    const c2 = run(c1.state, { type: 'cancel', key: ck, id })
    expect(c2.result.ok && c2.result.replayed).toBeTrue()
    expect(c2.state.events.filter((e) => e.action === 'cancel')).toHaveLength(1)
    const rk = key()
    const base = to('DISPATCHED')
    const v1 = run(base.state, { type: 'revise', key: rk, id: base.id, input })
    const v2 = run(v1.state, { type: 'revise', key: rk, id: base.id, input })
    expect(v1.state.items.length).toBe(base.state.items.length + 1)
    expect(v2.state).toEqual(v1.state)
    const conflict = run(v1.state, { type: 'cancel', key: rk, id: base.id })
    expect(conflict.result.ok || conflict.result.code).toBe('IDEMPOTENCY_CONFLICT')
    const missing = run(v1.state, { type: 'cancel', key: '', id: base.id })
    expect(missing.result.ok || missing.result.code).toBe('KEY_REQUIRED')
  })

  test('7. tidak ada transport nyata dan CAP Cancel tetap Test/Private', () => {
    const src = require('node:fs').readFileSync(import.meta.dir + '/../src/lib/alert.ts', 'utf8')
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|node:net|dgram/)
    const d = to('DISPATCHED')
    const c = run(d.state, { type: 'cancel', key: key(), id: d.id })
    if (!c.result.ok) throw new Error()
    const xml = capXml({
      sent: c.result.value.cancelledAt!,
      language: 'id-ID',
      text: 'Pembatalan simulasi',
      ids: input.ids,
      status: 'Level III (Siaga)',
      attribution: 'Data contoh',
      msgType: 'Cancel',
      references: c.result.value.cancelCap!.references,
    })
    expect(xml).toContain('<status>Test</status>')
    expect(xml).toContain('<scope>Private</scope>')
    expect(xml).toContain('<msgType>Cancel</msgType>')
    expect(xml).toContain(banner)
    const result = Bun.spawnSync(['bash', import.meta.dir + '/validate-cap.sh'], {
      stdin: Buffer.from(xml),
    })
    if (!result.success) throw new Error(result.stderr.toString())
  }, 30000)
})
