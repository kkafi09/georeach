import { useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { LocateFixed, ListFilter, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { events, type EventPoint } from '@/lib/events'
import { useData, wms } from '@/lib/api/client'
import { DataCard, Heading, Level, Go, Empty, OfficialDisclaimer } from '@/components/Data'
import { GeoMap } from '@/components/Map'
import { Choice, DateTimePicker } from '@/components/Fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { wib } from '@/lib/utils'
const maps = ['ga_rek', 'KRB_GA_2023_KSP']
export default function Atlas() {
  const data = useData(),
    publicView = useLocation().pathname === '/publik'
  const [params] = useSearchParams()
  const all = useMemo(() => events(data), [data])
  const [layers, overlay] = useState<string[]>([])
  const [level, setLevel] = useState('Semua level'),
    [province, setProvince] = useState('Semua wilayah'),
    [from, start] = useState(''),
    [to, end] = useState(''),
    [q, search] = useState('')
  const [focus, choose] = useState<EventPoint | undefined>(() =>
      all.find((p) => p.code === params.get('kode')),
    ),
    [drawer, open] = useState(false)
  const invalid = Boolean(from && to && from > to)
  const points = useMemo(() => {
    const result = all.filter(
      (p) =>
        !invalid &&
        (!from || Date.parse(p.time) >= Date.parse(from)) &&
        (!to || Date.parse(p.time) <= Date.parse(to)) &&
        (level === 'Semua level' ||
          data.activity.latest.some((l) => l.status === level && l.level === p.level)) &&
        (province === 'Semua wilayah' || p.province === province) &&
        (p.name + ' ' + p.province + ' ' + p.info).toLowerCase().includes(q.toLowerCase()),
    )
    if (import.meta.env.DEV && params.has('stress') && result.length)
      return Array.from({ length: 500 }, (_, i): EventPoint => ({
        ...result[i % result.length],
        key: String(i),
        pos: [-8 + (i % 14), 96 + (i % 43)],
      }))
    return result
  }, [all, from, to, level, province, q, invalid, data, params])
  const selected = points.find((p) => p.key === focus?.key)
  function select(p: EventPoint) {
    choose(p)
    open(false)
  }
  function nearest() {
    if (!navigator.geolocation || !points.length)
      return toast.error('Lokasi atau hasil belum tersedia.')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const dist = ({ pos: [y, x] }: EventPoint) =>
          Math.hypot(
            y - coords.latitude,
            (x - coords.longitude) * Math.cos((coords.latitude * Math.PI) / 180),
          )
        select([...points].sort((a, b) => dist(a) - dist(b))[0])
      },
      () => toast.error('Lokasi tidak dapat diakses.'),
      { timeout: 8000 },
    )
  }
  const panel = (
    <DataCard title={'Hasil (' + points.length + ')'} className="gap-3">
      <Input
        aria-label="Cari lokasi"
        maxLength={80}
        placeholder="Cari gunung api atau lokasi…"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {!publicView && (
        <>
          <div className="row">
            <Choice
              title="Level"
              value={level}
              set={setLevel}
              options={['Semua level', ...data.activity.latest.map((l) => l.status)]}
            />
            <Choice
              title="Provinsi atau kota"
              value={province}
              set={setProvince}
              options={['Semua wilayah', ...new Set(all.map((p) => p.province))]}
            />
          </div>
          <div className="row">
            <DateTimePicker label="Mulai" value={from} set={start} />
            <DateTimePicker label="Akhir" value={to} set={end} />
          </div>
          {invalid && <p role="alert">Awal harus sebelum akhir.</p>}
        </>
      )}
      <div className="edge-y overflow-auto max-h-80 space-y-1">
        {points.map((p) => (
          <Button
            key={p.key}
            variant={selected === p ? 'secondary' : 'ghost'}
            className="w-full h-auto items-start flex-col px-2 text-left"
            onClick={() => select(p)}
          >
            <b>{p.name}</b>
            <span className="sub">{p.level ? p.province : wib(p.time)}</span>
            {p.level && <Level value={p.level} />}
          </Button>
        ))}
        {!points.length && <Empty>Tidak ada data untuk pilihan ini.</Empty>}
      </div>
      {!publicView && (
        <details>
          <summary className="cursor-pointer text-xs font-bold">
            Zona MAGMA · {wms ? 'WMS' : 'WMS nonaktif'}
          </summary>
          {maps.map((m) => (
            <div key={m}>
              <Label className="mt-2 text-xs break-all">
                <Checkbox
                  disabled={!wms}
                  checked={layers.includes(m)}
                  onCheckedChange={(v) =>
                    overlay(v ? [...layers, m] : layers.filter((l) => l !== m))
                  }
                />
                {m}
              </Label>
              {layers.includes(m) && (
                <img
                  alt={'Legenda ' + m}
                  src={
                    wms +
                    '?service=WMS&version=1.1.1&request=GetLegendGraphic&format=image/png&layer=pmbgi:' +
                    m
                  }
                />
              )}
            </div>
          ))}
        </details>
      )}
    </DataCard>
  )
  return (
    <div className="stack">
      <Heading
        title={publicView ? 'Peta Publik' : 'Peta Gunung Api'}
        sub="Pilih gunung api atau cari lokasi di Indonesia."
      >
        <Button variant="outline" onClick={nearest}>
          <LocateFixed />
          Terdekat dari saya
        </Button>
      </Heading>
      <p className="sub -mt-3">
        Lokasi digunakan di perangkat ini hanya untuk memilih titik terdekat.
      </p>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_315px]">
        <DataCard>
          <div className="row xl:hidden">
            <Button onClick={() => open(true)} variant="outline">
              <ListFilter />
              Filter & hasil ({points.length})
            </Button>
          </div>
          <GeoMap
            points={points}
            focus={selected}
            national
            layers={layers}
            height="h-[420px] sm:h-[490px]"
            publicView={publicView}
          />
          <div className="row">
            {data.activity.latest.map((l) => (
              <Level key={l.level} value={l.level} />
            ))}
          </div>
          <p className="sub">
            ▲ Gunung api. Warna penanda mengikuti level aktivitas dari sumber.
          </p>
          {selected && (
            <div className="between bg-muted p-3 rounded-xl">
              <b>{selected.name}</b>
              {selected.code ? (
                <Go to={'/gunung-api/' + selected.code}>Laporan</Go>
              ) : (
                <span>
                  {selected.info} · {wib(selected.time)}
                </span>
              )}
              <Button variant="ghost" onClick={() => choose(undefined)}>
                Seluruh Indonesia
              </Button>
            </div>
          )}
          {!publicView && (
            <Go primary to="/analisis/MER">
              Analisis Merapi <ArrowRight />
            </Go>
          )}
        </DataCard>
        <div className="hidden xl:block">{panel}</div>
      </div>
      <Sheet open={drawer} onOpenChange={open}>
        <SheetContent className="p-4 overflow-auto w-[95%]">
          <SheetTitle>Lokasi & filter</SheetTitle>
          <OfficialDisclaimer />
          {panel}
        </SheetContent>
      </Sheet>
    </div>
  )
}
