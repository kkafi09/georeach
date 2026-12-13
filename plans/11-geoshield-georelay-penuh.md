# 11 — GeoShield (IPS) dan GeoRelay penuh

Status: Peta jalan, belum dikerjakan. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Rujukan: FSD FR-05, FR-08, AC-05, AC-08, matriks ketergantungan §4, skrip demo §6 langkah 4; PRD PR-05, PR-08; keputusan D8 ([penyesuaian-prd-fsd.md](../docs/kerja/penyesuaian-prd-fsd.md)). Pola mengikuti [08](08-geo-readiness.md): mesin hitung murni, fixture sintetis, halaman rincian, tes `bun test`. Hanya `apps/web`; tidak menyentuh `apps/api`.

## 1. Tujuan

1. **GeoShield**: IPS berversi (`ips-1`) dengan faktor terdokumentasi, alasan per fasilitas, status "Belum dinilai" bila data tidak ada, dua mode (mitigasi dan inspeksi berlabel proksi), daftar dan peta prioritas. IPS adalah urutan pemeriksaan, **bukan** penilaian kerusakan atau keselamatan struktur, dan **tidak pernah** memengaruhi DRS (FSD §4: "Not a DRS input"; AC-07).
2. **GeoRelay**: deteksi celah cakupan per desa dari BTS terpilih dan outage simulasi (gabungan cakupan aktif, bukan penjumlahan), rekomendasi kanal alternatif per celah beserta alasan, lembar cetak ringkas, dan toggle outage yang menurunkan **kualitas** estimasi penduduk tanpa klaim evakuasi berhasil atau pesan diterima.
3. Seluruh data sintetis, berlabel "GEOREACH — data simulasi". Tidak ada panggilan ke radio, SMS, sirene, atau jaringan telekomunikasi.

## 2. Rujukan FR dan AC

| Butir | Isi yang relevan | Ditangani di |
| :-- | :-- | :-- |
| FR-05 | Aturan tunggal; input: geometri, kelas kritikalitas, sumber/versi; geometri hilang = belum dinilai; daftar terurut skor menurun lalu ID stabil; filter kategori, prioritas, desa; label mode | §5 A |
| AC-05 | Fasilitas kritis beririsan peringkat benar; tanpa H pakai kebijakan dua faktor; belum dinilai bukan nol; filter dan hitungan konsisten; alasan terlihat; mode mengubah label/geometri tanpa klaim kerusakan | §5 A, §7 |
| FR-08 | Bagian target di luar gabungan cakupan aktif = potensi celah (bukan jaminan gagal); rekomendasi radio/HT, sirene, pengumuman, RT/RW/relawan, cetak berdasar ketersediaan terdokumentasi atau "tidak diketahui"; tidak mengaktifkan perangkat; cetak memuat sumber, waktu, masa berlaku, DEMO | §5 B |
| AC-08 | Menonaktifkan sel mengubah area tak tercakup; sel aktif yang tumpang tindih tidak membuat celah palsu; rencana alternatif tampil walau cakupan tinggi; tanpa panggilan radio/SMS | §5 B, §7 |
| AC-03 (terkait) | BTS outage tetap target tetapi tidak dihitung terkirim | §5 B |
| AC-04 (terkait) | Outage tidak menyiratkan penduduk sebenarnya berkurang; label ketidakpastian | §5 B |
| FSD §6 langkah 4 | Toggle outage: celah dan saran relay muncul, kualitas populasi turun, tanpa klaim evakuasi berhasil | §6 |

## 3. Kondisi sekarang (bukti)

Nomor baris dari pohon kerja pada commit `f6fc69e`.

- **IPS bukan rumus FSD.** `apps/web/src/lib/api/mock/analysis.ts:93-98`: `ips()` = `round(60*(1-km/radius))` + bobot kategori (Kesehatan 40, Sekolah 30). Tidak berversi, tidak ada `unassessed` terstruktur (hanya `null`), tidak ada faktor H. Rumus FSD FR-05 adalah `IPS=(0.5E+0.3C)/0.8` untuk dua faktor.
- **`sites` mencampur dua peran**: satu "fasilitas" sekaligus satu desa (`residents`, `area`) di `analysis.ts:13-86`; `total` dan `range` dihitung darinya (`:90`, `:92`); `ZoneMap.tsx:51-77` dan `mock/readiness.ts:2` (`import { sites }`) juga bergantung padanya. Menambah fasilitas ke `sites` akan menggandakan penduduk dan merusak DRS/peta.
- **Daftar IPS ada di Exposure**: `Exposure.tsx:140-194`; urut skor menurun (`:41-45`) tanpa pengurutan sekunder ID stabil; filter hanya jenis (`:145-150`); kolom alasan hanya `jarak +N · jenis +M` (`:179-181`); "Belum dinilai" tampil teks biasa (`:184`); tanpa mode inspeksi, tanpa peta prioritas; CSV memakai `ips(s)` (`:68`). Catatan `:189-193` sudah menyatakan "bukan penilaian kerusakan" tetapi tidak menyebut DRS.
- **Peta tidak mewarnai prioritas**: `ZoneMap.tsx:65-77` menandai S dan + dengan kelas `cluster` yang seragam.
- **Cakupan = penjumlahan**: `mock/towers.ts:50-58` `coverage()` menjumlah `people` tiap BTS terpilih; `blind = total - reached`. Tumpang tindih BTS tidak dihitung dan tidak ada geometri desa terhadap radius BTS, sehingga AC-08 ("sel aktif yang tumpang tindih tidak membuat celah palsu") belum bisa terpenuhi.
- **Tidak ada outage**: `lib/useTargets.ts:1-17` hanya menyimpan daftar `ids` terpilih (`sessionStorage 'gr-targets'`). BTS tidak punya status. Tidak ada toggle outage simulasi.
- **GeoRelay hanya tiga butir statis**: `Targets.tsx:56-63` (tampil bila `blind > 0`, hilang bila cakupan penuh; tanpa alasan, tanpa per-celah, tanpa ketersediaan). Melanggar AC-08 "rencana tampil walau cakupan tinggi".
- **Tidak ada halaman cetak**: `style.css` tidak memuat `@media print` (grep kosong). `Shell.tsx:141` (`<aside>`) dan `:156` (`<header>`) akan ikut tercetak.
- **Pemakai `useTargets`**: `Messages.tsx:121` (`ids, reached, blind, percent`) dan `:220`, `:236`, `:380-382`. Mengubah definisi `reached` mengubah angka di halaman Pesan.
- **Pola yang dipakai ulang**: mesin murni + versi + tes seperti `lib/readiness.ts` (`version = 'drs-1'`, `:1`) dan `scripts/readiness.test.ts`; fixture + `localStorage` + reset seperti `mock/readiness.ts:50`, `:90-92`; peran operator lewat `sessionStorage 'gr-role'` (`Readiness.tsx:43`, `Messages.tsx:76,95`); navigasi `Shell.tsx:48-54`, rute `main.tsx:33-36`, tab `AnalysisHeader.tsx:18-22`; skrip tes `package.json:13-14`, CI `.github/workflows/deploy.yml:36`; lint `scripts/check.sh` mewajibkan `DataCard` di setiap `pages/*.tsx` dan melarang `<select>`, `confirm()`, `alert()`.
- Cek geometri fixture (dihitung dengan pengambilan sampel titik dalam poligon `area` terhadap radius `towers`): dengan keempat BTS aktif, bagian desa tercakup: Utara 0,88, Barat 1,00, Timur 1,00, Selatan 0,72. Mematikan MR-03 menjadikan Timur 0,00; mematikan MR-04 menurunkan Selatan ke sekitar 0,35. Jadi fixture sudah cukup untuk demo celah tanpa mengubah posisi BTS. Angka ini dipakai sebagai nilai harapan di tes.

## 4. Rumus dan aturan

### 4.1 GeoShield `ips-1` (semua bobot dan ambang berstatus "usulan", sesuai FSD)

| Elemen | Definisi | Catatan |
| :-- | :-- | :-- |
| E (keterpaparan, 0-100) | `100 × max(0, 1 − km / R)` dengan `R = 5` km (`radius` zona skenario) dan `km` jarak fasilitas ke titik pusat zona sintetis | Proksi sintetis, bukan zona KRB resmi. Fasilitas di luar geometri aktif: tidak diberi E |
| C (kritikalitas, 0-100) | Kesehatan 100, Sekolah 75 | Rasio 100:75 sama dengan bobot lama 40:30. Kategori tanpa kelas (mis. Balai desa) = belum dinilai |
| H (ketergantungan layanan terverifikasi) | Opsional. Tidak ada di fixture | Dihitung hanya bila **semua** fasilitas dalam satu tampilan punya H terverifikasi (kebijakan tingkat insiden, tidak dicampur) |
| IPS dua faktor (default `ips-1`) | `(0.5·E + 0.3·C) / 0.8`, dibulatkan 1 desimal | Rumus FSD FR-05 |
| IPS tiga faktor | `0.5·E + 0.3·C + 0.2·H` | Hanya kebijakan `three-factor`; mesin mendukung, UI tidak mengaktifkan |
| Urutan | skor menurun, lalu `id` naik (leksikografis) | Deterministik (FR-05) |
| Kelas prioritas (usulan) | Tinggi ≥ 60; Sedang [40, 60); Rendah < 40; Belum dinilai | Untuk filter dan warna peta |

Status keluaran per fasilitas (`status`), berurutan bila lebih dari satu berlaku:

| Status | Syarat | Tampil |
| :-- | :-- | :-- |
| `unassessed` | geometri/posisi hilang, atau kategori tanpa kelas kritikalitas | "Belum dinilai" + alasan; daftar terpisah di bawah daftar peringkat; **tidak pernah 0** |
| `outside` | posisi ada, jarak ≥ jari-jari geometri aktif mode | "Di luar geometri yang dianalisis. Bukan sertifikasi keselamatan." Hanya di tampilan inventaris |
| `scored` | sisanya | skor + alasan |

Dua mode (hanya mengubah label dan geometri, tidak ada klaim kerusakan):

| Mode | Geometri aktif | Label wajib |
| :-- | :-- | :-- |
| `mitigasi` | zona skenario sintetis, radius 5 km | "Zona simulasi, bukan zona resmi" |
| `inspeksi` | geometri **proksi** sintetis, radius `proxyRadius = 4` km (turunan zona bahaya simulasi) | "Proksi dari geometri bahaya simulasi, bukan geometri dampak aktual. Tidak ada penilaian kerusakan. Inspeksi hanya bila otoritas mengizinkan akses." |

E tetap dinormalisasi terhadap `R = 5` di kedua mode, jadi skor satu fasilitas sama di kedua mode; mode hanya menentukan fasilitas mana yang beririsan. Hanya satu kebijakan dan satu mode aktif dalam satu tampilan terurut.

Alasan per fasilitas (string tersusun dari data, bukan teks bebas): `Jarak 3,1 km ke pusat zona simulasi (E 38) · kategori Kesehatan (C 100) · IPS 61,3 (ips-1, dua faktor, tanpa H)`. Untuk `unassessed`: `Belum dinilai: geometri tidak tersedia` atau `Belum dinilai: kategori belum punya kelas kritikalitas`.

Nilai harapan fixture lama dengan `ips-1`: Klinik Simulasi 02 = 61,3; SD Simulasi 01 = 54,4; Puskesmas Simulasi 04 = 48,8; SMP Simulasi 03 = 44,4. Urutan sama seperti sekarang, jadi demo tidak berubah.

Pagar terhadap DRS: modul IPS tidak mengimpor `lib/readiness.ts` dan sebaliknya; tes memeriksa `scoreVillage` identik sebelum dan sesudah IPS dihitung (§7).

### 4.2 GeoRelay `relay-1`

| Elemen | Aturan |
| :-- | :-- |
| BTS aktif | terpilih (`useTargets.ids`) **dan** tidak outage simulasi. BTS outage tetap menjadi target tetapi tidak dihitung terkirim (AC-03) |
| Fraksi tercakup desa `f` | pengambilan sampel kisi tetap 25×25 pada kotak pembatas poligon `area`, hanya titik di dalam poligon; titik tercakup bila berada dalam radius **salah satu** BTS aktif (gabungan, bukan jumlah). Deterministik. Dengan demikian BTS yang tumpang tindih tidak membuat celah palsu (AC-08) |
| Penduduk tercakup | `Σ residents_desa × f` dibulatkan. Asumsi: penduduk tersebar merata dalam desa (sintetis) |
| Celah | desa dengan bagian tak tercakup `1 − f ≥ 0,10` (ambang usulan) ditandai "potensi celah". Bukan jaminan komunikasi gagal (FR-08) |
| Alasan celah | `Sekitar 28% wilayah desa Selatan di luar cakupan BTS aktif. Penyebab: MR-04 padam (simulasi).` Penyebab: "BTS tidak dipilih", "BTS padam simulasi", atau keduanya |
| Kompatibilitas ponsel | tidak ada data. Selalu dicatat "tidak diketahui" dalam catatan, bukan angka |
| Kualitas populasi desa | `degraded` bila ada BTS outage yang cakupannya beririsan dengan desa (≥ 1 titik sampel di dalam radius BTS outage); selain itu `normal`. **Angka penduduk (`r_min/r_base/r_max`) tidak diubah**; yang berubah hanya flag kualitas dan teks. Tidak pernah `0`. FSD FR-04: "outage ... `degraded`/`unavailable`, never false zero" |
| Kualitas keseluruhan | `degraded` bila ada satu desa `degraded` |

Katalog kanal (FSD FR-08), urutan tetap:

| ID | Kanal | Dipilih untuk |
| :-- | :-- | :-- |
| `sirene` | Sirene desa | celah desa |
| `pengeras` | Pengumuman publik (pengeras suara desa/rumah ibadah) | celah desa |
| `radio` | Radio/HT dan radio komunitas | celah desa |
| `relawan` | RT/RW dan relawan (kunjungan, kentongan) | celah desa |
| `cetak` | Materi cetak | semua kondisi |

Ketersediaan per desa dan kanal berasal dari fixture: `tercatat` (ada catatan sintetis) atau `tidak diketahui` (eksplisit). Aturan urutan rekomendasi per celah: `tercatat` dahulu, lalu `tidak diketahui`, dalam urutan katalog. Tiap rekomendasi membawa alasan, mis. `Sirene: tercatat di fixture simulasi untuk desa Selatan; belum diverifikasi lapangan` atau `Radio/HT: ketersediaan tidak diketahui; verifikasi sebelum diandalkan`. Tidak ada tombol "aktifkan". Rencana alternatif **selalu** tampil, juga ketika tidak ada celah ("Tidak ada celah terdeteksi pada simulasi ini. Kanal paralel tetap disarankan.", AC-08). Teks tegas di semua tampilan outage: "Simulasi. Tidak ada konfirmasi pesan diterima atau warga mengungsi."

## 5. Model data (TypeScript) dan fixture

### 5.1 Tipe (berkas `apps/web/src/lib/shield.ts`, `relay.ts`)

```ts
// shield.ts
export const version = 'ips-1'
export type Mode = 'mitigasi' | 'inspeksi'
export type Policy = 'two-factor' | 'three-factor'
export type Category = 'Sekolah' | 'Kesehatan' | 'Balai desa'
export type Facility = {
  id: string                 // stabil, dipakai pengurut sekunder
  name: string
  kind: Category
  village: string            // 'Utara' | 'Barat' | 'Timur' | 'Selatan'
  km: number | null          // null = geometri tidak tersedia
  pos: Point | null
  h?: number                 // H terverifikasi 0-100, opsional
}
export type Assessment =
  | { status: 'scored'; id: string; score: number; e: number; c: number; h?: number
      priority: 'Tinggi' | 'Sedang' | 'Rendah'; reason: string }
  | { status: 'outside'; id: string; reason: string }
  | { status: 'unassessed'; id: string; reason: string }
export type View = {
  version: typeof version; mode: Mode; policy: Policy; label: string
  ranked: Assessment[]; unassessed: Assessment[]; outside: Assessment[]
  computedAt: string
}
export function assess(f: Facility, mode: Mode, policy: Policy): Assessment
export function buildView(list: Facility[], mode: Mode, now: number): View
```

`buildView` memilih `three-factor` hanya bila semua fasilitas `scored`-kandidat punya `h`; selain itu `two-factor`. Hitungan "terdaftar = peringkat + belum dinilai + di luar" harus sama dengan panjang daftar masukan.

```ts
// relay.ts
export const version = 'relay-1'
export type Channel = 'sirene' | 'pengeras' | 'radio' | 'relawan' | 'cetak'
export type Availability = 'tercatat' | 'tidak diketahui'
export type Gap = {
  village: string; uncoveredShare: number     // 0-1
  causes: ('tidak dipilih' | 'padam simulasi')[]
  quality: 'normal' | 'degraded'
  reason: string
  advice: { channel: Channel; availability: Availability; reason: string }[]
}
export type RelayResult = {
  version: typeof version
  perVillage: { village: string; covered: number; quality: 'normal' | 'degraded' }[]
  reached: number; blind: number; percent: number
  gaps: Gap[]; plan: Gap['advice']           // plan selalu terisi
  quality: 'normal' | 'degraded'
}
export function analyse(selectedIds: string[], outageIds: string[]): RelayResult
```

`Tower` (`mock/towers.ts`) tidak berubah; outage disimpan terpisah di hook. `coverage(ids)` yang lama dipertahankan sebagai pembungkus `analyse(ids, [])` agar `useTargets` dan `Messages` tetap kompatibel.

### 5.2 Fixture tambahan

- `apps/web/src/lib/api/mock/facilities.ts` (baru): `facilities: Facility[]` berisi empat fasilitas lama (dipindah dari `sites`, `id` `F-01`..`F-04`, `km` sama) ditambah:
  - `F-05` Balai Desa Simulasi 05, `Balai desa`, Utara, `km` 1,9 (kategori tanpa kelas, maka belum dinilai);
  - `F-06` SD Simulasi 06, Sekolah, Barat, `km: null`, `pos: null` (geometri hilang, maka belum dinilai);
  - `F-07` Klinik Simulasi 07, Kesehatan, Selatan, `km` 6,4 (di luar geometri).
  Posisi `pos` sintetis di dalam kotak peta yang ada.
- `apps/web/src/lib/api/mock/relayAssets.ts` (baru): `Record<desa, Record<Channel, Availability>>`. Variasi disengaja: Utara sirene dan pengeras `tercatat`; Barat radio `tercatat`; Timur sirene `tercatat`; Selatan semua `tidak diketahui` kecuali relawan `tercatat`. Semua sintetis, tanpa klaim kondisi nyata.
- `sites`, `total`, `range`, `roads` di `analysis.ts` tidak diubah; `ips()` lama menjadi pembungkus tipis ke `assess` lalu dihapus bila tidak ada pemakai tersisa (`Exposure.tsx:14`, `:43`, `:68`, `:170` dialihkan).

## 6. Pekerjaan terinci

### A. GeoShield (urutan = prioritas pemotongan dari bawah)

A1. **Mesin murni** `apps/web/src/lib/shield.ts` (baru): konstanta (bobot, `R`, `proxyRadius`, ambang kelas, kelas kritikalitas) di satu tempat dengan `version = 'ips-1'`; `assess`, `buildView`. Tanpa jaringan, tanpa efek samping, tidak mengimpor `readiness.ts`.

A2. **Fixture** `mock/facilities.ts`; alihkan impor di `Exposure.tsx`.

A3. **Halaman `/prioritas/MER`** `apps/web/src/pages/Shield.tsx` (baru), memakai `Heading`, `DataCard`, `Grid`, `Metrics`, `Choice`, `Button` (pola `Exposure.tsx`). Pindahkan kartu "Prioritas inspeksi (IPS)" dari `Exposure.tsx:140-194` ke sini; di `Exposure.tsx` sisakan satu tautan `Go` "Prioritas fasilitas (IPS)" menggantikan kartu. Fitur halaman:
- pilihan mode (`Choice`: Mitigasi / Inspeksi proksi), label mode selalu tampak;
- filter Jenis, Prioritas, Desa (`Choice`, bukan `<select>`); hitungan "N dari M fasilitas" berasal dari daftar yang sama dengan baris tabel;
- tabel peringkat: peringkat, fasilitas, jenis, desa, jarak, IPS, kelas, **alasan** (satu baris per fasilitas, selalu terlihat);
- bagian terpisah "Belum dinilai" (alasan per baris) dan "Di luar geometri yang dianalisis" (inventaris);
- ekspor CSV (pola `csv()` di `Exposure.tsx:48-83`) dengan kolom versi, mode, alasan, sumber, penafian;
- kartu "Cara membaca IPS" dengan rumus, bobot (berstatus usulan), versi `ips-1`, dan penegasan di §4 (§8 menyalin teksnya).

A4. **Peta prioritas** `ZoneMap.tsx`: prop opsional `shield?: View`. Bila ada, penanda fasilitas diwarnai menurut kelas (Tinggi, Sedang, Rendah, Belum dinilai abu-abu) dan lingkaran geometri aktif mode digambar dengan label proksi pada mode inspeksi. Fasilitas tanpa `pos` tidak digambar dan disebut di tabel ("tidak ada geometri"), tanpa buffer buatan (FSD FR-02). Tooltip memuat nama, IPS, kelas. Palet bukan hijau dan tidak sama dengan warna level gunung api (`Data.tsx:158`) maupun kelas DRS (`Readiness.tsx`); tambahkan beberapa kelas CSS marker kecil di `style.css`, tanpa pola visual baru. Legenda terpisah di bawah peta (pola `sub` di `Exposure.tsx:126-129`). Alternatif tabel sudah ada (A3).

A5. **Navigasi**: item `['/prioritas/MER', 'Prioritas', ...]` di `Shell.tsx:48-54`, rute di `main.tsx:33-36`, tab baru di `AnalysisHeader.tsx:18-22` (nilai `prioritas`; handler `go('/'+v+'/MER')` sudah cocok).

A6. **Beranda** (opsional): satu kartu kecil di `Dashboard.tsx` (daftar `:34`) "Prioritas fasilitas" berisi tautan. Potong dulu bila waktu habis.

### B. GeoRelay

B1. **Mesin murni** `apps/web/src/lib/relay.ts` (baru): `analyse` seperti §4.2, memakai `towers`, `sites` (poligon dan `residents`), `relayAssets`. Utilitas titik-dalam-poligon dan jarak ekuirektangular kecil di file yang sama (tanpa dependensi baru).

B2. **Fixture** `mock/relayAssets.ts` (§5.2).

B3. **Hook** `lib/useTargets.ts`: tambah `outage: string[]` (`sessionStorage 'gr-outage'`, difilter ke ID yang dikenal), `toggleOutage(id)`, `resetOutage()`, dan kembalikan `RelayResult` (`reached`, `blind`, `percent`, `gaps`, `plan`, `quality`). `toggle`, `ids` tetap. `Messages.tsx` (`:121`, `:220`, `:236`, `:380-382`) otomatis memakai angka baru; periksa teks agar tidak menyiratkan keberhasilan penerimaan (kata "terjangkau" tetap berarti estimasi cakupan sel).

B4. **Halaman `/relay/MER`** `apps/web/src/pages/Relay.tsx` (baru), `DataCard` di tiap bagian:
- kartu "Simulasi outage BTS": daftar BTS dengan dua kontrol (terpilih, padam simulasi) memakai `Checkbox` (pola `Targets.tsx:276-280`), tombol "Atur ulang outage". Hanya terlihat pada mode Operator demo (`gr-role`, pola `Readiness.tsx:43`); mode publik membaca hasil saja.
- `Metrics`: BTS aktif, jiwa tercakup, cakupan %, jiwa di celah (estimasi), plus status kualitas populasi;
- peta `ZoneMap ids={aktif}` dengan BTS padam digambar putus-putus abu-abu bertanda "padam (simulasi)";
- tabel celah per desa: bagian tak tercakup, penyebab, alasan, kualitas;
- rencana kanal alternatif per celah (urutan dan alasan §4.2) dan rencana umum yang selalu tampil;
- tombol "Cetak lembar" (`window.print()`), tanpa kirim apa pun.

B5. **`Targets.tsx`**: ganti blok statis `:56-63` dengan ringkasan celah dan tautan `Go` ke `/relay/MER`; tetap tampilkan satu baris rencana alternatif walau `blind = 0`. Kolom BTS menampilkan status "padam simulasi" bila ada. Ubah `AnalysisHeader` agar tab "Relay" muncul.

B6. **Populasi terdegradasi**: di `Exposure.tsx` (blok metrik `:96-121`) tampilkan baris "Kualitas estimasi: normal | terdegradasi" dan, saat terdegradasi, daftar desa terdampak dan catatan "BTS padam tidak berarti jumlah penduduk berkurang. Angka tidak diubah." Rentang `r_min/r_base/r_max` tetap. Tidak ada angka nol. `PopulationChart` tidak diubah, hanya diberi anotasi teks bila terdegradasi.

B7. **Lembar cetak**: komponen `RelaySheet` di `Relay.tsx` (kelas `print-sheet`, `sr-only` di layar tidak dipakai; ditampilkan hanya saat cetak lewat CSS). Isi, satu halaman A4:
  1. Banner `SIMULASI — BUKAN PERINGATAN RESMI` (`lib/cap.ts:2`) dan penafian `disclaimer`;
  2. Judul, gunung, level terkini (dari `useData()`), sumber (`sourceName`), waktu data (`wib(data.updatedAt)`) dan waktu cetak;
  3. Ringkasan: BTS aktif/padam, estimasi cakupan, desa dengan potensi celah;
  4. Tabel desa celah dan kanal alternatif berurutan beserta alasan dan ketersediaan;
  5. Kotak "Masa berlaku": "Lembar simulasi. Tidak ada masa berlaku resmi. Periksa ulang sebelum dipakai. Informasi resmi: magma.esdm.go.id."
  Tidak ada pesan CAP baru yang dibuat. Teks pesan dari halaman Pesan tidak disimpan lintas halaman saat ini (tidak ada penyimpanan di `Messages.tsx`), jadi lembar tidak mengutip isi pesan; menyimpan pesan ke `sessionStorage` untuk dikutip adalah P1 dan masuk garis potong.
  CSS di `style.css` (satu blok `@media print`): sembunyikan `aside`, `header`, kontrol (`button`, `.noprint`), tampilkan `.print-sheet`, latar putih, hitam-putih, `break-inside: avoid` pada tabel, tanpa warna sebagai satu-satunya pembeda.

B8. **Navigasi**: item `['/relay/MER', 'Relay', ...]` di `Shell.tsx`, rute di `main.tsx`.

### C. Tes dan CI

C1. `apps/web/scripts/shield.test.ts` dan `apps/web/scripts/relay.test.ts` (pola `readiness.test.ts`: `import { test, expect } from 'bun:test'`, fungsi pembantu pembuat data).
C2. `apps/web/package.json`: skrip `test:shield`, `test:relay` di samping `:13-14`; `deploy.yml:36` tambah dua langkah yang sama dengan `test:readiness`.
C3. Jalankan `bun run lint`, `typecheck`, semua `test:*`.

### Berkas yang diubah atau dibuat

| Aksi | Berkas |
| :-- | :-- |
| Baru | `apps/web/src/lib/shield.ts`, `apps/web/src/lib/relay.ts`, `apps/web/src/lib/api/mock/facilities.ts`, `apps/web/src/lib/api/mock/relayAssets.ts`, `apps/web/src/pages/Shield.tsx`, `apps/web/src/pages/Relay.tsx`, `apps/web/scripts/shield.test.ts`, `apps/web/scripts/relay.test.ts` |
| Ubah | `apps/web/src/pages/Exposure.tsx`, `Targets.tsx`, `apps/web/src/lib/useTargets.ts`, `apps/web/src/lib/api/mock/analysis.ts` (hapus `ips` lama), `mock/towers.ts` (`coverage` jadi pembungkus), `apps/web/src/components/ZoneMap.tsx`, `AnalysisHeader.tsx`, `apps/web/src/Shell.tsx`, `apps/web/src/main.tsx`, `apps/web/src/style.css`, `apps/web/package.json`, `.github/workflows/deploy.yml` (dua baris tes), opsional `pages/Dashboard.tsx`, `pages/Messages.tsx` (hanya bila teks perlu penyesuaian) |
| Tidak boleh disentuh | `apps/api/**`, `lib/readiness.ts`, `mock/readiness.ts` (kecuali impor `sites` tetap valid), `lib/api/types.ts` |

## 7. Perilaku UI (teks Indonesia, pola komponen yang ada, tanpa polesan visual baru)

Judul dan teks tetap (disalin apa adanya):

- Header halaman Prioritas: judul "Prioritas Fasilitas", sub "Skor IPS ips-1 dari data simulasi Merapi. Untuk urutan pemeriksaan, bukan penilaian kerusakan."
- Catatan wajib di kartu IPS: "IPS adalah urutan prioritas inspeksi dan mitigasi berbasis kedekatan ke zona simulasi dan kategori fasilitas. IPS bukan penilaian kerusakan, bukan penilaian keselamatan struktur, dan tidak memengaruhi DRS maupun keputusan siaran. Bobot dan ambang masih usulan."
- Mode inspeksi: label proksi §4.1 tampil di atas tabel dan di legenda peta.
- Belum dinilai: baris tersendiri, "Belum dinilai" + alasan, tanpa angka 0.
- Tampilan kosong hasil filter: `Empty` "Tidak ada fasilitas untuk filter ini." Hitungan tetap konsisten.
- Header Relay: judul "GeoRelay", sub "Potensi celah cakupan dan saran kanal alternatif dari simulasi. Tidak ada pesan, radio, atau sirene yang dikirim atau diaktifkan."
- Saat outage aktif: `role="status"` "Simulasi outage: MR-0X padam. Estimasi N jiwa berada di luar cakupan BTS aktif. Kualitas estimasi penduduk terdegradasi. Tidak ada konfirmasi pesan diterima atau warga mengungsi."
- Tidak ada kata "aman", "terlindungi", "berhasil", "terkirim ke ponsel". Gunakan "estimasi cakupan", "potensi celah". Palet tidak memakai hijau untuk arti keselamatan.
- Semua halaman memuat `DataCard` (lint), label `scenario`/"Simulasi" via `AnalysisHeader` atau `Heading`, dan penafian `disclaimer`.
- Operator demo vs publik: kontrol outage dan atur ulang hanya pada mode Operator; publik membaca ringkasan tanpa kontrol tulis (FSD AC-09).
- Aksesibilitas: tabel sebagai alternatif peta, label teks selain warna, kontrol berlabel.

## 8. Tes (pemetaan AC satu per satu)

`apps/web/scripts/shield.test.ts`

| Tes | AC / butir |
| :-- | :-- |
| fasilitas kritis beririsan (Klinik 02, km 3,1) = 61,3 dan peringkat pertama di atas SD 01 (54,4), Puskesmas 04 (48,8), SMP 03 (44,4) | AC-05 peringkat benar |
| tanpa `h` memakai `two-factor` dan `(0.5E+0.3C)/0.8`; bila semua kandidat punya `h` memakai `three-factor` `0.5E+0.3C+0.2H`; campuran `h` sebagian jatuh ke `two-factor` untuk seluruh tampilan | AC-05 kebijakan tunggal |
| `km: null` atau `pos: null` = `unassessed`, skor tidak ada (bukan 0), tampil di daftar terpisah | AC-05 belum dinilai bukan nol |
| kategori tanpa kelas kritikalitas = `unassessed` dengan alasan | FR-05 |
| `km ≥ R` = `outside`, tidak masuk peringkat | FR-05 |
| `ranked.length + unassessed.length + outside.length == masukan.length` untuk tiap mode dan filter | AC-05 filter dan hitungan konsisten |
| urutan skor menurun, seri diurut `id` naik | FR-05 deterministik |
| setiap `Assessment` memiliki `reason` berisi jarak, kategori, skor, versi | AC-05 alasan terlihat |
| mode `inspeksi` (4 km) menjadikan Puskesmas 04 (4,1 km) `outside` sementara skornya pada mode `mitigasi` tetap 48,8; label mode berbeda; hasil tidak memuat kata kerusakan/aman | AC-05 mode mengubah label/geometri tanpa klaim kerusakan |
| `scoreVillage` dari `readiness.ts` untuk data uji tetap sama sebelum dan sesudah `buildView` dijalankan, dan `shield.ts` tidak mengimpor `readiness` (pemeriksaan teks sumber) | AC-07 IPS tidak mengubah DRS |

`apps/web/scripts/relay.test.ts`

| Tes | AC / butir |
| :-- | :-- |
| cakupan = gabungan: menambah BTS yang tumpang tindih (mis. MR-01 pada desa Barat) tidak mengubah `f` Barat dari 1,00 dan tidak menciptakan celah | AC-08 tumpang tindih tanpa celah palsu |
| semua BTS aktif: Utara ≈ 0,88, Barat 1,00, Timur 1,00, Selatan ≈ 0,72 (toleransi ±0,03 untuk kisi) | AC-08 baseline |
| mematikan MR-03 (outage): Timur menjadi celah (`f` ≈ 0), `blind` naik, MR-03 tetap di `ids` tetapi tidak dihitung terkirim | AC-08 area tak tercakup berubah; AC-03 outage tetap target |
| `blind` tidak pernah negatif dan `reached + blind == total` | AC-08 |
| ambang celah: desa dengan bagian tak tercakup < 0,10 bukan celah | FR-08 potensi, bukan jaminan |
| `plan` tidak kosong dan memuat lima kanal juga bila `gaps` kosong (semua BTS aktif memenuhi desa uji) | AC-08 rencana tampil walau cakupan tinggi |
| urutan saran per celah: `tercatat` mendahului `tidak diketahui`; tiap saran punya alasan; ketersediaan tak dikenal ditulis eksplisit | FR-08 |
| outage pada BTS yang beririsan desa mengubah `quality` desa menjadi `degraded`; `quality` keseluruhan `degraded`; tanpa outage `normal` | FSD FR-04, demo langkah 4 |
| `r_base` penduduk tidak berubah saat outage dan tidak ada nilai 0 palsu | AC-04 |
| hasil `analyse` tidak memuat teks "berhasil", "terkirim", "mengungsi" kecuali dalam kalimat penyangkalan tetap; tes memeriksa string penyangkalan ada | demo langkah 4 tanpa klaim evakuasi berhasil |
| tidak ada `fetch`, `XMLHttpRequest`, atau impor jaringan di `relay.ts` dan `shield.ts` (pemeriksaan teks sumber) | AC-08 tanpa panggilan radio/SMS |

Pemeriksaan manual (tidak terotomasi, dicatat di PR): cetak pratinjau menampilkan satu lembar tanpa sidebar; tampilan peta prioritas dan alternatif tabel sama; tombol outage tidak tampil pada mode publik.

## 9. Kriteria selesai

- `bun run lint`, `typecheck`, `test:cap`, `test:readiness`, `test:shield`, `test:relay` hijau di `apps/web`; CI memuat dua tes baru.
- `/prioritas/MER`: peringkat sesuai nilai harapan §4.1, bagian "Belum dinilai" dan "Di luar geometri", mode mitigasi dan inspeksi berlabel, filter dan hitungan konsisten, alasan terlihat, peta prioritas dan tabel sama.
- `/relay/MER`: menonaktifkan MR-03 atau MR-04 memunculkan celah, saran kanal beralasan, kualitas populasi `terdegradasi` di Relay dan Exposure; mengaktifkan kembali menghapusnya; rencana alternatif tetap tampil saat tanpa celah.
- Cetak: satu lembar ringkas dengan banner simulasi, sumber, waktu, masa berlaku dan penafian, tanpa sidebar.
- DRS di `/kesiapan` tidak berubah oleh IPS atau outage.
- Tidak ada teks yang menyiratkan kerusakan, keselamatan, evakuasi berhasil, atau pesan diterima; tidak ada panggilan jaringan baru.
- Tidak ada perubahan di `apps/api`.

## 10. Estimasi

| Bagian | Jam |
| :-- | :-- |
| A1-A2 mesin IPS, fixture, tes shield | 1,0 |
| A3, A5 halaman Prioritas, navigasi, CSV | 1,0 |
| A4 peta prioritas | 0,5 |
| B1-B3 mesin relay, fixture, hook, tes relay | 1,5 |
| B4-B6, B8 halaman Relay, Targets, Exposure terdegradasi | 1,25 |
| B7 lembar cetak dan CSS cetak | 0,5 |
| C, perbaikan lint, verifikasi manual | 0,5 |
| **Total** | **sekitar 6,25 jam** |

Dengan tenggat 23:59 WIB 13 Des sudah dekat, rencana ini hanya realistis bila dilanjutkan setelah tenggat (finalis) atau dipangkas ke garis potong di bawah (inti sekitar 2,5 jam: A1-A3 dan B1-B4).

## 11. Risiko

| Risiko | Mitigasi |
| :-- | :-- |
| Mengganti `coverage()` mengubah angka di Targets dan Messages (mis. total tercakup berubah dari 11.660 menjadi sekitar 11.480 pada semua BTS aktif) | `coverage` dipertahankan sebagai pembungkus; catat perubahan di PR; periksa teks `Messages.tsx:220,236,380-382` |
| Memperluas `sites` merusak DRS dan total penduduk | Fasilitas baru di `facilities.ts` terpisah; `sites` tidak disentuh |
| Pengambilan sampel kisi memberi angka sedikit berbeda dari harapan | Tes memakai toleransi ±0,03; kisi dan ambang dikunci sebagai konstanta |
| `proxyRadius = 4` terbaca sebagai prakiraan dampak | Label proksi wajib di tabel, peta, dan CSV; tes memeriksa tidak ada kata kerusakan/aman |
| Rekomendasi relay terbaca sebagai perintah operasional | Teks "saran", "ketersediaan belum diverifikasi", tanpa tombol aktivasi |
| `@media print` memengaruhi halaman lain | Aturan dibatasi pada `.print-sheet` aktif dan elemen `aside/header` hanya saat `print` |
| Bentrok berkas dengan pekerjaan lain pada `Shell.tsx`, `main.tsx`, `ZoneMap.tsx` | Kerjakan setelah 04 dan 08 digabung; satu pelaksana |
| Bobot C (100/75) dan ambang (10%, 60/40) tampak pasti | Dicantumkan sebagai "usulan" di UI dan README; tidak dinyatakan tervalidasi |
| Lembar cetak tanpa kutipan pesan CAP | Ditulis jujur di §6 B7; kutipan pesan adalah P1 |

## 12. Garis potong (potong dari bawah)

1. Kartu Beranda (A6) dan kutipan pesan CAP di lembar cetak.
2. Peta prioritas berwarna (A4); tabel tetap menjadi alternatif.
3. Mode inspeksi proksi (hanya label di tabel, tanpa radius 4 km).
4. Halaman cetak (B7) menjadi cetak dari halaman Relay tanpa CSS khusus.
5. Pemisahan kartu IPS dari Exposure (A3): biarkan di Exposure dan hanya ganti rumusnya.
6. Dukungan `three-factor` di UI (sudah tidak ada di UI; tinggal di mesin dan tes).

Tidak boleh dipotong: mesin IPS dan relay beserta tesnya, status "Belum dinilai", alasan per fasilitas, gabungan cakupan (bukan penjumlahan), rencana alternatif yang selalu tampil, kualitas terdegradasi tanpa angka nol, dan penegasan IPS bukan penilaian kerusakan serta tidak memengaruhi DRS.

## 13. Dependensi

- Setelah plan 04 (label, mode, peran operator) dan 08 (GeoReadiness: pola mesin, `gr-role`) selesai dan digabung.
- Bergantung pada fixture yang ada: `sites`, `towers`, `radius`, `center`, `ZoneMap`, `AnalysisHeader`, `Shell`, `main.tsx`.
- Tidak bergantung pada backend, snapshot, atau kredensial MAGMA. Mode `replay`/`live` tidak mengubah data relay maupun IPS karena keduanya sintetis; panel tetap berlabel "GEOREACH — data simulasi".
- Di luar cakupan: data fasilitas nyata (OSM), geometri KRB resmi, H terverifikasi, aktuasi radio/SMS/sirene, pengiriman ke operator seluler, jaminan penerimaan pesan.
