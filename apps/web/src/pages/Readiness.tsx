import { useState } from 'react'
import { Polygon, Tooltip } from 'react-leaflet'
import { RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { DataCard, Heading } from '@/components/Data'
import { Grid } from '@/components/Grid'
import { Choice } from '@/components/Fields'
import { GeoMap } from '@/components/Map'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { center, sites } from '@/lib/api/mock/analysis'
import { resetAnswers, saveAnswer, scoreAll, villages } from '@/lib/api/mock/readiness'
import { sourceName } from '@/lib/api/client'
import { band, bandLabels, type Answer, type Item } from '@/lib/readiness'
import type { EventPoint } from '@/lib/events'
import { num, wib } from '@/lib/utils'
// sengaja berbeda dari warna level gunung api
const ramp = ['#ede3fb', '#c3a6ee', '#9a6ae0', '#6a32c9']
const gray = '#8b93a1'
const answers: [Answer, string][] = [
  ['yes', 'Ya'],
  ['no', 'Tidak'],
  ['unknown', 'Tidak diketahui'],
  ['not_applicable', 'Tidak berlaku'],
]
const none: EventPoint[] = []
const focus: EventPoint = {
  key: 'MER',
  kind: 'Desa',
  name: 'Merapi',
  pos: center,
  time: '',
  province: '',
  info: '',
}
const drs = (score: number | null) => (score === null ? 'Tidak tersedia' : num(score))
const percent = (value: number | null) => (value === null ? '—' : num(value) + '%')
export default function Readiness() {
  const [selected, pick] = useState(villages[0]),
    [, refresh] = useState(0),
    [resets, reset] = useState(0)
  const operator = sessionStorage.getItem('gr-role') === 'operator'
  const rows = scoreAll()
  const { checklist, result } = rows.find((r) => r.village === selected)!
  return (
    <div className="stack">
      <Heading
        title="Kesiapan Desa"
        sub="Skor DRS dari checklist demo empat desa simulasi Merapi. DRS bukan penilaian keselamatan atau peringkat resmi."
      />
      <DataCard synthetic title="Ringkasan DRS per desa">
        <Grid
          heads={['Desa', 'DRS', 'Kelengkapan', 'Komponen terlemah']}
          rows={rows.map((r) => [
            <Button
              size="sm"
              variant={selected === r.village ? 'secondary' : 'ghost'}
              aria-pressed={selected === r.village}
              onClick={() => pick(r.village)}
            >
              {r.village}
            </Button>,
            <b>{drs(r.result.overall)}</b>,
            percent(r.result.completeness),
            r.result.weakest.join(', ') || '—',
          ])}
        />
      </DataCard>
      <div className="grid gap-4 xl:grid-cols-2">
        <DataCard synthetic title="Peta kesiapan">
          <GeoMap
            points={none}
            focus={focus}
            zoom={12}
            credit={sourceName.synthetic}
            height="h-[365px]"
          >
            {sites.map((s) => {
              const score = rows.find((r) => r.village === s.village)!.result.overall
              return (
                <Polygon
                  key={s.village}
                  positions={s.area}
                  onclick={() => pick(s.village)}
                  {...{
                    color: selected === s.village ? '#ffffff' : '#c3a6ee',
                    weight: selected === s.village ? 3 : 1,
                    fillColor: score === null ? gray : ramp[band(score)],
                    fillOpacity: 0.8,
                  }}
                >
                  <Tooltip permanent direction="center">
                    {s.village} · {drs(score)}
                  </Tooltip>
                </Polygon>
              )
            })}
          </GeoMap>
          <div className="row text-[11px]">
            <b>Legenda kesiapan (DRS):</b>
            {[...bandLabels, 'Tidak tersedia'].map((label, i) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <i className="size-3 rounded-sm" style={{ background: ramp[i] ?? gray }} />
                {label}
              </span>
            ))}
          </div>
          <p className="sub">Batas desa sintetis. Warna ini bukan level aktivitas gunung api.</p>
        </DataCard>
        <DataCard
          synthetic
          title={'Rincian desa ' + selected}
          action={<b>DRS {drs(result.overall)}</b>}
        >
          <p className="text-xs">Kelengkapan data {percent(result.completeness)}</p>
          {result.overall === null && (
            <p className="text-magma text-xs font-bold" role="status">
              Skor keseluruhan tidak tersedia: ada butir yang belum diketahui, kedaluwarsa, atau
              dimensi tanpa butir berlaku. Skor per dimensi bersifat parsial.
            </p>
          )}
          <Grid
            heads={['Dimensi', 'Bobot', 'Skor', 'Kelengkapan']}
            rows={result.dimensions.map((d) => [
              d.name,
              num(d.weight * 100) + '%',
              drs(d.score),
              percent(d.completeness),
            ])}
          />
          <p className="text-xs">
            <b>Komponen terlemah:</b> {result.weakest.join(', ') || 'tidak ada'}
          </p>
          <div className="text-xs">
            <b>Butir yang belum selesai ({result.outstanding.length})</b>
            <ul className="list-disc pl-5 mt-1">
              {result.outstanding.map(({ item, why }) => (
                <li key={item.id}>
                  {item.label} · {why}
                </li>
              ))}
            </ul>
          </div>
          <p className="sub">
            Dihitung {wib(result.computedAt)} · versi {result.version}
          </p>
        </DataCard>
      </div>
      {operator ? (
        <Editor
          key={selected + resets}
          village={selected}
          checklist={checklist}
          saved={() => refresh((n) => n + 1)}
          restore={() => {
            resetAnswers()
            reset((n) => n + 1)
          }}
        />
      ) : (
        <p className="sub">
          Mengubah checklist hanya tersedia pada peran Operator demo (pilih di halaman Pesan CAP).
        </p>
      )}
    </div>
  )
}
function Editor({
  village,
  checklist,
  saved,
  restore,
}: {
  village: string
  checklist: Item[]
  saved: () => void
  restore: () => void
}) {
  const [id, choose] = useState(checklist[0].id)
  const item = checklist.find((i) => i.id === id)!
  const [answer, mark] = useState(item.answer),
    [note, write] = useState(item.note)
  const missing = answer === 'not_applicable' && !note.trim()
  function save() {
    try {
      saveAnswer(village, id, answer, note)
      saved()
      toast.success('Jawaban disimpan di perangkat ini')
    } catch {
      toast.error('Jawaban tidak dapat disimpan.')
    }
  }
  return (
    <DataCard synthetic title={'Ubah checklist demo · ' + village}>
      <div className="row">
        <Choice
          title="Butir checklist"
          options={checklist.map((i) => i.label)}
          value={item.label}
          set={(label) => {
            const next = checklist.find((i) => i.label === label)!
            choose(next.id)
            mark(next.answer)
            write(next.note)
          }}
        />
        <Choice
          title="Jawaban"
          options={answers.map(([, label]) => label)}
          value={answers.find(([value]) => value === answer)![1]}
          set={(label) => {
            const value = answers.find(([, l]) => l === label)![0]
            if (value === 'not_applicable') write('')
            mark(value)
          }}
        />
      </div>
      <Label htmlFor="evidence">
        {answer === 'not_applicable' ? 'Alasan tidak berlaku (wajib)' : 'Catatan bukti'}
      </Label>
      <Input id="evidence" value={note} maxLength={200} onChange={(e) => write(e.target.value)} />
      <p className="sub">
        Sumber: {item.source} · Diperiksa {wib(item.checked_at)}
      </p>
      {missing && <p role="alert">Isi alasan sebelum menyimpan.</p>}
      <div className="row">
        <Button disabled={missing} onClick={save}>
          <Save />
          Simpan jawaban
        </Button>
        <Button variant="outline" onClick={restore}>
          <RotateCcw />
          Atur ulang skenario
        </Button>
      </div>
      <p className="sub">Tersimpan hanya di perangkat ini. Tidak ada data yang dikirim.</p>
    </DataCard>
  )
}
