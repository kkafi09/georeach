import type { Snapshot } from '../types'
const rows: [string, string, string, string, number, number, number, number][] = [
  ['MER', 'Merapi', 'Jawa Tengah', 'Magelang', -7.54, 110.446, 2930, 3],
  ['KRA', 'Krakatau', 'Lampung', 'Lampung Selatan', -6.102, 105.423, 157, 2],
  ['SMR', 'Semeru', 'Jawa Timur', 'Lumajang', -8.108, 112.922, 3676, 4],
  ['AGU', 'Agung', 'Bali', 'Karangasem', -8.343, 115.508, 3142, 1],
  ['MAR', 'Marapi', 'Sumatera Barat', 'Agam', -0.381, 100.473, 2891, 2],
  ['SIN', 'Sinabung', 'Sumatera Utara', 'Karo', 3.17, 98.392, 2460, 2],
  ['IBU', 'Ibu', 'Maluku Utara', 'Halmahera Barat', 1.488, 127.63, 1325, 3],
  ['RUA', 'Ruang', 'Sulawesi Utara', 'Kepulauan Sitaro', 2.303, 125.37, 725, 1],
  ['RIN', 'Rinjani', 'Nusa Tenggara Barat', 'Lombok Timur', -8.42, 116.47, 3726, 1],
  ['BRO', 'Bromo', 'Jawa Timur', 'Probolinggo', -7.942, 112.95, 2329, 2],
  ['KER', 'Kerinci', 'Jambi', 'Kerinci', -1.697, 101.264, 3805, 2],
  ['DIE', 'Dieng', 'Jawa Tengah', 'Banjarnegara', -7.2, 109.92, 2565, 1],
]
const active = rows.map(
  (
    [
      ga_code,
      ga_nama_gapi,
      ga_prov_gapi,
      ga_kab_gapi,
      ga_lat_gapi,
      ga_lon_gapi,
      ga_elev_gapi,
      ga_status,
    ],
    i,
  ) => ({
    ga_code,
    ga_nama_gapi,
    ga_prov_gapi,
    ga_kab_gapi,
    ga_lat_gapi,
    ga_lon_gapi,
    ga_elev_gapi,
    ga_status,
    since: { date: '2026-12-' + String(12 - i).padStart(2, '0') },
  }),
)
const latest = [
  'Level I (Normal)',
  'Level II (Waspada)',
  'Level III (Siaga)',
  'Level IV (Awas)',
].map((status, i) => {
  const daftar_gunungapi = active.filter((g) => g.ga_status === i + 1).map((g) => g.ga_nama_gapi)
  return { level: i + 1, status, jumlah: daftar_gunungapi.length, daftar_gunungapi }
})
export const fixture: Snapshot = {
  fetchedAt: '2026-12-13T14:05:00+07:00',
  updatedAt: '2026-12-13T14:00:00+07:00',
  active,
  activity: { latest },
  reports: {
    data: active.map((g) => ({
      gunung_api: { code: g.ga_code, status: g.ga_status },
      laporan_terakhir: {
        noticenumber: 'CONTOH-' + g.ga_code,
        tanggal: '2026-12-13',
        visual: {
          deskripsi:
            'Contoh laporan visual untuk simulasi. Tidak menggambarkan pengamatan lapangan.',
        },
        rekomendasi:
          g.ga_code === 'MER'
            ? 'Simulasi Merapi menggunakan radius 5 km dari kawah untuk mendata fasilitas dan penduduk. Skenario, bukan zona resmi.'
            : 'Contoh simulasi. Periksa rekomendasi pada kanal resmi sebelum mengambil tindakan.',
      },
    })),
  },
  earthquakes: { data: [] },
  movements: { data: [] },
}
