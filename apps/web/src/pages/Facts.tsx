import { useState } from 'react'
import { Copy, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { sourceName, useData, useOrigin } from '@/lib/api/client'
import { compare, latestRecord, verdictLabel } from '@/lib/compare'
import { wib } from '@/lib/utils'
import { DataCard, Heading, Level, portal, disclaimer, Empty } from '@/components/Data'
import { Choice, DateTimePicker } from '@/components/Fields'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
export default function Facts() {
  const data = useData(),
    kind = useOrigin()
  const [name, choose] = useState('Merapi'),
    [claim, edit] = useState(''),
    [time, date] = useState(''),
    [show, result] = useState(false)
  const g = data.active.find((v) => v.ga_nama_gapi === name)
  if (!g)
    return (
      <DataCard>
        <Empty>Data simulasi belum tersedia.</Empty>
      </DataCard>
    )
  const evidence = kind === 'synthetic' ? 'Data contoh' : 'Data sumber'
  const outcome = compare(data, g, claim, time)
  const verdict = verdictLabel[outcome.verdict]
  const level = data.activity.latest.find((l) => l.level === g.ga_status)?.status
  const reported = latestRecord(data, g)?.date ?? '—'
  async function share() {
    const text = [
      'Simulasi cek fakta · ' + verdict + ' · ' + outcome.reason,
      'Cakupan: ' + outcome.scope,
      'Klaim: ' + claim + ' · ' + (time ? wib(time) : 'waktu tidak disebut'),
      name + ' · ' + level + ' · laporan terakhir ' + reported,
      kind === 'recorded' ? evidence : evidence + ', diambil ' + wib(data.fetchedAt),
      kind === 'recorded' ? sourceName[kind] : sourceName[kind] + ' · Diperbarui ' + wib(data.updatedAt),
      disclaimer,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Hasil simulasi disalin')
    } catch {
      toast.error('Tidak dapat mengakses clipboard.')
    }
  }
  return (
    <div className="stack">
      <Heading
        title="Cek Fakta"
        sub={
          'Simulasi membandingkan klaim status dengan ' +
          evidence.toLowerCase() +
          '. Hasil ini tidak memverifikasi kondisi sebenarnya.'
        }
      />
      <DataCard title="Klaim yang beredar">
        <div className="row">
          <Choice
            title="Gunung api"
            value={name}
            options={data.active.map((v) => v.ga_nama_gapi)}
            set={(v) => {
              choose(v)
              result(false)
            }}
          />
          <DateTimePicker
            label="Waktu klaim (WIB), opsional"
            value={time}
            set={(v) => {
              date(v)
              result(false)
            }}
          />
        </div>
        <Label htmlFor="claim">Ketik nama gunung dan status yang diklaim</Label>
        <Textarea
          id="claim"
          placeholder="Gunung Merapi Siaga"
          maxLength={1000}
          value={claim}
          onChange={(e) => {
            edit(e.target.value)
            result(false)
          }}
        />
        <p className="sub">
          {claim.length}/1000 · Contoh format “Gunung Merapi Siaga”. Klaim tanpa waktu dibandingkan
          dengan level terkini. Klaim bertanggal hanya dibandingkan dengan laporan bertanggal sama.
        </p>
        <div className="row">
          <Button disabled={!claim.trim()} onClick={() => result(true)}>
            Bandingkan
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              choose('Merapi')
              edit('Gunung Merapi Siaga')
              date(data.updatedAt)
              result(false)
            }}
          >
            Isi contoh
          </Button>
        </div>
      </DataCard>
      {show && (
        <DataCard title={verdict}>
          <p>{outcome.reason}</p>
          <p className="sub">Cakupan: {outcome.scope}</p>
          <p className="sub">
            Hasil hanya berlaku untuk data yang tersedia. Tidak ditemukannya bukti bukan berarti
            klaim itu hoaks.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl p-4 bg-muted">
              <h3>Klaim · {time ? wib(time) : 'waktu tidak disebut'}</h3>
              <p className="break-words whitespace-pre-wrap">{claim}</p>
            </div>
            <div className="rounded-xl p-4 bg-muted space-y-2">
              <h3>
                {evidence} · {name}
              </h3>
              <Level value={g.ga_status} />
              <p>Laporan terakhir {reported}</p>
              <a className="row text-signal" href={portal} rel="noreferrer" target="_blank">
                Buka di MAGMA <ExternalLink size={15} />
              </a>
            </div>
          </div>
          <div>
            <Button onClick={share}>
              <Copy />
              Bagikan hasil
            </Button>
          </div>
        </DataCard>
      )}
    </div>
  )
}
