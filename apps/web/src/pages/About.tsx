import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { DataCard, Heading, OfficialDisclaimer } from '@/components/Data'
import { Grid } from '@/components/Grid'
import { Input } from '@/components/ui/input'
import licenses from '@/licenses.json'
export default function About() {
  const [q, set] = useState('')
  const rows = licenses.filter((r) =>
    (r.name + ' ' + r.scope + ' ' + r.license).toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <div className="stack">
      <Heading
        title="Tentang GEOREACH"
        sub="Petakan siapa yang terpapar, jangkau mereka tanpa internet."
      />
      <DataCard title="Dari laporan hingga simulasi">
        <p>
          Ketika akses internet terganggu, BPBD dan relawan perlu mengetahui siapa yang mungkin
          belum terjangkau. GEOREACH memperagakan cara menghubungkan laporan aktivitas dengan
          fasilitas, penduduk, dan menara seluler.
        </p>
        <Link reloadDocument className="font-bold text-signal row" to="/?demo=1">
          Ikuti tutorial interaktif <ArrowUpRight size={15} />
        </Link>
        <h3>Data dan batasan</h3>
        <p>Data gunung api mengikuti mode yang dijalankan:</p>
        <ul className="list-disc pl-5">
          <li>Mock: fixture sintetis di aplikasi, tanpa backend.</li>
          <li>
            Replay: rekaman respons MAGMA Indonesia, PVMBG, disajikan backend GEOREACH beserta waktu
            pengambilannya. Bukan kondisi terkini.
          </li>
          <li>
            Live: backend GEOREACH mengambil dari MAGMA Indonesia, PVMBG, dengan cache dan batas
            permintaan. Bila tidak tersedia, backend memakai data tersimpan atau rekaman.
          </li>
        </ul>
        <p>
          Penduduk, fasilitas, BTS, dan zona sasaran selalu sintetis. Layer WMS hanya aktif bila
          dikonfigurasi. Tidak ada siaran atau pengiriman ke operator. GEOREACH tidak berafiliasi
          dengan PVMBG.
        </p>
        <OfficialDisclaimer />
        <p>
          Peta dasar menggunakan{' '}
          <a className="underline" href="https://www.openstreetmap.org/copyright">
            © OpenStreetMap contributors
          </a>
          . Populasi, fasilitas dan BTS simulasi tidak mengambil data dari dataset lapangan. Rencana
          integrasi meliputi{' '}
          <a className="underline" href="https://api.worldpop.org/v3/media">
            WorldPop (CC BY 4.0)
          </a>{' '}
          dan{' '}
          <a className="underline" href="https://docs.opencellid.org/docs/attribution">
            OpenCelliD (CC BY-SA 4.0)
          </a>
          . Verifikasi lisensi versi dataset dan kewajiban berbagi serupa sebelum distribusi.
        </p>
      </DataCard>
      <DataCard title="Menjalankan aplikasi">
        <p>
          Bun, React, TypeScript, Vite, shadcn/ui, Leaflet, Recharts dan TanStack Query. Jalankan
          dari direktori sumber lokal dengan Bun. Buka URL yang dicetak Vite. Kode sumber ada di
          github.com/kkafi09/georeach.
        </p>
        <code className="bg-muted p-3 rounded-xl break-words">
          cd apps/web &amp;&amp; bun install &amp;&amp; bun run dev
        </code>
        <h3>Penggunaan asisten AI</h3>
        <p>
          Tim menggunakan asisten pengembangan AI untuk menyusun antarmuka, membuat data simulasi,
          dan membantu pengujian. Tim bertanggung jawab atas pemeriksaan dan hasil akhir.
        </p>
        <h3>Audit dependensi</h3>
        <p>
          13 Desember 2026 · bun audit 1.4.5 · 252 paket diperiksa, tidak ada kerentanan yang
          dilaporkan.
        </p>
      </DataCard>
      <DataCard
        title={'Komponen dan lisensi (' + rows.length + ')'}
        action={
          <a href="/THIRD-PARTY-NOTICES.txt" className="text-signal font-semibold" download>
            Unduh pemberitahuan lisensi
          </a>
        }
      >
        <Input
          aria-label="Cari komponen"
          value={q}
          maxLength={80}
          onChange={(e) => set(e.target.value)}
          placeholder="Nama, kategori atau lisensi…"
        />
        <Grid
          heads={['Nama dan sumber', 'Versi', 'Lisensi', 'Peran']}
          rows={rows.map((r) => [
            <a href={r.url} rel="noreferrer" target="_blank" className="text-signal underline">
              {r.name}
            </a>,
            r.version,
            r.license,
            r.scope,
          ])}
        />
      </DataCard>
    </div>
  )
}
