import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUpDown, ExternalLink, Mountain, ArrowRight } from 'lucide-react'
import { useData } from '@/lib/api/client'
import { volcanoPoint } from '@/lib/events'
import { DataCard, Level, Go, Empty, Heading, portal } from '@/components/Data'
import { Grid } from '@/components/Grid'
import { Choice } from '@/components/Fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GeoMap } from '@/components/Map'
import { num } from '@/lib/utils'
export default function Volcanoes() {
  const { kode } = useParams()
  const { active, activity, reports } = useData()
  const [q, query] = useState(''),
    [level, filter] = useState('Semua level'),
    [prov, region] = useState('Semua provinsi'),
    [asc, sort] = useState(true)
  const g = active.find((g) => g.ga_code === kode?.toUpperCase())
  const reportOf = (code: string) =>
    reports.data.find((r) => r.gunung_api.code === code)?.laporan_terakhir
  if (kode) {
    if (!g)
      return (
        <DataCard>
          <Empty>Kode gunung tidak ditemukan.</Empty>
          <Go to="/gunung-api">Kembali</Go>
        </DataCard>
      )
    const report = reportOf(g.ga_code)
    const pin = volcanoPoint(g)
    return (
      <div className="stack">
        <Heading
          title={'Gunung ' + g.ga_nama_gapi}
          sub={pin.info + ' · ' + num(g.ga_elev_gapi) + ' mdpl'}
        >
          <Go to="/gunung-api">Semua gunung</Go>
        </Heading>
        <div className="grid gap-5 xl:grid-cols-2">
          <DataCard title="Laporan aktivitas" action={<Level value={g.ga_status} />}>
            <p className="sub">Laporan terakhir {report?.tanggal ?? '—'}</p>
            {report ? (
              <>
                <p>{report.visual.deskripsi}</p>
                <h3>Rekomendasi VAR · {report.tanggal}</h3>
                <blockquote className="p-4 bg-muted rounded-xl border-l-4 border-magma whitespace-pre-line leading-relaxed">
                  {report.rekomendasi}
                </blockquote>
              </>
            ) : (
              <Empty>Laporan belum tersedia.</Empty>
            )}
            <div className="row">
              {g.ga_code === 'MER' && (
                <Go primary to="/analisis/MER">
                  Analisis keterpaparan <ArrowRight />
                </Go>
              )}
              <Button asChild variant="outline">
                <a href={portal} target="_blank" rel="noopener noreferrer">
                  Buka di MAGMA <ExternalLink />
                </a>
              </Button>
            </div>
          </DataCard>
          <DataCard
            title="Lokasi gunung"
            action={<Go to={'/peta?kode=' + g.ga_code}>Buka peta</Go>}
          >
            <GeoMap points={[pin]} focus={pin} />
          </DataCard>
        </div>
      </div>
    )
  }
  const rows = active
    .filter(
      (g) =>
        (level === 'Semua level' ||
          activity.latest.some((l) => l.level === g.ga_status && l.status === level)) &&
        (prov === 'Semua provinsi' || prov === g.ga_prov_gapi) &&
        (g.ga_nama_gapi + ' ' + g.ga_code).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => (asc ? 1 : -1) * a.ga_nama_gapi.localeCompare(b.ga_nama_gapi))
  return (
    <div className="stack">
      <Heading
        title="Gunung Api"
        sub="Pilih gunung untuk membaca laporan aktivitas dan rekomendasi."
      >
        <Go primary to="/gunung-api/MER">
          Buka Merapi <ArrowRight />
        </Go>
      </Heading>
      <DataCard>
        <div className="row">
          <Input
            aria-label="Cari nama atau kode"
            className="sm:max-w-60"
            value={q}
            maxLength={60}
            onChange={(e) => query(e.target.value)}
            placeholder="Cari nama atau kode…"
          />
          <Choice
            title="Level"
            options={['Semua level', ...activity.latest.map((l) => l.status)]}
            value={level}
            set={filter}
          />
          <Choice
            title="Provinsi"
            options={['Semua provinsi', ...new Set(active.map((g) => g.ga_prov_gapi))]}
            value={prov}
            set={region}
          />
          <Button variant="outline" onClick={() => sort(!asc)}>
            <ArrowUpDown />
            {asc ? 'A–Z' : 'Z–A'}
          </Button>
        </div>
        <div className="hidden md:block">
          <Grid
            heads={['Nama gunung', 'Provinsi', 'Tingkat aktivitas', 'Laporan terakhir (VAR)']}
            rows={rows.map((g) => [
              <Link className="row font-bold hover:text-magma" to={'/gunung-api/' + g.ga_code}>
                <Mountain size={16} />
                {g.ga_nama_gapi}
              </Link>,
              g.ga_prov_gapi,
              <Level value={g.ga_status} />,
              reportOf(g.ga_code)?.tanggal ?? '—',
            ])}
          />
        </div>
        <div className="md:hidden space-y-3">
          {!rows.length && <Empty>Tidak ada hasil.</Empty>}
          {rows.map((g) => (
            <Link className="block" key={g.ga_code} to={'/gunung-api/' + g.ga_code}>
              <DataCard className="gap-2" title={g.ga_nama_gapi}>
                <Level value={g.ga_status} />
                {g.ga_prov_gapi} · Laporan terakhir {reportOf(g.ga_code)?.tanggal ?? '—'}
              </DataCard>
            </Link>
          ))}
        </div>
      </DataCard>
    </div>
  )
}
