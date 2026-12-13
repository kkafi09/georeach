import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, X, Route } from 'lucide-react'
import { Button } from './ui/button'
const tour = [
  ['/', 'Mulai dari peta', 'Ikuti simulasi Merapi dari laporan hingga simulasi ponsel.'],
  ['/peta?kode=MER', 'Temukan Merapi', 'Buka penanda Merapi dan baca laporan aktivitas contoh.'],
  [
    '/analisis/MER',
    'Periksa keterpaparan',
    'Bandingkan estimasi penduduk dan fasilitas di empat desa simulasi.',
  ],
  [
    '/sasaran/MER',
    'Pilih menara',
    'Lepas satu BTS dan amati perubahan blind spot. Sisakan minimal satu BTS.',
  ],
  [
    '/pesan',
    'Jalankan simulasi',
    'Tinjau sasaran, susun pesan, lalu konfirmasi simulasi lokal untuk melihat notifikasi.',
  ],
]
export function Tour() {
  const { pathname } = useLocation(),
    go = useNavigate()
  const [active, set] = useState(() => new URLSearchParams(location.search).get('demo') === '1')
  const index = tour.findIndex(([url]) => url.split('?')[0] === pathname)
  if (!active) return null
  const i = Math.max(index, 0)
  function end() {
    set(false)
    go(pathname, { replace: true })
  }
  function next() {
    if (i === tour.length - 1) return end()
    if (i === 0) sessionStorage.removeItem('gr-targets')
    const path = tour[i + 1][0]
    go(path + (path.includes('?') ? '&' : '?') + 'demo=1')
  }
  return (
    <aside
      aria-label="Panduan demo"
      className="mb-4 p-4 rounded-xl bg-teal-950 text-white border border-teal-600 between"
    >
      <div className="max-w-xl">
        <div className="row">
          <Route size={16} />
          <b className="text-teal-200">Data demo · {i + 1}/5</b>
          <b>{tour[i][1]}</b>
        </div>
        <p className="text-xs mt-1">{tour[i][2]}</p>
      </div>
      <div className="row">
        {i > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => go(tour[i - 1][0] + (i === 2 ? '&' : '?') + 'demo=1')}
          >
            Kembali
          </Button>
        )}
        <Button className="bg-teal-200 text-teal-950 hover:bg-teal-100" size="sm" onClick={next}>
          {i === 4 ? 'Selesai' : 'Berikutnya'} <ArrowRight />
        </Button>
        <Button size="icon" aria-label="Tutup demo" variant="ghost" onClick={end}>
          <X />
        </Button>
      </div>
    </aside>
  )
}
