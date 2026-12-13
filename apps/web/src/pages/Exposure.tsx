import { lazy, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Users,
  School,
  Hospital,
  Route,
  MapPinned,
  Download,
  ArrowRight,
  ArrowUpDown,
} from 'lucide-react'
import { sourceName, useData, useOrigin } from '@/lib/api/client'
import { sites, total, roads, range, ips } from '@/lib/api/mock/analysis'
import { DataCard, Go, Empty, scenario, disclaimer } from '@/components/Data'
import { AnalysisHeader } from '@/components/AnalysisHeader'
import { Metrics } from '@/components/Metrics'
import { Choice } from '@/components/Fields'
import { Grid } from '@/components/Grid'
import { Button } from '@/components/ui/button'
import { num, download, wib } from '@/lib/utils'
const ZoneMap = lazy(() => import('@/components/ZoneMap'))
const PopulationChart = lazy(() => import('@/components/PopulationChart'))
const method =
  'Estimasi sintetis. Rencana metode: agregasi raster WorldPop dalam zona dan inventarisasi objek OpenStreetMap. Resolusi belum ditentukan.'
export default function Exposure() {
  const { kode } = useParams(),
    data = useData(),
    synthetic = useOrigin() === 'synthetic'
  const [kind, filter] = useState('Semua jenis'),
    [asc, sort] = useState<boolean>()
  if (kode !== 'MER')
    return (
      <DataCard>
        <Empty>Analisis hanya tersedia untuk simulasi Merapi.</Empty>
        <Go to="/gunung-api">Daftar gunung</Go>
      </DataCard>
    )
  const list = sites
    .filter((s) => kind === 'Semua jenis' || s.kind === kind)
    .sort((a, b) =>
      asc === undefined
        ? (ips(b)?.score ?? -1) - (ips(a)?.score ?? -1)
        : (asc ? 1 : -1) * (a.km - b.km),
    )
  const quote = data.reports.data.find((r) => r.gunung_api.code === 'MER')?.laporan_terakhir
    .rekomendasi
  function csv() {
    const rows = [
      [
        'Fasilitas',
        'Jenis',
        'Desa simulasi',
        'Jarak km',
        'Estimasi penduduk',
        'IPS',
        'Konteks',
        'Sumber',
        'Diperbarui',
        'Keterangan',
      ],
      ...list.map((s) => [
        s.name,
        s.kind,
        s.village,
        s.km,
        s.residents,
        ips(s)?.score ?? 'belum dinilai',
        'Data contoh, diambil ' + wib(data.fetchedAt) + ' · ' + scenario,
        sourceName.synthetic,
        wib(data.updatedAt),
        disclaimer,
      ]),
    ]
    download(
      'simulasi-merapi.csv',
      '\uFEFF' +
        rows
          .map((row) => row.map((c) => '"' + String(c).replaceAll('"', '""') + '"').join(','))
          .join('\r\n'),
      'text/csv;charset=utf-8',
    )
  }
  return (
    <div className="stack">
      <AnalysisHeader />
      <DataCard
        analysis
        title="Estimasi keterpaparan"
        action={
          <Go to="/sasaran/MER" primary>
            Pilih BTS <ArrowRight />
          </Go>
        }
      >
        <Metrics
          layout="grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
          items={[
            ['Penduduk', total, 'jiwa', Users, method],
            ['Desa', new Set(sites.map((s) => s.village)).size, 'desa', MapPinned, method],
            ['Sekolah', sites.filter((s) => s.kind === 'Sekolah').length, 'unit', School, method],
            [
              'Kesehatan',
              sites.filter((s) => s.kind === 'Kesehatan').length,
              'unit',
              Hospital,
              method,
            ],
            ['Jalan', roads.reduce((n, r) => n + r.km, 0), 'km', Route, method],
          ]}
        />
        <p className="text-xs">
          Rentang penduduk (sintetis): <b>r_min {num(range.min)}</b> ·{' '}
          <b>r_base {num(range.base)}</b> · <b>r_max {num(range.max)}</b> jiwa. Jendela waktu
          skenario: r_min siang hari kerja (06.00–18.00), r_base rata-rata harian, r_max malam hari
          (18.00–06.00). Asumsi −20% dan +10% dari r_base.
        </p>
        <p className="sub">
          Contoh sintetis. Rujukan metode: WorldPop (populasi), © OpenStreetMap contributors
          (fasilitas dan jalan). Data agregat operator seluler belum aktif.
        </p>
      </DataCard>
      <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <DataCard analysis title="Zona simulasi Merapi">
          <ZoneMap />
          <p className="sub">
            Jingga · radius simulasi　Hijau kebiruan · estimasi penduduk per desa (semakin pekat
            semakin banyak)　Kuning · jalan　S · sekolah　+ · kesehatan
          </p>
        </DataCard>
        <DataCard analysis title="Estimasi penduduk per desa">
          <PopulationChart />
          <blockquote className="bg-muted p-3 rounded-xl text-xs leading-relaxed">
            <b>{synthetic ? 'VAR contoh' : 'VAR ' + sourceName.live} · </b>
            {quote ?? 'Laporan belum tersedia.'}
          </blockquote>
          <p className="sub">Zona resmi ga_rek dan KRB_GA_2023_KSP tidak dimuat pada simulasi.</p>
        </DataCard>
      </div>
      <DataCard
        analysis
        title="Prioritas inspeksi (IPS)"
        action={
          <div className="row">
            <Choice
              title="Jenis"
              options={['Semua jenis', 'Sekolah', 'Kesehatan']}
              value={kind}
              set={filter}
            />
            <Button variant="outline" onClick={csv}>
              <Download />
              CSV
            </Button>
          </div>
        }
      >
        <Grid
          heads={[
            'Fasilitas',
            'Desa simulasi',
            <Button variant="ghost" onClick={() => sort(asc !== true)}>
              Jarak ke kawah
              <ArrowUpDown />
            </Button>,
            'Estimasi jiwa',
            'Skor IPS',
          ]}
          rows={list.map((s) => {
            const p = ips(s)
            return [
              s.name,
              s.village,
              num(s.km) + ' km',
              num(s.residents),
              p ? (
                <>
                  <b>{p.score}</b>
                  <p className="sub">
                    jarak +{p.near} · {s.kind.toLowerCase()} +{p.weight}
                  </p>
                </>
              ) : (
                'Belum dinilai'
              ),
            ]
          })}
        />
        <p className="sub">
          Setiap fasilitas mewakili satu desa simulasi. Estimasi penduduk berasal dari total desa,
          tanpa penghitungan ganda. IPS = kedekatan ke kawah (maks 60) + kritikalitas (kesehatan
          40, sekolah 30). Skor simulasi untuk urutan pemeriksaan, bukan penilaian kerusakan.
        </p>
      </DataCard>
    </div>
  )
}
