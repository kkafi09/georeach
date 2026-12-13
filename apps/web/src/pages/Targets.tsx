import { lazy } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, RadioTower, Users, Signal, SignalZero } from 'lucide-react'
import { towers } from '@/lib/api/mock/towers'
import { useTargets } from '@/lib/useTargets'
import { DataCard, Empty } from '@/components/Data'
import { Metrics } from '@/components/Metrics'
import { Grid } from '@/components/Grid'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { AnalysisHeader } from '@/components/AnalysisHeader'
import { num } from '@/lib/utils'
const ZoneMap = lazy(() => import('@/components/ZoneMap'))
const method =
  'Estimasi simulasi. Tiap BTS mewakili kelompok penduduk berbeda di dalam zona. Cakupan radio tidak diukur.'
export default function Targets() {
  const { kode } = useParams(),
    go = useNavigate()
  const { ids, toggle, reached, blind, percent } = useTargets()
  if (kode !== 'MER')
    return (
      <DataCard>
        <Empty>Target hanya tersedia untuk simulasi Merapi.</Empty>
      </DataCard>
    )
  return (
    <div className="stack">
      <AnalysisHeader target />
      <DataCard
        analysis
        title="Estimasi jangkauan"
        action={
          <Button disabled={!ids.length} onClick={() => go('/pesan')}>
            Lanjut susun pesan <ArrowRight />
          </Button>
        }
      >
        <Metrics
          layout="grid-cols-2 md:grid-cols-4"
          items={[
            ['BTS terpilih', ids.length, 'sel', RadioTower, method],
            ['Terjangkau', reached, 'jiwa', Users, method],
            ['Cakupan', percent, '%', Signal, method],
            ['Blind spot', blind, 'jiwa', SignalZero, method, 'text-magma'],
          ]}
        />
        <Progress
          aria-label="Persentase terjangkau"
          value={percent}
          className="[&>div]:bg-signal"
        />
        <p className="text-magma text-xs font-bold" role="status">
          Estimasi {num(blind)} jiwa di dalam zona belum terjangkau oleh BTS terpilih.
        </p>
        {blind > 0 && (
          <div className="text-xs">
            <b>Kanal alternatif GeoRelay untuk blind spot</b>
            <ul className="list-disc pl-5 mt-1">
              <li>Sirene dan pengeras suara desa atau rumah ibadah</li>
              <li>Radio komunitas dan relawan radio amatir</li>
              <li>Kentongan dan kunjungan relawan dari rumah ke rumah</li>
            </ul>
            <p className="sub mt-1">Daftar saran. Tidak ada pesan yang dikirim.</p>
          </div>
        )}
      </DataCard>
      <div className="grid gap-4 xl:grid-cols-2">
        <DataCard analysis title="Perkiraan cakupan BTS">
          <ZoneMap ids={ids} />
          <p className="sub">
            Jingga · zona simulasi　Toska · cakupan perkiraan　Abu-abu · tidak dipilih
          </p>
        </DataCard>
        <DataCard analysis title="Pilih menara">
          <Grid
            heads={['Pilih', 'Sel / operator', 'Jarak ke kawah', 'Est. jiwa']}
            rows={towers.map((t) => [
              <Checkbox
                aria-label={t.id}
                checked={ids.includes(t.id)}
                onCheckedChange={() => toggle(t.id)}
              />,
              <>
                <b>{t.id}</b>
                <p className="sub">Operator {t.operator}</p>
              </>,
              <>
                {num(t.km)} km<p className="sub">{t.zone}</p>
              </>,
              num(t.people),
            ])}
          />
          <p className="sub">
            {method} Lokasi dan operator fiktif. Rujukan metode: OpenCelliD. Data komunitas dapat
            tidak lengkap.
          </p>
          {!ids.length && <b role="alert">Pilih minimal satu BTS.</b>}
        </DataCard>
      </div>
    </div>
  )
}
