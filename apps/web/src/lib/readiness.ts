export const version = 'drs-1'
export const staleDays = 30
export const dimensions = [
  { key: 'komunikasi', name: 'Komunikasi', weight: 0.25 },
  { key: 'infrastruktur', name: 'Kesiapan infrastruktur', weight: 0.25 },
  { key: 'evakuasi', name: 'Perencanaan evakuasi', weight: 0.2 },
  { key: 'masyarakat', name: 'Kesiapan masyarakat', weight: 0.15 },
  { key: 'sumber', name: 'Sumber daya darurat', weight: 0.15 },
] as const
export type DimensionKey = (typeof dimensions)[number]['key']
export type Answer = 'yes' | 'no' | 'unknown' | 'not_applicable'
export type Item = {
  id: string
  dimension: DimensionKey
  label: string
  answer: Answer
  note: string
  reason?: string
  source: string
  checked_at: string
}
export type Outstanding = { item: Item; why: 'belum' | 'tidak diketahui' | 'kedaluwarsa' }
const round = (n: number) => Math.round(n * 10) / 10
const percent = (part: number, whole: number) => (whole ? round((part / whole) * 100) : null)
export function isStale(item: Item, now: number) {
  const age = now - Date.parse(item.checked_at)
  return !(age >= 0 && age <= staleDays * 86400000)
}
export function scoreVillage(checklist: Item[], now: number) {
  for (const i of checklist)
    if (i.answer === 'not_applicable' && !i.reason?.trim())
      throw new Error('Butir "tidak berlaku" wajib punya alasan: ' + i.id)
  const applicable = checklist.filter((i) => i.answer !== 'not_applicable')
  // bukti kedaluwarsa diperlakukan sama dengan tidak diketahui
  const current = (i: Item) => i.answer !== 'unknown' && !isStale(i, now)
  const parts = dimensions.map((d) => {
    const all = applicable.filter((i) => i.dimension === d.key)
    const known = all.filter(current)
    return {
      ...d,
      applicable: all.length,
      known: known.length,
      score: percent(known.filter((i) => i.answer === 'yes').length, known.length),
      completeness: percent(known.length, all.length),
    }
  })
  const complete = parts.every((d) => d.applicable > 0 && d.known === d.applicable)
  // tidak ada normalisasi bobot: satu celah membuat skor keseluruhan tidak terbit
  const overall = complete ? round(parts.reduce((n, d) => n + d.weight * d.score!, 0)) : null
  const scored = parts.filter((d) => d.score !== null)
  const lowest = Math.min(...scored.map((d) => d.score!))
  const outstanding: Outstanding[] = applicable
    .filter((i) => !current(i) || i.answer === 'no')
    .map((item) => ({
      item,
      why:
        item.answer === 'unknown'
          ? 'tidak diketahui'
          : isStale(item, now)
            ? 'kedaluwarsa'
            : 'belum',
    }))
  return {
    overall,
    dimensions: parts,
    completeness: percent(applicable.filter(current).length, applicable.length),
    weakest: lowest < 100 ? scored.filter((d) => d.score === lowest).map((d) => d.name) : [],
    outstanding,
    version,
    computedAt: new Date(now).toISOString(),
  }
}
// kelas [0,40) [40,60) [60,80) [80,100]
export const bandLabels = ['0 – <40', '40 – <60', '60 – <80', '80 – 100']
export const band = (score: number) => (score < 40 ? 0 : score < 60 ? 1 : score < 80 ? 2 : 3)
