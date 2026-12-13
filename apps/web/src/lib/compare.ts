import type { Snapshot, Volcano } from './api/types'
export type Verdict = 'supported' | 'contradicted' | 'outdated' | 'unverified' | 'ambiguous'
export const verdictLabel: Record<Verdict, string> = {
  supported: 'Didukung data',
  contradicted: 'Bertentangan dengan data',
  outdated: 'Usang (kedaluwarsa)',
  unverified: 'Belum dapat diverifikasi',
  ambiguous: 'Ambigu',
}
// catatan level resmi bertanda waktu; since.date tidak pernah dipakai sebagai catatan level (plan 038 D1)
export type LevelRecord = { level: number; date: string; source: string }
export type Result = { verdict: Verdict; reason: string; scope: string }
const out = (verdict: Verdict, reason: string, scope = 'Hanya data yang tersedia.'): Result => ({
  verdict,
  reason,
  scope,
})
const wibDate = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10)
const prediction = /\b(akan|bakal|diprediksi|kemungkinan|naik ke|turun ke)\b/
const present = /\b(saat ini|sekarang|kini|hari ini)$/

export function latestRecord(data: Snapshot, g: Volcano): LevelRecord | undefined {
  const date = data.reports.data.find((r) => r.gunung_api.code === g.ga_code)?.laporan_terakhir
    .tanggal
  return date ? { level: g.ga_status, date, source: 'VAR' } : undefined
}

export function compare(
  data: Snapshot,
  g: Volcano,
  claim: string,
  time: string,
  history: LevelRecord[] = [],
): Result {
  const text = claim.trim()
  if (!text || text.length > 1000)
    return out('ambiguous', 'Klaim kosong atau lebih dari 1.000 karakter.')
  const normalized = text.toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '')
  const prefix = 'gunung ' + g.ga_nama_gapi.toLowerCase() + ' '
  if (!normalized.startsWith(prefix))
    return out('ambiguous', 'Nama gunung api pada klaim tidak sama dengan gunung yang dipilih.')
  if (prediction.test(normalized))
    return out(
      'unverified',
      'Klaim berisi prediksi atau perubahan ke depan.',
      'Di luar cakupan: prediksi.',
    )
  const suffix = normalized
    .slice(prefix.length)
    .replace(/^masih /, '')
    .replace(present, '')
    .trim()
  const match = data.activity.latest.find((l) => {
    const label = l.status.toLowerCase()
    return [label, label.split(' (')[0], label.match(/\((.*)\)/)?.[1]].includes(suffix)
  })
  if (!match)
    return out('unverified', 'Status pada klaim tidak ditemukan pada daftar level sumber.')
  const latest = latestRecord(data, g)
  const records = [...history, ...(latest ? [latest] : [])].toSorted((a, b) =>
    a.date.localeCompare(b.date),
  )
  if (!time) {
    const scope =
      'Waktu klaim tidak disebut, dibandingkan dengan data diambil ' + data.fetchedAt + '.'
    if (match.level === g.ga_status)
      return out('supported', 'Level pada klaim sama dengan level terkini pada data.', scope)
    // usang hanya bila level klaim pernah tercatat lalu digantikan catatan resmi yang lebih baru (D2)
    const old = records.findLast((r) => r.level === match.level)
    const newer = old && records.find((r) => r.date > old.date && r.level !== match.level)
    if (old && newer)
      return out(
        'outdated',
        'Level itu pernah tercatat resmi (' +
          old.source +
          ' ' +
          old.date +
          '), tetapi sudah digantikan catatan yang lebih baru (' +
          newer.source +
          ' ' +
          newer.date +
          ').',
        scope,
      )
    return out('contradicted', 'Level terkini pada data berbeda dari klaim.', scope)
  }
  const at = Date.parse(time)
  if (!Number.isFinite(at)) return out('ambiguous', 'Waktu klaim tidak dapat dibaca.')
  if (at > Date.parse(data.updatedAt))
    return out('unverified', 'Waktu klaim lebih baru dari data yang tersedia.')
  // bukti langsung hanya catatan level pada tanggal kalender WIB yang sama (D4)
  const day = wibDate(at)
  const same = records.findLast((r) => r.date === day)
  if (!same)
    return out(
      'unverified',
      'Tidak ada catatan level bertanda waktu untuk ' + day + ' pada data.',
      'Riwayat level hanya memuat catatan yang tersedia pada data.',
    )
  const scope = 'Dibandingkan dengan ' + same.source + ' tanggal ' + same.date + '.'
  return match.level === same.level
    ? out('supported', 'Level pada klaim sama dengan catatan resmi pada tanggal klaim.', scope)
    : out('contradicted', 'Catatan resmi pada tanggal klaim menyebut level berbeda.', scope)
}
