import { useState } from 'react'
import guide from '@/content/siaga.md?raw'
import { DataCard, Heading, portal, Level } from '@/components/Data'
import { useData } from '@/lib/api/client'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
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
const content = guide
  .trim()
  .split(/^# /m)
  .filter(Boolean)
  .map((s) => s.trim().split(/\n+/))
const links = ['volcano']
const kit = [
  'Air minum',
  'Makanan tahan lama',
  'Senter dan baterai',
  'Radio portabel',
  'Perlengkapan P3K',
  'Obat pribadi',
  'Salinan dokumen penting',
  'Kebutuhan khusus keluarga',
]
function Credit({ slug }: { slug: string }) {
  return (
    <p className="sub">
      Rujukan{' '}
      <a
        target="_blank"
        rel="noreferrer"
        className="underline"
        href={'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/' + slug + '.html'}
      >
        American Red Cross
      </a>{' '}
      · Ditinjau 13 Des 2026
    </p>
  )
}
export default function Education() {
  const [packed, save] = useState(() =>
    kit.filter((k) => localStorage.getItem('gr-kit')?.split('|').includes(k)),
  )
  const data = useData()
  function set(list: string[]) {
    save(list)
    localStorage.setItem('gr-kit', list.join('|'))
  }
  return (
    <div className="stack">
      <Heading
        title="Edukasi & Kesiapsiagaan"
        sub="Panduan umum untuk simulasi keluarga. Ikuti instruksi resmi di wilayah Anda."
      />
      <Tabs defaultValue="volcano">
        <TabsList className="flex-wrap h-auto! w-full">
          {content.map(([name], i) => (
            <TabsTrigger value={links[i]} key={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        {content.map(([name, ...steps], i) => (
          <TabsContent key={name} value={links[i]}>
            <div className="grid gap-4 md:grid-cols-3 mt-3">
              {steps.map((s, j) => (
                <section key={j} className="bg-card rounded-2xl border shadow-sm p-5 space-y-3">
                  <div className="eyebrow">
                    {name} · 0{j + 1}
                  </div>
                  <h2>{['Sebelum', 'Saat kejadian', 'Sesudah'][j]}</h2>
                  <p>{s}</p>
                  <Credit slug={'types-of-emergencies/' + links[i]} />
                </section>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <div className="grid gap-4 md:grid-cols-2">
        <DataCard
          title="Tas siaga"
          action={
            <span className="sub">
              {packed.length}/{kit.length} siap
            </span>
          }
        >
          <Progress value={(packed.length / kit.length) * 100} aria-label="Kesiapan tas" />
          {kit.map((k) => (
            <Label className="min-h-7 leading-relaxed" key={k}>
              <Checkbox
                checked={packed.includes(k)}
                onCheckedChange={(v) => set(v ? [...packed, k] : packed.filter((s) => s !== k))}
              />
              {k}
            </Label>
          ))}
          <p className="sub">Daftar tersimpan hanya di perangkat ini.</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={!packed.length} variant="outline">
                Reset daftar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus semua centang?</AlertDialogTitle>
                <AlertDialogDescription>
                  Daftar tas siaga pada perangkat ini akan dikosongkan.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={() => set([])}>Hapus centang</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Credit slug="survival-kit-supplies" />
        </DataCard>
        <DataCard title="Glosarium">
          <h3>Tingkat aktivitas gunung api</h3>
          <p>
            Level adalah kategori aktivitas yang ditetapkan oleh PVMBG. Baca bersama rekomendasi
            untuk gunung yang bersangkutan.
          </p>
          <div className="row">
            {data.activity.latest.map((l) => (
              <Level key={l.level} value={l.level} />
            ))}
          </div>
          <p>
            <b>VAR</b> adalah laporan aktivitas gunung api. <b>KRB</b> berarti Kawasan Rawan
            Bencana.
          </p>
          <p className="sub">
            Rujukan{' '}
            <a
              href={portal + '/v1/edukasi/tingkat-aktivitas-gunung-api'}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              MAGMA Indonesia, PVMBG
            </a>{' '}
            · Ditinjau 13 Des 2026
          </p>
        </DataCard>
      </div>
    </div>
  )
}
