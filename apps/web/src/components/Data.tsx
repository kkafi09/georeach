import { type ReactNode, useEffect, useState } from 'react'
import { Clock3, Info, Mountain, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  isStale,
  mock,
  sourceName,
  useData,
  useOrigin,
  useStaleDemo,
} from '@/lib/api/client'
import { cn, wib } from '@/lib/utils'
import { Badge } from './ui/badge'
import { Card } from './ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { Button } from './ui/button'
export const disclaimer = 'Aplikasi ini bukan kanal peringatan resmi PVMBG.'
const magma = sourceName.live
export const portal = 'https://magma.esdm.go.id'
export const scenario = 'Skenario, bukan zona resmi'
export function OfficialDisclaimer() {
  return (
    <div className="sub">
      <ShieldAlert size={15} className="inline mr-1" />
      {disclaimer} Rujuk{' '}
      <a className="underline" rel="noopener noreferrer" href={portal} target="_blank">
        magma.esdm.go.id
      </a>{' '}
      untuk informasi resmi.
    </div>
  )
}
export function SourceAttribution({
  updatedAt,
  issuedAt,
}: {
  updatedAt?: string
  issuedAt?: string
}) {
  const data = useData(),
    kind = useOrigin()
  if (kind === 'synthetic')
    return (
      <span>
        Sumber: {sourceName.synthetic}, bentuk data mengikuti {magma}
      </span>
    )
  // waktu rekaman tetap tampil di footer
  if (kind === 'recorded') return <span>Sumber: {sourceName[kind]}</span>
  return (
    <span>
      Sumber: {sourceName[kind]} · {issuedAt ? 'Terbit' : 'Diperbarui'}{' '}
      {wib(issuedAt ?? updatedAt ?? data.updatedAt)}
    </span>
  )
}
export function FreshnessBadge({
  fetchedAt,
  ttl = 15,
  hard = 120,
  error = false,
  sample,
}: {
  fetchedAt: string
  ttl?: number
  hard?: number
  error?: boolean
  sample?: boolean
}) {
  const data = useData(),
    kind = useOrigin(),
    demo = useStaleDemo()
  const [now, set] = useState(Date.now)
  // sample yang diisi eksplisit berarti badge tidak mengikuti respons snapshot
  const follow = sample === undefined
  const example = sample ?? kind === 'synthetic'
  const recorded = follow && kind === 'recorded'
  useEffect(() => {
    if (example) return
    const timer = setInterval(() => set(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [example])
  const age = Math.max(0, Math.floor((now - Date.parse(fetchedAt)) / 60000))
  const forced = follow && isStale(data, demo, now)
  const expired = forced || (!example && !recorded && (age >= hard || !Number.isFinite(age)))
  return (
    <span
      className={cn(
        'font-semibold',
        error || expired
          ? 'text-red-700 dark:text-red-300'
          : example || recorded || age >= ttl
            ? 'text-amber-800 dark:text-amber-300'
            : 'text-signal',
      )}
    >
      {error
        ? 'Gagal memuat data'
        : expired
          ? 'Kedaluwarsa'
          : example
            ? 'Data contoh, diambil ' + wib(fetchedAt)
            : recorded
              ? 'Data ' + sourceName.recorded
              : age >= ttl
                ? 'Data tersimpan, diperbarui ' + age + ' menit lalu'
                : 'Segar'}
    </span>
  )
}
export function Attribution({ analysis = false }: { analysis?: boolean }) {
  const data = useData(),
    kind = useOrigin(),
    demo = useStaleDemo()
  if (mock && !demo) return null
  return (
    <div className="text-[11px] leading-relaxed text-muted-foreground">
      {analysis && kind !== 'synthetic' && (
        <span>Analisis: {sourceName.synthetic} · Status gunung: </span>
      )}
      {(kind !== 'recorded' || demo) && (
        <>
          <FreshnessBadge fetchedAt={data.fetchedAt} /> ·{' '}
        </>
      )}
      <SourceAttribution />
    </div>
  )
}
export function DataCard({
  children,
  className,
  title,
  action,
  analysis,
  synthetic,
}: {
  children: ReactNode
  className?: string
  title?: ReactNode
  action?: ReactNode
  analysis?: boolean
  // isi kartu sepenuhnya sintetis, tanpa data dari snapshot
  synthetic?: boolean
}) {
  return (
    <Card className={cn('min-w-0 gap-4 py-4 px-4 sm:p-5 rounded-2xl shadow-xs', className)}>
      {title && (
        <div className="between">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
      <div className="border-t pt-2 mt-auto">
        {synthetic ? (
          <div className="text-[11px] text-muted-foreground">Sumber: {sourceName.synthetic}</div>
        ) : (
          <Attribution analysis={analysis} />
        )}
      </div>
    </Card>
  )
}
export const colors = ['', '#5b7a99', '#d79908', '#ef651f', '#dc2847']
export function VolcanoLevelBadge({ level, label }: { level: number; label: string }) {
  return (
    <Badge variant="outline" className="rounded-full px-2.5 py-1 gap-1.5">
      <i className="size-2 rounded-full" style={{ background: colors[level] }} />
      {label}
    </Badge>
  )
}
export function Level({ value }: { value: number }) {
  const { activity } = useData()
  return (
    <VolcanoLevelBadge
      level={value}
      label={activity.latest.find((l) => l.level === value)?.status ?? 'Label tidak tersedia'}
    />
  )
}
export function Hint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          aria-label={text}
          variant="ghost"
          size="icon"
          className="size-6 text-muted-foreground"
        >
          <Info className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-60">{text}</TooltipContent>
    </Tooltip>
  )
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: ReactNode
  sub?: string
  children?: ReactNode
}) {
  return (
    <div className="between">
      <div>
        <h1>{title}</h1>
        {sub && <p className="text-muted-foreground mt-2">{sub}</p>}
      </div>
      {children}
    </div>
  )
}
export function Go({
  to,
  children,
  primary = false,
}: {
  to: string
  children: ReactNode
  primary?: boolean
}) {
  return (
    <Button variant={primary ? 'default' : 'outline'} asChild>
      <Link to={to}>{children}</Link>
    </Button>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="text-center text-muted-foreground py-7">
      <Mountain className="mx-auto mb-3" size={32} />
      {children}
    </div>
  )
}
export function SimulationBadge() {
  return (
    <Badge variant="outline" className="ml-2 align-middle">
      Simulasi
    </Badge>
  )
}
export function DataFooter() {
  const data = useData(),
    kind = useOrigin()
  const lead = {
    synthetic: 'Prototipe GEOREACH — data simulasi, bukan informasi resmi.',
    recorded: 'Data ' + magma + '.',
    live: 'Data ' + magma + ', diperbarui ' + wib(data.updatedAt) + '.',
    unknown: 'Prototipe GEOREACH — data dari ' + sourceName.unknown + '.',
  }[kind]
  return (
    <footer className="sticky bottom-2 z-20 mt-auto pt-6 lg:bottom-4">
      <div className="sub rounded-xl border bg-background px-4 py-2.5 shadow-xs">
        <ShieldAlert size={15} className="inline mr-1" />
        {lead} {disclaimer} Informasi resmi:{' '}
        <a className="underline" rel="noopener noreferrer" href={portal} target="_blank">
          magma.esdm.go.id
        </a>
        .
      </div>
    </footer>
  )
}
export function Cases() {
  return (
    <DataCard title="Kesegaran data">
      {[0, 18, 130, -1].map((n) => (
        <div className="row" key={n}>
          <Clock3 size={16} />
          <FreshnessBadge
            fetchedAt={new Date(Date.now() - n * 60000).toISOString()}
            sample={false}
            error={n < 0}
          />
        </div>
      ))}
    </DataCard>
  )
}
