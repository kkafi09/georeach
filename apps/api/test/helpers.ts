import { loadConfig } from '../src/config'
import type { Clock, FetchLike } from '../src/magma/client'

export const config = (env: Record<string, string> = {}) => loadConfig({ ALLOWED_ORIGINS: 'https://georeach.example', ...env })

export function fakeClock(start = Date.parse('2026-12-13T14:00:00Z')): Clock & { t: number; slept: number[] } {
  const c = {
    t: start,
    slept: [] as number[],
    now: () => c.t,
    sleep: async (ms: number) => {
      c.slept.push(ms)
      c.t += ms
    },
  }
  return c
}

export const TOKEN = 'tok-ABCDEFGHIJKLMNOP'
export const APP_ID = '11111111-2222-4333-8444-555555555555'
export const APP_SECRET = 'sk-ZYXWVUTSRQPONMLK'

export const volcanoList = [
  { ga_code: 'MER', ga_nama_gapi: 'Merapi', ga_kab_gapi: 'Sleman', ga_prov_gapi: 'DIY', ga_elev_gapi: 2968.0, ga_lat_gapi: -7.542, ga_lon_gapi: 110.442, ga_status: 3, since: { date: '2026-11-01', timezone: 'Asia/Jakarta' } },
  { ga_code: 'AGU', ga_nama_gapi: 'Agung', ga_kab_gapi: 'Karangasem', ga_prov_gapi: 'Bali', ga_elev_gapi: 3142, ga_lat_gapi: -8.342, ga_lon_gapi: 115.508, ga_status: 1, since: { date: '2026-12-12' } },
]
export const volcanoStatus = {
  url: '',
  latest: [
    { level: 1, status: 'Level I (Normal)', jumlah: 1, daftar_gunungapi: ['Agung'] },
    { level: 2, status: 'Level II (Waspada)', jumlah: 0, daftar_gunungapi: [] },
    { level: 3, status: 'Level III (Siaga)', jumlah: 1, daftar_gunungapi: ['Merapi'] },
    { level: 4, status: 'Level IV (Awas)', jumlah: 0, daftar_gunungapi: [] },
  ],
}
export const REKOM = '1. Tidak melakukan aktivitas pada daerah potensi bahaya sejauh maksimal 7 km.\n2. Waspadai lahar.'
export const vars = [
  { gunung_api: { code: 'MER', nama: 'Merapi', status: 3 }, laporan_terakhir: { noticenumber: '202612130600', tanggal: '2026-12-13', visual: { deskripsi: 'Asap putih tipis.' }, rekomendasi: REKOM } },
]

type Call = { url: string; init: RequestInit }
// klien tiruan: tidak pernah menyentuh jaringan
export function fakeMagma(opts: { login?: () => Response; v2?: (path: string) => Response } = {}) {
  const calls: Call[] = []
  const json = (b: unknown, status = 200, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', ...headers } })
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init })
    const u = new URL(url)
    if (u.pathname.endsWith('/api/login/stakeholder'))
      return opts.login?.() ?? json({ token: TOKEN, type: 'Bearer', days_remaining: 1, expired_at: '2026-12-13' })
    const path = u.pathname.replace(/^\/data/, '')
    if (opts.v2) return opts.v2(path)
    if (path === '/api/v2/volcano/list') return json(volcanoList)
    if (path === '/api/v2/volcano/list/status') return json(volcanoStatus)
    if (path === '/api/v2/volcano/var') return json(vars)
    return json({ message: 'not found' }, 404)
  }
  const logins = () => calls.filter((c) => c.url.includes('/login/')).length
  return { fetch, calls, logins, json }
}
