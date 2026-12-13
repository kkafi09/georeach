import { type ReactNode, type ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import {
  Mountain,
  Users,
  MessageSquareText,
  ArrowUpRight,
  MapPinned,
  Database,
  Clock3,
  ChartNoAxesCombined,
  type LucideIcon,
} from 'lucide-react'
import { Hero } from '@/components/Hero'
import {
  DataCard,
  Heading,
  Level,
  FreshnessBadge,
  SourceAttribution,
  Empty,
  SimulationBadge,
} from '@/components/Data'
import { Metrics, type Metric } from '@/components/Metrics'
import { Grid } from '@/components/Grid'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { mock, useData, useOrigin, useSnapshot } from '@/lib/api/client'
import { events } from '@/lib/events'
import { scoreAll } from '@/lib/api/mock/readiness'
const quick: [string, string, LucideIcon][] = [
  ['/peta', 'Peta', MapPinned],
  ['/gunung-api', 'Gunung Api', Mountain],
  ['/analisis/MER', 'Analisis Merapi', Users],
  ['/pesan', 'Pesan CAP', MessageSquareText],
]
function Panel({
  empty,
  children,
  ...props
}: ComponentProps<typeof DataCard> & { empty?: boolean }) {
  const { isPending, isError, refetch } = useSnapshot()
  return (
    <DataCard {...props}>
      {isPending ? (
        <Skeleton className="h-32" />
      ) : isError ? (
        <Button onClick={() => refetch()}>Gagal memuat. Coba lagi</Button>
      ) : empty ? (
        <Empty>Tidak ada aktivitas pada periode ini.</Empty>
      ) : (
        children
      )}
    </DataCard>
  )
}
export default function Dashboard() {
  const data = useData(),
    origin = useOrigin(),
    synthetic = origin === 'synthetic'
  const all = events(data)
  const readiness = scoreAll()
  const levels = data.activity.latest.toSorted((a, b) => b.level - a.level)
  const counts = (n: number) => levels.find((l) => l.level === n)?.jumlah ?? 0
  const def = 'Jumlah gunung api sesuai label aktivitas sumber.'
  const items: Metric[] = [
    ['Awas', counts(4), 'gunung', Mountain, def, 'text-red-600 dark:text-red-300'],
    ['Siaga', counts(3), 'gunung', Mountain, def, 'text-magma'],
    ['Waspada', counts(2), 'gunung', Mountain, def, 'text-yellow-700 dark:text-yellow-300'],
    ['Normal', counts(1), 'gunung', Mountain, def, 'text-slate-700 dark:text-slate-300'],
  ]
  const rows: ReactNode[][] = all
    .filter((e) => e.level)
    .toSorted((a, b) => (b.level ?? 0) - (a.level ?? 0))
    .slice(0, 6)
    .map((e) => [
      <Link key={e.key} className="font-bold text-signal" to={'/gunung-api/' + e.code}>
        {e.name}
      </Link>,
      <Level key="l" value={e.level!} />,
      e.time.slice(0, 10),
    ])
  return (
    <div className="stack">
      <Hero />
      <Heading
        title={
          <>
            Pantauan Gunung Api
            {synthetic && <SimulationBadge />}
          </>
        }
        sub="Status aktivitas gunung api dan jalur simulasi: keterpaparan, jangkauan BTS, dan pesan CAP."
      />
      {!mock && origin !== 'recorded' && (
        <div className="between rounded-xl bg-teal-50 border border-teal-200 text-teal-950 dark:bg-teal-950 dark:border-teal-800 dark:text-teal-100 px-4 py-2.5 text-[11px]">
          <span className="row">
            <Database size={15} />
            Mode data: server GEOREACH{' '}
            <FreshnessBadge fetchedAt={data.fetchedAt} />
          </span>
          <span className="row flex-nowrap">
            <Clock3 size={14} />
            <SourceAttribution />
          </span>
        </div>
      )}
      <Panel className="p-0! gap-2 border-none shadow-none [&>div:last-child]:border-none [&>div:last-child]:pt-0">
        <Metrics items={items} layout="grid-cols-2 md:grid-cols-4" />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-12">
        <Panel
          title={
            <span className="row">
              <ChartNoAxesCombined size={18} className="text-magma" />
              Gunung api dengan status tertinggi
            </span>
          }
          className="xl:col-span-8"
          empty={!rows.length}
          action={
            <Link className="row text-signal text-xs font-bold" to="/gunung-api">
              Lihat Semua <ArrowUpRight size={14} />
            </Link>
          }
        >
          <Grid heads={['Gunung api', 'Level', 'Laporan terakhir']} rows={rows} />
        </Panel>
        <Panel title="Jumlah per level" className="xl:col-span-4" empty={!levels.length}>
          {levels.map((l) => (
            <div className="between" key={l.level}>
              <Level value={l.level} />
              <b className="rounded-lg bg-muted px-3 py-1">{l.jumlah}</b>
            </div>
          ))}
        </Panel>
      </div>
      <DataCard
        synthetic
        title="Kesiapan desa"
        action={
          <Link className="row text-signal text-xs font-bold" to="/kesiapan">
            Lihat rincian <ArrowUpRight size={14} />
          </Link>
        }
      >
        <p>
          <b>{readiness.filter((r) => r.result.overall !== null).length}</b> dari {readiness.length}{' '}
          desa simulasi punya skor DRS.
        </p>
      </DataCard>
      <h2>Akses cepat</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {quick.map(([path, name, Icon]) => (
          <Link
            key={path}
            to={path}
            className="row font-bold rounded-xl bg-muted p-4 hover:text-magma"
          >
            <Icon size={16} />
            {name}
            <ArrowUpRight className="ml-auto" size={16} />
          </Link>
        ))}
      </div>
    </div>
  )
}
