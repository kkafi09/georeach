import type { Level, Report, Sections, Snapshot, Volcano } from './types'

export const SIM_LABEL = 'GEOREACH — data simulasi'
export const MAGMA_LABEL = 'MAGMA Indonesia, PVMBG'

export type RawFiles = {
  manifest?: unknown
  volcanoList?: unknown
  volcanoStatus?: unknown
  dashboardGunungApi?: unknown
  var?: unknown
}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | undefined =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : undefined
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : d)
const num = (v: unknown) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}
const levelNames = ['Level I (Normal)', 'Level II (Waspada)', 'Level III (Siaga)', 'Level IV (Awas)']

function volcano(v: unknown): Volcano | undefined {
  const o = obj(v)
  if (!o) return
  const lat = num(o.ga_lat_gapi)
  const lon = num(o.ga_lon_gapi)
  const status = num(o.ga_status)
  const code = str(o.ga_code)
  if (!code || lat === undefined || lon === undefined || status === undefined) return
  return {
    ga_code: code,
    ga_nama_gapi: str(o.ga_nama_gapi, code),
    ga_prov_gapi: str(o.ga_prov_gapi),
    ga_kab_gapi: str(o.ga_kab_gapi),
    ga_lat_gapi: lat,
    ga_lon_gapi: lon,
    ga_elev_gapi: num(o.ga_elev_gapi) ?? 0,
    ga_status: status,
    since: { date: str(obj(o.since)?.date) },
  }
}

function levels(v: unknown): Level[] | undefined {
  const list = obj(v)?.latest
  if (!Array.isArray(list) || list.length === 0) return
  const out: Level[] = []
  for (const item of list) {
    const o = obj(item)
    const level = num(o?.level)
    if (!o || level === undefined || !Array.isArray(o.daftar_gunungapi)) return
    const daftar = o.daftar_gunungapi.map((n) => str(n)).filter(Boolean)
    out.push({ level, status: str(o.status, levelNames[level - 1] ?? ''), jumlah: num(o.jumlah) ?? daftar.length, daftar_gunungapi: daftar })
  }
  return out
}

function derivedLevels(active: Volcano[]): Level[] {
  return levelNames.map((status, i) => {
    const daftar_gunungapi = active.filter((g) => g.ga_status === i + 1).map((g) => g.ga_nama_gapi)
    return { level: i + 1, status, jumlah: daftar_gunungapi.length, daftar_gunungapi }
  })
}

function report(v: unknown, statusOf: Map<string, number>): Report | undefined {
  const o = obj(v)
  const ga = obj(o?.gunung_api)
  const lap = obj(o?.laporan_terakhir)
  const code = str(ga?.code)
  if (!code || !lap) return
  const status = num(ga?.status) ?? statusOf.get(code)
  if (status === undefined) return
  // teks rekomendasi dan visual disalin apa adanya
  return {
    gunung_api: { code, status },
    laporan_terakhir: {
      tanggal: str(lap.tanggal),
      noticenumber: str(lap.noticenumber),
      rekomendasi: str(lap.rekomendasi),
      visual: { deskripsi: str(obj(lap.visual)?.deskripsi) },
    },
  }
}

function label(manifest: Obj) {
  const s = str(manifest.source).trim().slice(0, 120)
  return s || undefined
}

export type Normalized = { snapshot: Snapshot; source: string; fetchedAt: string; sections: Sections }

// mengembalikan null bila berkas belum lengkap; pemanggil memakai cadangan sintetis
export function normalize(raw: RawFiles): Normalized | null {
  const manifest = obj(raw.manifest)
  if (!manifest) return null
  const source = label(manifest)
  const fetchedAt = str(manifest.fetchedAt)
  if (!source || !fetchedAt || Number.isNaN(Date.parse(fetchedAt))) return null
  if (!Array.isArray(raw.volcanoList)) return null
  const active = raw.volcanoList.map(volcano).filter((v): v is Volcano => Boolean(v))
  if (active.length === 0) return null
  const statusOf = new Map(active.map((v) => [v.ga_code, v.ga_status]))
  const reports = Array.isArray(raw.var)
    ? raw.var.map((r) => report(r, statusOf)).filter((r): r is Report => Boolean(r))
    : []
  return {
    source,
    fetchedAt,
    // analisis keterpaparan, fasilitas, dan bts selalu dari fixture web
    sections: { active: source, activity: source, reports: reports.length ? source : SIM_LABEL, analysis: SIM_LABEL },
    snapshot: {
      fetchedAt,
      updatedAt: fetchedAt,
      active,
      activity: { latest: levels(raw.volcanoStatus) ?? levels(raw.dashboardGunungApi) ?? derivedLevels(active) },
      reports: { data: reports },
      earthquakes: { data: [] },
      movements: { data: [] },
    },
  }
}
