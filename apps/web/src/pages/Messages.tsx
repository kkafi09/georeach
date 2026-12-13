import { lazy, useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Copy, Download, RadioTower, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import {
  isStale,
  setStaleDemo,
  sourceName,
  useData,
  useOrigin,
  useStaleDemo,
} from '@/lib/api/client'
import { useTargets } from '@/lib/useTargets'
import { limit, validMessage, capXml } from '@/lib/cap'
import {
  apply,
  candidatesOf,
  draftTtlMin,
  errorText,
  expire,
  loadAlerts,
  loadOffline,
  reportVersion,
  saveAlerts,
  saveOffline,
  sentIds,
  statusLabel,
  storeKey,
  type Command,
  type Evidence,
  type Lang,
} from '@/lib/alert'
import { towers, coverage } from '@/lib/api/mock/towers'
import { center, radius } from '@/lib/api/mock/analysis'
import { Badge } from '@/components/ui/badge'
import { num, wib, download } from '@/lib/utils'
import {
  DataCard,
  Heading,
  Level,
  Go,
  Empty,
  disclaimer,
  scenario,
  Attribution,
  OfficialDisclaimer,
  SimulationBadge,
} from '@/components/Data'
import { Count } from '@/components/Metrics'
import { Grid } from '@/components/Grid'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
const ZoneMap = lazy(() => import('@/components/ZoneMap'))
const heading = {
  title: (
    <>
      Simulasi Cell Broadcast
      <SimulationBadge />
    </>
  ),
  sub: 'CAP 1.2 · Test · Private · Simulasi lokal tanpa pengiriman pesan.',
}
export default function Messages() {
  const data = useData()
  const [operator, assign] = useState(() => sessionStorage.getItem('gr-role') === 'operator')
  const g = data.active.find((v) => v.ga_code === 'MER')
  const status = data.activity.latest.find((l) => l.level === g?.ga_status)?.status
  if (!g || !status)
    return (
      <DataCard>
        <Empty>Data Merapi belum tersedia untuk simulasi.</Empty>
      </DataCard>
    )
  const role = (
    <div className="space-y-1">
      <div className="row" role="group" aria-label="Peran sandbox">
        {[true, false].map((v) => (
          <Button
            key={String(v)}
            size="sm"
            variant={operator === v ? 'secondary' : 'ghost'}
            aria-pressed={operator === v}
            onClick={() => {
              sessionStorage.setItem('gr-role', v ? 'operator' : 'publik')
              assign(v)
            }}
          >
            {v ? 'Operator demo' : 'Publik'}
          </Button>
        ))}
      </div>
      <p className="sub">Sandbox · pilihan peran demo, bukan autentikasi.</p>
    </div>
  )
  if (!operator)
    return (
      <div className="stack">
        <Heading {...heading}>{role}</Heading>
        <DataCard>
          <Empty>
            Pesan CAP hanya aktif untuk peran Operator demo. Pilih "Operator demo" di atas untuk
            memperagakan alur draf, persetujuan, dan simulasi pengiriman.
          </Empty>
        </DataCard>
      </div>
    )
  return <Simulation status={status} level={g.ga_status} role={role} />
}
type Texts = Record<Lang, string>
const operatorActor = { role: 'operator' as const, id: 'operator-demo' }
const zone = { center, radiusKm: radius, version: 'sintetis-1' }
function useAlerts() {
  const [state, set] = useState(loadAlerts),
    [now, tick] = useState(Date.now)
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === storeKey) set(loadAlerts())
    }
    const timer = setInterval(() => tick(Date.now()), 30000)
    addEventListener('storage', sync)
    return () => {
      clearInterval(timer)
      removeEventListener('storage', sync)
    }
  }, [])
  return { state, view: expire(state, now), set }
}
function Simulation({ status, level, role }: { status: string; level: number; role: ReactNode }) {
  const reduce = useReducedMotion()
  const data = useData(),
    kind = useOrigin(),
    { ids, reached, blind, percent } = useTargets()
  const staleDemo = useStaleDemo(),
    stale = isStale(data, staleDemo)
  const [step, move] = useState(0),
    [lang, language] = useState<Lang>('id-ID'),
    [offline, setOffline] = useState(loadOffline),
    [error, setError] = useState<string | null>(null),
    [openId, open] = useState<string | null>(null),
    [buffer, setBuffer] = useState<{ key: string; texts: Texts } | null>(null)
  const { state, view, set } = useAlerts()
  const rec =
    openId === 'new' ? undefined : (view.items.find((r) => r.id === openId) ?? view.items[0])
  const defaults: Texts = {
    'id-ID':
      'Simulasi Merapi · ' +
      status +
      '. Skenario, bukan zona resmi. Ikuti informasi dari kanal resmi PVMBG.',
    'en-US':
      'Merapi simulation · ' +
      status +
      '. Simulated area only. Consult official PVMBG channels for information.',
  }
  const recKey = rec ? rec.id + ':' + rec.revision : 'new'
  const texts = buffer?.key === recKey ? buffer.texts : (rec?.texts ?? defaults)
  const editable = !rec || rec.status === 'DRAFT'
  const dirty = !!rec && JSON.stringify(texts) !== JSON.stringify(rec.texts)
  const quote = data.reports.data.find((r) => r.gunung_api.code === 'MER')?.laporan_terakhir
  const evidence: Evidence | null = quote
    ? {
        origin: kind,
        sourceLabel: sourceName[kind],
        level,
        levelLabel: status,
        noticenumber: quote.noticenumber,
        tanggal: quote.tanggal,
        rekomendasi: quote.rekomendasi,
      }
    : null
  const cells = towers.map((t) => ({
    id: t.id,
    pos: t.pos,
    radiusKm: t.radius,
    online: !offline.includes(t.id),
  }))
  const relation = new Map(candidatesOf(cells, zone).map((c) => [c.cellId, c.relation]))
  const candidates = ids.filter((i) => relation.has(i))
  const text = texts[lang],
    valid = ids.length > 0 && validMessage(text)
  const stamped = kind === 'recorded' ? '' : ' · Diperbarui ' + wib(data.updatedAt)
  const attribution = (kind === 'synthetic' ? '' : sourceName[kind] + stamped + ' · ') + disclaimer
  const cancelled = rec?.status === 'CANCELLED' && rec.cancelCap ? rec : undefined
  const xmlIds = rec ? rec.candidates.map((c) => c.cellId) : ids
  let xml = ''
  try {
    xml = cancelled
      ? capXml({
          sent: cancelled.cancelledAt!,
          language: lang,
          text: 'Pembatalan simulasi. ' + text,
          ids: xmlIds,
          status,
          attribution,
          msgType: 'Cancel',
          references: cancelled.cancelCap!.references,
        })
      : capXml({
          sent: rec?.dispatchedAt ?? rec?.createdAt ?? new Date().toISOString(),
          language: lang,
          text,
          ids: xmlIds,
          status,
          attribution,
        })
  } catch {
    xml = ''
  }
  const dispatched = rec?.status === 'DISPATCHED' ? rec : undefined
  const sent = dispatched ? coverage(sentIds(dispatched)).reached : 0
  function act(cmd: Command) {
    const out = apply(state, cmd, {
      now: Date.now(),
      actor: operatorActor,
      stale,
      reportVersion: evidence ? reportVersion(evidence) : null,
      offline,
    })
    set(out.state)
    if (!saveAlerts(out.state)) toast.error('Status pesan tidak tersimpan di perangkat ini.')
    if (!out.result.ok) {
      setError(
        out.result.code === 'INVALID_TRANSITION' || out.result.code === 'IDEMPOTENCY_CONFLICT'
          ? `Aksi ini tidak berlaku untuk status ${rec ? statusLabel[rec.status] : ''} saat ini.`
          : out.result.message,
      )
      return
    }
    setError(null)
    setBuffer(null)
    open(out.result.value.id)
  }
  const input = () => ({
    texts,
    evidence,
    zone,
    ids,
    cells,
    estimate: { reached, blind, label: 'estimasi' },
  })
  async function copy() {
    try {
      await navigator.clipboard.writeText(xml)
      toast.success('XML simulasi disalin')
    } catch {
      toast.error('Clipboard tidak tersedia. Gunakan unduh XML.')
    }
  }
  function exportCap() {
    if (xml)
      download(cancelled ? 'GEOREACH-Test-Cancel.xml' : 'GEOREACH-Test.xml', xml, 'application/xml')
  }
  function toggleOffline(id: string) {
    const next = offline.includes(id) ? offline.filter((i) => i !== id) : [...offline, id]
    saveOffline(next)
    setOffline(next)
  }
  const revise = rec && (
    <Button
      variant="outline"
      onClick={() => act({ type: 'revise', key: 'revise:' + rec.id, id: rec.id, input: input() })}
    >
      Buat revisi
    </Button>
  )
  const cancel = (label: string) =>
    rec && (
      <Button
        variant="ghost"
        onClick={() => act({ type: 'cancel', key: 'cancel:' + rec.id, id: rec.id })}
      >
        {label}
      </Button>
    )
  const results = rec?.results && (
    <Grid
      heads={['BTS', 'Hasil']}
      rows={rec.results.map((r) => [
        r.cellId,
        r.outcome === 'simulated_sent' ? 'Terkirim (simulasi)' : 'Sel offline, tidak terkirim',
      ])}
    />
  )
  return (
    <div className="stack">
      <Heading {...heading}>{role}</Heading>
      <div className="row">
        {['Sumber', 'Sasaran', 'Pratinjau & Simulasi'].map((s, i) => (
          <Button
            key={s}
            size="sm"
            variant={step === i ? 'default' : 'secondary'}
            disabled={i > step}
            aria-current={step === i ? 'step' : undefined}
            onClick={() => move(i)}
          >
            {i + 1}. {s}
          </Button>
        ))}
      </div>
      <motion.div
        className="stack"
        key={step}
        initial={reduce ? false : { opacity: 0.6, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
      >
        {step === 0 ? (
          <DataCard title="Gunung Merapi" action={<Level value={level} />}>
            <p className="sub">
              Laporan VAR{kind === 'synthetic' && ' contoh'}
              {quote && ' · ' + quote.tanggal + ' · ' + quote.noticenumber}
            </p>
            <blockquote className="p-4 rounded-xl bg-muted">
              {quote?.rekomendasi ?? 'Laporan belum tersedia.'}
            </blockquote>
            <div>
              <Button onClick={() => move(1)}>
                Tinjau sasaran <ArrowRight />
              </Button>
            </div>
          </DataCard>
        ) : step === 1 ? (
          <DataCard
            analysis
            title="Ringkasan sasaran"
            action={<Go to="/sasaran/MER">Ubah pilihan BTS</Go>}
          >
            <b>
              {ids.length} BTS · {ids.join(', ')}
            </b>
            <p>
              Estimasi {num(reached)} jiwa terjangkau ({num(percent)}%). Estimasi {num(blind)} jiwa
              di luar cakupan.
            </p>
            <p>{scenario} · Merapi 5 km</p>
            <Grid
              heads={['BTS', 'Hubungan dengan zona', 'Status', 'Demo']}
              rows={ids.map((id) => [
                id,
                relation.get(id) === 'dalam_zona'
                  ? 'Dalam zona'
                  : relation.get(id)
                    ? 'Menjangkau zona'
                    : 'Tidak menjangkau zona',
                offline.includes(id) ? 'Offline' : 'Online',
                <Button
                  size="sm"
                  variant="ghost"
                  aria-pressed={offline.includes(id)}
                  onClick={() => toggleOffline(id)}
                >
                  {offline.includes(id) ? 'Pulihkan' : 'Simulasikan padam'}
                </Button>,
              ])}
              empty="Belum ada BTS terpilih."
            />
            <p className="sub">
              {candidates.length} kandidat, {candidates.filter((i) => offline.includes(i)).length}{' '}
              offline · Cakupan perkiraan BTS sintetis.
            </p>
            {!ids.length && <p role="alert">Pilih minimal satu BTS.</p>}
            <div>
              <Button disabled={!ids.length} onClick={() => move(2)}>
                Susun pesan <ArrowRight />
              </Button>
            </div>
          </DataCard>
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
              <DataCard
                analysis
                title={
                  <>
                    Draf simulasi{' '}
                    {rec && (
                      <Badge variant="outline" className="ml-2 align-middle">
                        {statusLabel[rec.status]}
                      </Badge>
                    )}
                  </>
                }
                action={<Level value={level} />}
              >
                {rec ? (
                  <div className="sub space-y-1">
                    <p>
                      {rec.id} · revisi {rec.revision}
                      {rec.revisionOf && ' dari ' + rec.revisionOf} · Sandbox · Test · Private
                    </p>
                    <p>
                      Sel kandidat:{' '}
                      {rec.candidates
                        .map(
                          (c) =>
                            c.cellId +
                            (c.relation === 'dalam_zona' ? ' (dalam zona' : ' (menjangkau zona') +
                            (c.online ? ')' : ', offline)'),
                        )
                        .join(', ')}{' '}
                      · {scenario}
                    </p>
                    <p>
                      {rec.estimate
                        ? `Estimasi ${num(rec.estimate.reached)} jiwa`
                        : 'Estimasi tidak tersedia'}{' '}
                      · Sumber: {rec.evidence.sourceLabel}
                      {rec.evidence.noticenumber && ' · ' + rec.evidence.noticenumber}
                    </p>
                    <p>Instruksi sumber: {rec.evidence.rekomendasi}</p>
                    <p>
                      Kedaluwarsa {wib(rec.expiresAt)} (masa berlaku {draftTtlMin} menit)
                      {rec.approvedAt && ` · Disetujui ${rec.approvedBy} ${wib(rec.approvedAt)}`}
                    </p>
                  </div>
                ) : (
                  <div className="row">
                    {ids.length} BTS · Estimasi {num(reached)} jiwa · {scenario}
                  </div>
                )}
                <Tabs defaultValue="message" className="min-w-0">
                  <TabsList>
                    <TabsTrigger value="message">Pesan</TabsTrigger>
                    <TabsTrigger value="xml">CAP XML</TabsTrigger>
                  </TabsList>
                  <TabsContent value="message" className="space-y-3 mt-3">
                    <div className="between">
                      <Label htmlFor="draft">Teks pesan</Label>
                      <div className="row">
                        {(['id-ID', 'en-US'] as const).map((l) => (
                          <Button
                            size="sm"
                            key={l}
                            variant={lang === l ? 'secondary' : 'ghost'}
                            aria-pressed={lang === l}
                            onClick={() => language(l)}
                          >
                            {l === 'id-ID' ? 'ID' : 'EN'}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      id="draft"
                      className="min-h-32"
                      value={text}
                      maxLength={limit}
                      readOnly={!editable}
                      onChange={(e) =>
                        setBuffer({ key: recKey, texts: { ...texts, [lang]: e.target.value } })
                      }
                    />
                    <p className="sub text-right">
                      {text.length}/{limit} karakter simulasi
                      {!editable && ' · teks terkunci'}
                    </p>
                  </TabsContent>
                  <TabsContent value="xml" className="min-w-0">
                    <pre className="bg-slate-900 text-teal-100 text-xs rounded-xl p-4 max-h-72 overflow-auto">
                      {xml}
                    </pre>
                    <div className="row mt-2">
                      <Button variant="outline" disabled={!xml} onClick={copy}>
                        <Copy />
                        Salin XML
                      </Button>
                      <Button variant="outline" disabled={!xml} onClick={exportCap}>
                        <Download />
                        Unduh XML
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
                {editable && !valid && (
                  <p role="alert">
                    Isi pesan dengan huruf dan tanda baca biasa, tanpa karakter kontrol atau emoji.
                    Pilih minimal satu BTS.
                  </p>
                )}
                {!rec ? (
                  <>
                    <p>Belum ada draf. Simpan draf untuk memulai siklus.</p>
                    <div className="row">
                      <Button
                        disabled={!valid}
                        onClick={() =>
                          act({ type: 'create', key: crypto.randomUUID(), input: input() })
                        }
                      >
                        Simpan draf
                      </Button>
                      {view.items.length > 0 && (
                        <Button variant="ghost" onClick={() => open(null)}>
                          Kembali ke pesan terakhir
                        </Button>
                      )}
                    </div>
                  </>
                ) : rec.status === 'DRAFT' ? (
                  <div className="row">
                    {dirty && (
                      <Button
                        variant="outline"
                        onClick={() =>
                          act({ type: 'edit', key: 'edit:' + recKey, id: rec.id, texts })
                        }
                      >
                        Simpan perubahan
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button disabled={dirty}>Setujui draf</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Setujui draf ini?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Persetujuan belum mengirim apa pun. Pengiriman simulasi dikonfirmasi
                            terpisah.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Batal</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              act({ type: 'approve', key: 'approve:' + recKey, id: rec.id })
                            }
                          >
                            Setujui
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    {cancel('Batalkan draf')}
                  </div>
                ) : rec.status === 'APPROVED' ? (
                  <div className="row">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button>
                          <RadioTower />
                          Konfirmasi simulasi pengiriman
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Jalankan simulasi pengiriman?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tidak ada pesan yang dikirim ke operator atau ponsel.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <Attribution />
                        <OfficialDisclaimer />
                        <AlertDialogFooter>
                          <AlertDialogCancel>Batal</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              act({ type: 'dispatch', key: 'dispatch:' + rec.id, id: rec.id })
                            }
                          >
                            Mulai simulasi
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    {revise}
                    {cancel('Batalkan')}
                  </div>
                ) : rec.status === 'DISPATCHED' ? (
                  <>
                    <p>Tidak ada jaminan penerimaan di ponsel. Ini simulasi lokal.</p>
                    {results}
                    <div className="row">
                      {cancel('Batalkan (pesan pembatalan simulasi)')}
                      {revise}
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      {rec.status === 'FAILED'
                        ? rec.failReason
                        : rec.status === 'CANCELLED'
                          ? `Pesan dibatalkan pada ${wib(rec.cancelledAt!)}. Pembatalan ini simulasi.`
                          : `Masa berlaku habis pada ${wib(rec.expiresAt)}. Pesan tidak dapat disetujui atau dikirim.`}
                    </p>
                    {rec.status === 'FAILED' && results}
                    <div className="row">
                      {rec.status !== 'CANCELLED' && revise}
                      <Button
                        variant="ghost"
                        onClick={() => {
                          open('new')
                          setError(null)
                        }}
                      >
                        Draf baru
                      </Button>
                    </div>
                  </>
                )}
                {error && (
                  <p role="alert" className="text-magma text-xs font-bold">
                    {error}
                  </p>
                )}
                {stale && (
                  <p role="alert" className="text-magma text-xs font-bold">
                    {errorText.STALE_EVIDENCE}
                  </p>
                )}
                <p className="sub">
                  Unduh XML hanya menyimpan berkas Test ke perangkat. Jangan disiarkan.
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-pressed={staleDemo}
                  onClick={() => setStaleDemo(!staleDemo)}
                >
                  {staleDemo ? 'Demo: pulihkan data' : 'Demo: buat data kedaluwarsa'}
                </Button>
              </DataCard>
              <div className="mx-auto w-full max-w-80 border-[7px] rounded-[2.45rem] bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 border-slate-950 p-4 text-white shadow-xl min-h-[420px]">
                <div className="w-20 h-4 mx-auto rounded-full bg-black mb-5" />
                <div className="row justify-center my-6 text-xs">
                  <Smartphone size={16} />
                  GEOREACH · TEST
                </div>
                {dispatched || cancelled ? (
                  <motion.div
                    key={rec!.status + rec!.id}
                    role="status"
                    initial={reduce ? false : { scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white text-slate-900 rounded-2xl p-4"
                  >
                    <b>{cancelled ? 'Pesan pembatalan (simulasi)' : 'Pesan simulasi · Merapi'}</b>
                    <p className="my-2 whitespace-pre-wrap break-words">{text}</p>
                    <p className="text-[10px]">{attribution}</p>
                  </motion.div>
                ) : (
                  <p className="text-center text-sm">Menunggu simulasi</p>
                )}
              </div>
            </div>
            <DataCard analysis title="Perkiraan jangkauan simulasi">
              {dispatched && (
                <div role="status">
                  Estimasi{' '}
                  <b>
                    <Count key={dispatched.dispatchedAt} value={sent} />
                  </b>{' '}
                  ponsel terjangkau ·{' '}
                  <Count key={'-' + dispatched.dispatchedAt} value={sent} down /> tersisa dalam
                  simulasi. Sel offline tidak dihitung. Asumsi satu ponsel per jiwa: estimasi
                  jangkauan, bukan kepastian penerimaan.
                </div>
              )}
              <ZoneMap ids={ids} playing={!!dispatched} />
              <p className="sub">
                {scenario} · Cakupan perkiraan BTS sintetis. Rujukan metode OpenCelliD.
              </p>
            </DataCard>
          </>
        )}
      </motion.div>
      <DataCard analysis title="Daftar pesan dan jejak">
        <Grid
          heads={['Dibuat', 'ID', 'Status', 'Kandidat', '']}
          rows={view.items.map((r) => [
            wib(r.createdAt),
            r.id,
            statusLabel[r.status],
            r.candidates.length,
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                open(r.id)
                setError(null)
                move(2)
              }}
            >
              Buka
            </Button>,
          ])}
          empty="Belum ada pesan di perangkat ini."
        />
        <Grid
          heads={['Waktu', 'Aksi', 'ID', 'Status']}
          rows={view.events
            .slice(0, 8)
            .map((e) => [wib(e.at), e.action + ' · ' + e.actor, e.alertId, statusLabel[e.to]])}
          empty="Belum ada jejak."
        />
      </DataCard>
    </div>
  )
}
