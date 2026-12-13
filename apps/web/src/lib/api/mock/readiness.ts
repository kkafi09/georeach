import { scoreVillage, type Answer, type DimensionKey, type Item } from '../../readiness'
import { sites } from './analysis'
const questions: [string, DimensionKey, string][] = [
  ['kom-cadangan', 'komunikasi', 'Komunikasi cadangan diuji'],
  ['kom-kontak', 'komunikasi', 'Daftar kontak relawan diperbarui'],
  ['inf-mitigasi', 'infrastruktur', 'Mitigasi fasilitas kritis ditinjau'],
  ['inf-akses', 'infrastruktur', 'Akses jalan ke titik kumpul ditinjau'],
  ['eva-rencana', 'evakuasi', 'Rencana evakuasi ditinjau'],
  ['eva-titik', 'evakuasi', 'Titik kumpul ditandai'],
  ['mas-simulasi', 'masyarakat', 'Simulasi evakuasi tercatat'],
  ['mas-sosialisasi', 'masyarakat', 'Sosialisasi warga tercatat'],
  ['sum-inventaris', 'sumber', 'Inventaris darurat diverifikasi'],
  ['sum-logistik', 'sumber', 'Penanggung jawab logistik ditunjuk'],
]
const codes: Record<string, Answer> = {
  y: 'yes',
  n: 'no',
  u: 'unknown',
  x: 'not_applicable',
}
// satu huruf per butir, urut sesuai daftar di atas
const scenario: Record<string, string> = {
  Utara: 'yyyyyxyyyn',
  Barat: 'nnynnnnynn',
  Timur: 'ynyynyynyn',
  Selatan: 'yyuyynynyy',
}
export const villages = sites.map((s) => s.village)
// tanggal relatif agar skenario sintetis tidak kedaluwarsa dengan sendirinya
const checked = () => new Date(Date.now() - 12 * 86400000).toISOString()
const fixture = (village: string): Item[] =>
  questions.map(([id, dimension, label], i) => {
    const answer = codes[scenario[village][i]]
    return {
      id,
      dimension,
      label,
      answer,
      note: answer === 'unknown' ? 'Bukti belum dikumpulkan.' : 'Catatan contoh.',
      reason: answer === 'not_applicable' ? 'Contoh: satu titik kumpul bersama.' : undefined,
      source: 'Checklist demo sintetis',
      checked_at: checked(),
    }
  })
type Edit = Pick<Item, 'answer' | 'note' | 'reason' | 'checked_at'>
type Edits = Record<string, Record<string, Edit>>
const key = 'gr-readiness'
function edits(): Edits {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}')
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}
function valid(e: Edit | undefined): e is Edit {
  return (
    !!e &&
    Object.values(codes).includes(e.answer) &&
    typeof e.note === 'string' &&
    typeof e.checked_at === 'string' &&
    (e.answer !== 'not_applicable' || (typeof e.reason === 'string' && !!e.reason.trim()))
  )
}
export function loadChecklist(village: string) {
  const saved = edits()[village]
  return fixture(village).map((item) => {
    const e = saved?.[item.id]
    return valid(e) ? { ...item, ...e } : item
  })
}
export const scoreAll = () =>
  villages.map((village) => ({
    village,
    checklist: loadChecklist(village),
    result: scoreVillage(loadChecklist(village), Date.now()),
  }))
// hanya disimpan di perangkat ini
export function saveAnswer(village: string, id: string, answer: Answer, note: string) {
  const all = edits()
  all[village] = {
    ...all[village],
    [id]: {
      answer,
      note,
      reason: answer === 'not_applicable' ? note : undefined,
      checked_at: new Date().toISOString(),
    },
  }
  localStorage.setItem(key, JSON.stringify(all))
}
export const resetAnswers = () => localStorage.removeItem(key)
