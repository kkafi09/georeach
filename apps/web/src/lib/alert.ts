import { capReference, validMessage } from './cap'
// mesin murni: waktu, peran, stale, dan versi laporan masuk lewat ctx; tanpa jaringan
export type AlertStatus = 'DRAFT' | 'APPROVED' | 'DISPATCHED' | 'FAILED' | 'CANCELLED' | 'EXPIRED'
export type Role = 'operator' | 'publik'
export type Actor = { role: Role; id: string }
export type Lang = 'id-ID' | 'en-US'
type Point = [number, number]
export type Cell = { id: string; pos: Point; radiusKm: number; online: boolean; footprint?: Point }
export type Zone = { center: Point; radiusKm: number; version: string }
export type Candidate = {
  cellId: string
  relation: 'dalam_zona' | 'menjangkau_zona'
  online: boolean
}
export type CellResult = { cellId: string; outcome: 'simulated_sent' | 'offline_not_sent' }
export type Evidence = {
  origin: 'synthetic' | 'recorded' | 'live' | 'unknown'
  sourceLabel: string
  level: number
  levelLabel: string
  noticenumber?: string
  tanggal?: string
  rekomendasi: string
}
export type Estimate = { reached: number; blind: number; label: string }
export type AlertRecord = {
  id: string
  revision: number
  revisionOf?: string
  status: AlertStatus
  mode: 'sandbox'
  cap: { status: 'Test'; scope: 'Private' }
  texts: Record<Lang, string>
  digest: string
  reportVersion: string
  geometryVersion: string
  evidence: Evidence
  candidates: Candidate[]
  estimate: Estimate | null
  createdAt: string
  createdBy: string
  expiresAt: string
  approvedAt?: string
  approvedBy?: string
  dispatchKey?: string
  dispatchedAt?: string
  results?: CellResult[]
  failReason?: string
  cancelKey?: string
  cancelledAt?: string
  cancelCap?: { msgType: 'Cancel'; references: string }
}
export type Action = 'create' | 'edit' | 'approve' | 'dispatch' | 'cancel' | 'revise'
export type AlertEvent = {
  at: string
  actor: string
  action: Action | 'expire'
  alertId: string
  from: AlertStatus | null
  to: AlertStatus
  key?: string
}
type Seen = { action: Action; target: string; result: string }
export type AlertState = {
  v: 1
  seq: number
  items: AlertRecord[]
  keys: Record<string, Seen>
  events: AlertEvent[]
}
export type ErrorCode =
  | 'FORBIDDEN'
  | 'REPORT_MISSING'
  | 'GEOMETRY_MISSING'
  | 'INVALID_MESSAGE'
  | 'NO_CANDIDATE'
  | 'EXPIRED'
  | 'STALE_EVIDENCE'
  | 'EVIDENCE_CHANGED'
  | 'DIGEST_MISMATCH'
  | 'KEY_REQUIRED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'INVALID_TRANSITION'
  | 'NOT_FOUND'
export type Result =
  | { ok: true; value: AlertRecord; replayed: boolean }
  | { ok: false; code: ErrorCode; message: string }
export type Input = {
  texts: Record<Lang, string>
  evidence: Evidence | null
  zone: Zone | null
  ids: string[]
  cells: Cell[]
  estimate?: Estimate | null
}
export type Command =
  | { type: 'create'; key: string; input: Input }
  | { type: 'edit'; key: string; id: string; texts: Record<Lang, string> }
  | { type: 'approve'; key: string; id: string }
  | { type: 'dispatch'; key: string; id: string }
  | { type: 'cancel'; key: string; id: string }
  | { type: 'revise'; key: string; id: string; input: Input }
export type Ctx = {
  now: number
  actor: Actor
  stale: boolean
  reportVersion: string | null
  offline?: string[]
}
// asumsi demo, bukan angka dari prd/fsd
export const draftTtlMin = 60
export const maxItems = 20
export const maxEvents = 200
export const statusLabel: Record<AlertStatus, string> = {
  DRAFT: 'Draf',
  APPROVED: 'Disetujui',
  DISPATCHED: 'Terkirim (simulasi)',
  FAILED: 'Gagal',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Kedaluwarsa',
}
export const errorText: Record<ErrorCode, string> = {
  FORBIDDEN: 'Hanya peran Operator demo yang dapat mengubah pesan.',
  REPORT_MISSING: 'Laporan sumber tidak tersedia.',
  GEOMETRY_MISSING: 'Sasaran tidak tersedia. Pilih BTS pada halaman sasaran.',
  INVALID_MESSAGE:
    'Isi pesan dengan huruf dan tanda baca biasa, tanpa karakter kontrol atau emoji.',
  NO_CANDIDATE: 'Tidak ada BTS yang menjangkau zona sasaran.',
  EXPIRED: 'Pesan kedaluwarsa dan tidak dapat diproses.',
  STALE_EVIDENCE:
    'Ditolak: data sumber kedaluwarsa. Perbarui data sebelum menyetujui atau mengirim.',
  EVIDENCE_CHANGED:
    'Ditolak: laporan sumber berubah sejak draf dibuat. Buat revisi dari laporan terbaru.',
  DIGEST_MISMATCH: 'Ditolak: isi draf tidak sama dengan yang disetujui. Buat revisi.',
  KEY_REQUIRED: 'Kunci idempotensi wajib.',
  IDEMPOTENCY_CONFLICT: 'Aksi ini tidak berlaku untuk status saat ini.',
  INVALID_TRANSITION: 'Aksi ini tidak berlaku untuk status saat ini.',
  NOT_FOUND: 'Pesan tidak ditemukan.',
}
const allowed: Record<Exclude<Action, 'create'>, AlertStatus[]> = {
  edit: ['DRAFT'],
  approve: ['DRAFT'],
  dispatch: ['APPROVED'],
  cancel: ['DRAFT', 'APPROVED', 'DISPATCHED'],
  revise: ['APPROVED', 'DISPATCHED', 'FAILED', 'EXPIRED'],
}
const live: AlertStatus[] = ['DRAFT', 'APPROVED', 'DISPATCHED']
export const emptyState = (): AlertState => ({ v: 1, seq: 0, items: [], keys: {}, events: [] })

export function sha256(text: string) {
  const primes: number[] = []
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n)
  const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0
  const k = primes.map((p) => frac(Math.cbrt(p)))
  let h = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)))
  const bytes = new TextEncoder().encode(text)
  const size = ((bytes.length + 9 + 63) >> 6) << 6
  const buf = new Uint8Array(size)
  buf.set(bytes)
  buf[bytes.length] = 0x80
  const view = new DataView(buf.buffer)
  view.setUint32(size - 8, Math.floor((bytes.length * 8) / 2 ** 32))
  view.setUint32(size - 4, (bytes.length * 8) >>> 0)
  const w = new Uint32Array(64)
  const r = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let i = 0; i < size; i += 64) {
    for (let t = 0; t < 64; t++) {
      if (t < 16) w[t] = view.getUint32(i + t * 4)
      else {
        const a = w[t - 15],
          b = w[t - 2]
        w[t] =
          w[t - 16] +
          (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) +
          w[t - 7] +
          (r(b, 17) ^ r(b, 19) ^ (b >>> 10))
      }
    }
    let [a, b, c, d, e, f, g, x] = h
    for (let t = 0; t < 64; t++) {
      const t1 = (x + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + k[t] + w[t]) >>> 0
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      x = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    const next = [a, b, c, d, e, f, g, x]
    h = h.map((v, j) => (v + next[j]) >>> 0)
  }
  return h.map((v) => v.toString(16).padStart(8, '0')).join('')
}
export const reportVersion = (e: Pick<Evidence, 'noticenumber' | 'tanggal' | 'rekomendasi'>) =>
  [e.noticenumber ?? '', e.tanggal ?? '', sha256(e.rekomendasi).slice(0, 12)].join('|')
export const digestOf = (
  r: Pick<AlertRecord, 'texts' | 'reportVersion' | 'geometryVersion' | 'candidates'>,
) =>
  sha256(
    JSON.stringify([
      r.texts['id-ID'],
      r.texts['en-US'],
      r.reportVersion,
      r.geometryVersion,
      r.candidates.map((c) => c.cellId),
    ]),
  )

export function km([lat1, lon1]: Point, [lat2, lon2]: Point) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(a))
}
// sentuhan tepat di batas tidak dihitung sebagai irisan
export function candidatesOf(cells: Cell[], zone: Zone): Candidate[] {
  return cells
    .filter((c) => km(c.footprint ?? c.pos, zone.center) < c.radiusKm + zone.radiusKm - 1e-9)
    .map((c) => ({
      cellId: c.id,
      relation: km(c.pos, zone.center) <= zone.radiusKm ? 'dalam_zona' : 'menjangkau_zona',
      online: c.online,
    }))
}
export const sentIds = (r: AlertRecord) =>
  (r.results ?? []).filter((x) => x.outcome === 'simulated_sent').map((x) => x.cellId)

export function expire(state: AlertState, now: number): AlertState {
  const due = state.items.filter((r) => live.includes(r.status) && now >= Date.parse(r.expiresAt))
  if (!due.length) return state
  const at = new Date(now).toISOString()
  return {
    ...state,
    items: state.items.map((r) => (due.includes(r) ? { ...r, status: 'EXPIRED' } : r)),
    events: [
      ...due.map((r): AlertEvent => ({
        at,
        actor: 'sistem',
        action: 'expire',
        alertId: r.id,
        from: r.status,
        to: 'EXPIRED',
      })),
      ...state.events,
    ].slice(0, maxEvents),
  }
}

function build(state: AlertState, input: Input, ctx: Ctx, base?: AlertRecord) {
  const { evidence, zone, ids, texts } = input
  if (!evidence?.rekomendasi.trim()) return 'REPORT_MISSING' as const
  if (!zone || !ids.length) return 'GEOMETRY_MISSING' as const
  if (!validMessage(texts['id-ID']) || !validMessage(texts['en-US']))
    return 'INVALID_MESSAGE' as const
  const candidates = candidatesOf(
    input.cells.filter((c) => ids.includes(c.id)),
    zone,
  )
  if (!candidates.length) return 'NO_CANDIDATE' as const
  const seq = state.seq + 1
  const draft = {
    texts: { ...texts },
    reportVersion: reportVersion(evidence),
    geometryVersion: [zone.version, ...[...ids].sort()].join('|'),
    candidates,
  }
  const record: AlertRecord = {
    id: 'SBX-' + String(seq).padStart(4, '0'),
    revision: 1,
    revisionOf: base?.id,
    status: 'DRAFT',
    mode: 'sandbox',
    cap: { status: 'Test', scope: 'Private' },
    ...draft,
    digest: digestOf(draft),
    evidence: { ...evidence },
    estimate: input.estimate ?? null,
    createdAt: new Date(ctx.now).toISOString(),
    createdBy: ctx.actor.id,
    expiresAt: new Date(ctx.now + draftTtlMin * 60000).toISOString(),
  }
  return { seq, record }
}

export function apply(
  prev: AlertState,
  cmd: Command,
  ctx: Ctx,
): { state: AlertState; result: Result } {
  // kedaluwarsa dievaluasi malas sebelum tiap aksi; kegagalan aksi mengembalikan state ini tanpa event baru
  const state = expire(prev, ctx.now)
  const fail = (code: ErrorCode) => ({
    state,
    result: { ok: false as const, code, message: errorText[code] },
  })
  if (ctx.actor.role !== 'operator') return fail('FORBIDDEN')
  if (!cmd.key) return fail('KEY_REQUIRED')
  const target = cmd.type === 'create' ? '' : cmd.id
  const seen = state.keys[cmd.key]
  if (seen) {
    if (seen.action !== cmd.type || seen.target !== target) return fail('IDEMPOTENCY_CONFLICT')
    const value = state.items.find((r) => r.id === seen.result)
    if (!value) return fail('NOT_FOUND')
    return { state, result: { ok: true, value, replayed: true } }
  }
  const at = new Date(ctx.now).toISOString()
  const commit = (record: AlertRecord, from: AlertStatus | null, seq = state.seq) => ({
    state: {
      v: 1 as const,
      seq,
      items: (from === null
        ? [record, ...state.items]
        : state.items.map((r) => (r.id === record.id ? record : r))
      ).slice(0, maxItems),
      keys: { ...state.keys, [cmd.key]: { action: cmd.type, target, result: record.id } },
      events: [
        {
          at,
          actor: ctx.actor.id,
          action: cmd.type,
          alertId: record.id,
          from,
          to: record.status,
          key: cmd.key,
        },
        ...state.events,
      ].slice(0, maxEvents),
    },
    result: { ok: true as const, value: record, replayed: false },
  })
  if (cmd.type === 'create') {
    const made = build(state, cmd.input, ctx)
    return typeof made === 'string' ? fail(made) : commit(made.record, null, made.seq)
  }
  const rec = state.items.find((r) => r.id === cmd.id)
  if (!rec) return fail('NOT_FOUND')
  if (rec.status === 'EXPIRED' && cmd.type !== 'revise') return fail('EXPIRED')
  if (!allowed[cmd.type].includes(rec.status)) return fail('INVALID_TRANSITION')
  const evidenceOk = (): ErrorCode | null =>
    ctx.stale
      ? 'STALE_EVIDENCE'
      : ctx.reportVersion !== rec.reportVersion
        ? 'EVIDENCE_CHANGED'
        : digestOf(rec) !== rec.digest
          ? 'DIGEST_MISMATCH'
          : null
  switch (cmd.type) {
    case 'edit': {
      if (!validMessage(cmd.texts['id-ID']) || !validMessage(cmd.texts['en-US']))
        return fail('INVALID_MESSAGE')
      const next = { ...rec, texts: { ...cmd.texts }, revision: rec.revision + 1 }
      return commit({ ...next, digest: digestOf(next) }, rec.status)
    }
    case 'approve': {
      const code = evidenceOk()
      if (code) return fail(code)
      return commit(
        { ...rec, status: 'APPROVED', approvedAt: at, approvedBy: ctx.actor.id },
        rec.status,
      )
    }
    case 'dispatch': {
      const code = evidenceOk()
      if (code) return fail(code)
      const off = ctx.offline ?? []
      const results = rec.candidates.map((c): CellResult => ({
        cellId: c.cellId,
        outcome: c.online && !off.includes(c.cellId) ? 'simulated_sent' : 'offline_not_sent',
      }))
      const sent = results.some((x) => x.outcome === 'simulated_sent')
      return commit(
        {
          ...rec,
          status: sent ? 'DISPATCHED' : 'FAILED',
          dispatchKey: cmd.key,
          dispatchedAt: at,
          results,
          failReason: sent ? undefined : 'Simulasi gagal: semua sel kandidat offline.',
        },
        rec.status,
      )
    }
    case 'cancel':
      // pembatalan tidak diblokir stale agar selalu bisa dilakukan
      return commit(
        {
          ...rec,
          status: 'CANCELLED',
          cancelKey: cmd.key,
          cancelledAt: at,
          cancelCap:
            rec.status === 'DISPATCHED' && rec.dispatchedAt
              ? { msgType: 'Cancel', references: capReference(rec.dispatchedAt) }
              : undefined,
        },
        rec.status,
      )
    case 'revise': {
      const made = build(state, { ...cmd.input, texts: rec.texts }, ctx, rec)
      return typeof made === 'string' ? fail(made) : commit(made.record, null, made.seq)
    }
  }
}

const statuses = Object.keys(statusLabel)
export function parseState(raw: string | null): AlertState {
  try {
    const s = JSON.parse(raw ?? '')
    if (s?.v !== 1 || !Array.isArray(s.items) || !Array.isArray(s.events)) return emptyState()
    const items = s.items
      .filter(
        (r: AlertRecord) =>
          r &&
          typeof r.id === 'string' &&
          statuses.includes(r.status) &&
          typeof r.texts?.['id-ID'] === 'string' &&
          typeof r.texts?.['en-US'] === 'string' &&
          Array.isArray(r.candidates) &&
          typeof r.expiresAt === 'string' &&
          r.evidence,
      )
      .slice(0, maxItems)
    return {
      v: 1,
      seq: Number.isInteger(s.seq) ? s.seq : items.length,
      items,
      keys: s.keys && typeof s.keys === 'object' ? s.keys : {},
      events: s.events
        .filter((e: AlertEvent) => e && typeof e.alertId === 'string')
        .slice(0, maxEvents),
    }
  } catch {
    return emptyState()
  }
}
export const storeKey = 'gr-alerts-v1'
export const offlineKey = 'gr-cells-off'
export function loadAlerts() {
  try {
    return parseState(localStorage.getItem(storeKey))
  } catch {
    return emptyState()
  }
}
export function saveAlerts(state: AlertState) {
  try {
    localStorage.setItem(storeKey, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
export function loadOffline(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(offlineKey) ?? '[]')
    return Array.isArray(ids) ? ids.filter((i) => typeof i === 'string') : []
  } catch {
    return []
  }
}
export function saveOffline(ids: string[]) {
  try {
    localStorage.setItem(offlineKey, JSON.stringify(ids))
  } catch {
    // tetap di memori sesi
  }
}
