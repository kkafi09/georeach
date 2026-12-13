import type { Point } from '../types'
export const center: Point = [-7.54, 110.446]
export const radius = 5
type Site = {
  name: string
  kind: 'Sekolah' | 'Kesehatan'
  village: string
  residents: number
  km: number
  pos: Point
  area: Point[]
}
export const sites: Site[] = [
  {
    name: 'SD Simulasi 01',
    kind: 'Sekolah',
    village: 'Utara',
    residents: 2870,
    km: 2.9,
    pos: [-7.515, 110.452],
    area: [
      [-7.503, 110.43],
      [-7.51, 110.468],
      [-7.535, 110.457],
      [-7.529, 110.427],
    ],
  },
  {
    name: 'Klinik Simulasi 02',
    kind: 'Kesehatan',
    village: 'Barat',
    residents: 2160,
    km: 3.1,
    pos: [-7.545, 110.418],
    area: [
      [-7.528, 110.409],
      [-7.539, 110.435],
      [-7.566, 110.426],
      [-7.554, 110.41],
    ],
  },
  {
    name: 'SMP Simulasi 03',
    kind: 'Sekolah',
    village: 'Timur',
    residents: 4180,
    km: 3.7,
    pos: [-7.55, 110.478],
    area: [
      [-7.531, 110.467],
      [-7.536, 110.486],
      [-7.564, 110.477],
      [-7.554, 110.458],
    ],
  },
  {
    name: 'Puskesmas Simulasi 04',
    kind: 'Kesehatan',
    village: 'Selatan',
    residents: 3630,
    km: 4.1,
    pos: [-7.576, 110.455],
    area: [
      [-7.555, 110.441],
      [-7.56, 110.456],
      [-7.575, 110.469],
      [-7.582, 110.44],
    ],
  },
]
export const roads: { km: number; path: Point[] }[] = [
  {
    km: 7.3,
    path: [
      [-7.516, 110.452],
      [-7.527, 110.471],
      [-7.55, 110.478],
      [-7.576, 110.455],
    ],
  },
  {
    km: 5.2,
    path: [
      [-7.545, 110.418],
      [-7.561, 110.425],
      [-7.576, 110.455],
    ],
  },
]
export const total = sites.reduce((n, s) => n + s.residents, 0)
// asumsi skenario, bukan hasil pengukuran
export const range = { min: Math.round(total * 0.8), base: total, max: Math.round(total * 1.1) }
const critical: Record<string, number> = { Kesehatan: 40, Sekolah: 30 }
// ips 0-100: kedekatan ke kawah (maks 60) ditambah kritikalitas fasilitas
export function ips({ km, kind }: { km?: number; kind?: string }) {
  const weight = critical[kind ?? '']
  if (km === undefined || weight === undefined) return null
  const near = Math.round(60 * Math.max(0, 1 - km / radius))
  return { score: near + weight, near, weight }
}
