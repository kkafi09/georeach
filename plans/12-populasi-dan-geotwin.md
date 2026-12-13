# 12 — GeoPopulation penuh dan GeoTwin penuh

Status: Peta jalan, belum dikerjakan. Bukti WMS dari paket malam 13 Des belum ada: permintaan dari IP kami ditolak WAF (403), perlu dicek dari jaringan lain. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Bergantung pada [08](08-geo-readiness.md) (sudah ada di kode: `lib/readiness.ts`, `Readiness.tsx`). Rencana ini hanya dokumen. Belum ada kode yang diubah.

## 1. Tujuan

1. GeoPopulation (PR-04) menghasilkan estimasi orang yang sedang berada di suatu area dalam bentuk rentang `r_min/r_base/r_max`, dengan jendela waktu, flag kualitas, supresi nilai kecil, dan perilaku jujur saat data jaringan hilang. Seluruh data sintetis, berlabel simulasi.
2. GeoTwin (PR-02) menjadi satu peta 2D dengan toggle layer terpisah, legenda terpisah per layer, dan detail yang terbuka saat desa atau fasilitas dipilih (hitungan, bukti, waktu, rentang).
3. Layer WMS publik `pmbgi:ga_rek` dan `pmbgi:KRB_GA_2023_KSP` terbukti tampil di peta, dengan aturan tile terpenuhi dan langkah uji yang bisa diulang.

## 2. Rujukan

| Rujukan | Isi yang dipakai |
| :-- | :-- |
| FR-02, AC-02 | Toggle layer memperbarui legenda. Tanpa geometri tampil "tidak tersedia", bukan buffer buatan. Klik menampilkan asal data. Poligon tak dikenal abu-abu/arsir. Peta tetap berfungsi bila satu layer gagal. |
| FR-04, AC-04 | 6.000 perangkat dan r=0,75 menghasilkan base 8.000. Rasio nol atau tidak valid ditolak. Tumpang tindih tidak dihitung ganda. Supresi di API publik, bukan hanya UI. Gangguan jaringan tidak berarti populasi turun. Tampilkan label ketidakpastian dan waktu. |
| FSD §4 | Estimasi penduduk bukan prasyarat pengiriman. Geometri hilang berarti layer "tidak tersedia". |
| FSD §5 | Status `Loading/Unavailable/Stale/Demo/Suppressed`. Sumber sintetis: `GEOREACH — data simulasi`. Legenda dapat diakses dan ada alternatif tabel. Hindari hijau yang menyiratkan aman. |
| D4, D5, D9 | Zona resmi hanya sebagai WMS. Poligon sasaran sintetis. WMS langsung dari browser. Penduduk fixture dengan rentang, jendela, kualitas. |
| Aturan §3 | Hanya `GetMap`, `GetFeatureInfo`, `GetLegendGraphic`. Workspace `pmbgi:`. Dilarang tarik tile massal. Basemap OSM boleh. Poligon KRB dianggap tidak tersedia. |
| Aturan §4 | Data sintetis tidak boleh berlabel MAGMA. Zona resmi tidak diprediksi ulang. |
| K6, K7, K8 (plan 01) | WMS tidak diproksi. Sintetis berlabel simulasi. Label simulasi satu baris tetap. |

## 3. Kondisi sekarang (bukti)

| Temuan | Bukti |
| :-- | :-- |
| Rentang penduduk sudah ada tetapi hanya angka tetap dari total, dan menyamakan jendela waktu dengan asumsi (siang = min, malam = max). Tidak ada perangkat teramati, rasio, flag kualitas, supresi, atau stempel waktu per estimasi. | `apps/web/src/lib/api/mock/analysis.ts:90-92`; teks di `apps/web/src/pages/Exposure.tsx:335-340` |
| Penduduk per desa tersimpan di `sites[].residents` dan satu fasilitas mewakili satu desa. Desa adalah poligon 4 titik tanpa id, geometri, atau status. | `analysis.ts:4-70`; catatan di `Exposure.tsx:412-414` |
| Pewarnaan koroplet penduduk memakai `residents / 6200` tanpa legenda numerik. | `apps/web/src/components/ZoneMap.tsx:229-233`; keterangan teks di `Exposure.tsx:349-352` |
| Poligon desa, jalan, dan fasilitas hanya ada di `ZoneMap`. Tidak ada toggle, tidak ada klik yang membuka detail (hanya `Tooltip`). | `ZoneMap.tsx:227-254` |
| Lingkaran zona sasaran sintetis sudah berlabel "Skenario, bukan zona resmi" tetapi tidak punya legenda dan tidak dipisah dari kelas hazard. | `ZoneMap.tsx:190-196`; `analysis.ts:2-3` |
| Cakupan sel virtual berupa lingkaran radius, sudah ada pada mode `ids`, dan jumlah `people` per menara tertanam tanpa asal. Tumpang tindih tidak dimodelkan, `coverage()` menjumlahkan `people` per menara. | `ZoneMap.tsx:197-225`; `apps/web/src/lib/api/mock/towers.ts:3-11,36-47` |
| Tidak ada simulasi gangguan jaringan di data penduduk. Status `Operasional` tidak ada pada tipe `Tower`. | `towers.ts:3-11` |
| Koroplet kesiapan sudah ada di halaman `/kesiapan` dengan poligon `s.area` yang sama, tetapi terpisah dari peta lain. | `apps/web/src/pages/Readiness.tsx:2,82-96`; fungsi `scoreAll` di `apps/web/src/lib/api/mock/readiness.ts:72` |
| WMS: `GeoMap` memuat `WMSTileLayer` hanya bila `VITE_WMS_URL` terisi dan `navigator.onLine`, dengan `version 1.1.1`, `transparent`, `format image/png`, `tiled`. Nilai `navigator.onLine` dibaca saat render saja. Tidak ada penanganan galat tile WMS (hanya `ontileerror` pada OSM). Tidak ada `minZoom` atau batas wilayah. | `apps/web/src/components/GeoMap.tsx:132-147`, galat OSM `:130`; `apps/web/src/lib/api/client.ts:179-180` |
| Toggle WMS ada di Atlas, lengkap dengan legenda `GetLegendGraphic`, tetapi disembunyikan di `<details>` dan hanya untuk operator (`!publicView`). Daftar layer `['ga_rek','KRB_GA_2023_KSP']`. Tidak ada keterangan sumber atau waktu pada legenda. | `apps/web/src/pages/Atlas.tsx:16,120-150` |
| Peta Exposure berkata "Zona resmi ... tidak dimuat pada simulasi". Jadi GeoTwin tidak pernah menumpuk zona resmi dan sasaran sintetis di satu peta. | `Exposure.tsx:360` |
| `VITE_WMS_URL` kosong pada `.env.example` dan terisi pada Dockerfile. Dev server tanpa `.env` menampilkan "WMS nonaktif". | `apps/web/.env.example`; `apps/web/Dockerfile:12-13`; `Atlas.tsx:123` |
| CSP produksi: `img-src 'self' data: blob: https:` (cukup untuk tile `GetMap` dan gambar legenda) tetapi `connect-src 'self'` memblokir `fetch` `GetFeatureInfo` ke `vsi.esdm.go.id`. | `apps/web/deploy/security-headers.conf:5` |
| Backend tidak punya rute penduduk. Rute yang ada hanya `health`, `snapshot`, `status`. Jadi "supresi di API publik" belum ada tempatnya. | `apps/api/src/routes/` |
| Atribusi sumber peta diisi `credit ?? sourceName[kind]` di atribusi OSM, dan "Zona: MAGMA Indonesia, PVMBG" pada WMS. Belum ada teks "bukan kanal peringatan resmi" yang menempel pada peta. | `GeoMap.tsx:129,138`; `Data.tsx` (`OfficialDisclaimer`) |

Catatan: wms belum pernah diverifikasi muncul di lingkungan ini. Kode memuatnya, tetapi belum ada bukti tertulis bahwa tile `ga_rek` dan `KRB_GA_2023_KSP` benar-benar tampil di Merapi. Itu pekerjaan 4.

## 4. Model data

Semua di `apps/web/src/lib/` (fungsi murni, tanpa jaringan). Kontrak `types.ts` hanya boleh bertambah field opsional.

### 4.1 Satuan spasial dan sumber

```ts
type SpatialUnit = {
  id: string                // mis. 'MER-D01', stabil
  kind: 'desa'
  name: string              // 'Desa Simulasi Utara'
  area: Point[]             // poligon sintetis, non-overlap antar desa
  geometry: 'synthetic' | 'unavailable'
}
type Facility = {
  id: string; name: string; kind: 'Sekolah' | 'Kesehatan' | 'Balai desa' | 'Tempat ibadah'
  unitId: string; pos: Point; ips: number | null   // dari ips() yang ada
}
```

### 4.2 Estimasi penduduk

```ts
type Quality = 'baik' | 'menurun' | 'tidak_tersedia'
type Window = { from: string; to: string; label: string }  // ISO, jam WIB
type Observation = {
  unitId: string; window: Window
  devices: number | null            // perangkat unik terdeduplikasi; null = tidak ada data
  coverage: number                  // 0..1, bagian unit yang tercakup sel aktif
  networkUp: boolean                // bendera ketersediaan jaringan
  dedup: 'unik' | 'tumpang_tindih_terselesaikan' | 'tidak_diketahui'
}
type Assumptions = { rMin: number; rBase: number; rMax: number; version: string }
type PopulationEstimate = {
  unitId: string; window: Window
  min: number | null; base: number | null; max: number | null   // jiwa mentah (internal)
  shown: { min: number | null; base: number | null; max: number | null } // setelah pembulatan
  quality: Quality
  status: 'ok' | 'suppressed' | 'degraded' | 'unavailable'
  reasons: string[]                 // teks Indonesia pendek, satu per alasan
  coverage: number; devices: number | null
  assumptions: Assumptions
  source: 'GEOREACH — data simulasi'
  computedAt: string
}
```

### 4.3 Aturan perhitungan (fungsi `estimatePopulation(obs, assumptions, now)`)

Arti `r`: bagian penduduk yang terdeteksi sebagai perangkat unik, sehingga `orang = perangkat / r`. Dengan `rMin < rBase < rMax`:

- `base = perangkat / rBase`
- `min = perangkat / rMax` (rasio terbesar menghasilkan estimasi terkecil)
- `max = perangkat / rMin`

Aturan keras:

1. Validasi asumsi: `0 < rMin <= rBase <= rMax <= 1`, semuanya terhingga. Pelanggaran melempar galat bertipe (`rasio_tidak_valid`). Tidak ada fallback diam-diam.
2. Uji penerimaan: 6.000 perangkat, `rBase` 0,75 menghasilkan `base = 8000`. Ini nilai uji wajib.
3. `dedup === 'tidak_diketahui'` atau tidak ada `devices` berarti `status 'unavailable'`, semua angka `null`. Bukan 0.
4. `networkUp === false` atau `coverage < 0,5` berarti `quality 'menurun'` (atau `tidak_tersedia` bila `devices` null). Angka lama boleh dipertahankan hanya bila punya `window` sebelumnya yang sah dan berlabel "terakhir diketahui". Tidak ada penurunan angka otomatis. Alasan wajib: "Jaringan terganggu; ini bukan berarti penduduk berkurang."
5. `coverage` dalam [0,5; 0,8) berarti `menurun`. `>= 0,8` berarti `baik`. Ambang `0,5`/`0,8` konstanta bernomor versi `pop-1`, ditandai sebagai usulan.
6. Tumpang tindih: satuan estimasi adalah unit alokasi yang tidak saling tumpang tindih (desa). Fungsi `allocate()` menerima hitungan per sel dan bobot alokasi per desa, menjumlah bobot per sel harus 1 (toleransi 1e-6), bila tidak galat. Sel yang tumpang tindih tidak dijumlah dua kali karena alokasi per sel dibagi ke desa.
7. Supresi (konstanta `pop-1`, usulan): perangkat teramati `< 50` berarti `status 'suppressed'`, `shown` seluruhnya `null`, label "Disembunyikan (nilai kecil)". Bukan nol.
8. Pembulatan tampilan: ke 50 terdekat untuk `< 5.000`, ke 100 terdekat untuk sisanya. Jumlah di tingkat total dihitung dari nilai mentah lalu dibulatkan sekali, tidak menjumlah nilai terbulat.
9. Tren hanya antarjendela yang sebanding (lama dan jam sama). Celah diberi label "tidak ada data". Tidak ada kesimpulan evakuasi.
10. Label: kata "estimasi", "rentang asumsi", dan "bukan hasil penghitungan jiwa". Tidak menyebut "korban" atau "yang harus dievakuasi".

Jendela waktu: tiga jendela per desa untuk skenario, `siang_kerja 06.00–18.00`, `rata_harian`, `malam 18.00–06.00`. Jendela adalah dimensi data (hitungan perangkat berbeda), bukan asumsi. Asumsi `r` adalah dimensi lain. Jadi teks lama di `Exposure.tsx:337-339` yang menyamakan keduanya harus diganti.

### 4.4 Gangguan jaringan

Fixture memuat satu skenario "BTS MR-02 mati" (sudah ada konsepnya di demo FSD langkah 4): `networkUp:false` untuk desa Barat. Hasil wajib: `quality menurun`, angka terakhir diketahui berlabel, tidak ada nol, dan peta mengarsir desa itu (bukan warna kelas terendah).

### 4.5 Fitur GeoTwin

```ts
type LayerId = 'hazard_resmi' | 'sasaran' | 'desa' | 'fasilitas' | 'populasi' | 'kesiapan' | 'sel'
type LayerState = { on: boolean; status: 'ok' | 'loading' | 'unavailable' | 'error'; note?: string }
```

Legenda per layer didefinisikan oleh data, bukan teks tetap. Setiap definisi memuat `title`, `entries[{swatch, label}]`, `source`, `asOf`, `synthetic`.

### 4.6 Geometri tambahan

Poligon desa sintetis sekarang 4 titik dan hanya mewakili empat desa. Dibutuhkan:

- 6 sampai 8 desa sintetis non-overlap (tambah Tenggara, Barat Daya, dan satu desa di luar radius lima km, supaya terlihat "di luar zona" untuk pelabelan). Setiap poligon 6 sampai 8 titik agar tidak berbentuk kotak.
- Dibangun dari sketsa manual di sekitar `center = [-7.54, 110.446]` dengan satu berkas `apps/web/src/lib/api/mock/geometry.ts`. Disimpan sebagai `Point[]` literal, tanpa pustaka geometri baru.
- Uji murni "tidak saling tumpang tindih" (pemeriksaan segitiga atau uji pemisah sumbu di skrip tes) dan "tertutup" (titik awal tidak perlu sama dengan akhir).
- Garis jalan yang ada boleh dipertahankan. Tanpa jalur ke titik aman baru.
- Semua poligon bertanda `geometry:'synthetic'` dan tooltip "Batas desa simulasi, bukan batas administrasi".

## 5. Pekerjaan terinci

### A. Mesin GeoPopulation (murni, uji)

1. `apps/web/src/lib/population.ts` (baru): `estimatePopulation`, `allocate`, `roundDisplay`, `suppress`, `windowsComparable`, konstanta `popVersion = 'pop-1'`, dan tipe pada 4.2.
2. `apps/web/src/lib/api/mock/population.ts` (baru): fixture observasi per desa per jendela, termasuk satu desa bernilai kecil (di bawah ambang), satu desa `networkUp:false`, satu `dedup:'tidak_diketahui'`. Mengganti `range` dan `total` di `analysis.ts:90-92` dengan hasil `estimatePopulation`. Pertahankan ekspor lama sebagai turunan supaya `Exposure.tsx`, `towers.ts`, dan `Targets.tsx` tidak patah.
3. `apps/web/scripts/population.test.ts` (baru) dan skrip `test:population` di `apps/web/package.json`, dijalankan bersama `test:cap` dan `test:readiness` di CI (`.github/workflows` hanya ditambah satu langkah bila perlu, koordinasi dengan pemilik plan 05).
4. Kontrak publik: bila ada backend, rute `GET /api/population?unit=...&window=...` di `apps/api/src/routes/population.ts` yang memakai fungsi yang sama dan **mengembalikan hanya `shown`** (tidak pernah angka mentah) dengan `status` dan `reasons`. Agar fungsi tidak ganda, letakkan logika di `apps/api/src/population.ts` dan impor salinan sama di frontend lewat berkas bersama, atau buat salinan kecil dengan tes kontrak yang sama persis di kedua sisi (pilih salinan bila pakai workspace terpisah). Ini yang memenuhi "supresi di API publik". Bila waktu habis, lihat garis potong: mode `mock` tetap memanggil `shown` dari satu fungsi `publicView()` sehingga UI tidak pernah membaca angka mentah.
5. Tampilan: `Exposure.tsx` memakai `PopulationEstimate`. Ganti paragraf lama (`:335-340`) dengan teks pada bagian 6.1. Tabel "Estimasi penduduk per desa" memuat kolom rentang, jendela, kualitas, dan waktu.

### B. Mesin GeoTwin (murni, uji)

6. `apps/web/src/lib/twin.ts` (baru): daftar `LayerId`, status layer awal, `legendFor(layerId, data)`, `detailFor(selection, data)` yang menyusun hitungan, bukti, waktu, rentang. Fungsi murni, tanpa Leaflet.
7. `apps/web/src/lib/api/mock/geometry.ts` (baru) sesuai 4.6, dengan uji tidak-tumpang-tindih di `apps/web/scripts/twin.test.ts`.

### C. Komponen peta

8. `apps/web/src/components/WmsLayers.tsx` (baru): memindahkan blok WMS dari `GeoMap.tsx:132-147` agar dipakai Atlas dan GeoTwin. Isi:
   - Props: `names`, `onState(name, 'loading'|'ok'|'error')`.
   - Menangkap `tileload` dan `tileerror` per layer dan melaporkan status. Satu layer galat tidak mematikan layer lain.
   - `minZoom={8}` (tile dilihat saat sudah mendekati wilayah) dan `maxNativeZoom={14}`. Ini menahan jumlah tile. Sesuaikan setelah uji 7.2.
   - Tidak memanggil `GetCapabilities`. Hanya `GetMap` lewat tile Leaflet.
   - Atribusi tetap "Zona: MAGMA Indonesia, PVMBG" dan tampil di legenda dengan waktu muat (stempel waktu client-side saat tile pertama sukses; tidak berlabel "terkini" bila `navigator.onLine` salah).
   - Hapus kebergantungan `navigator.onLine` saat render. Pakai status tile.
9. `apps/web/src/components/TwinMap.tsx` (baru), memakai `GeoMap` sebagai dasar atau menyalin pola `ZoneMap`:
   - Layer sintetis sebagai `Polygon`/`Circle`/`Marker` yang dihidupkan per `LayerId`.
   - Koroplet populasi memakai kelas tetap (bukan `residents/6200`): empat kelas jumlah jiwa dengan pola arsir untuk "tidak tersedia/disembunyikan". Warna tidak sama dengan palet level gunung api dan tidak hijau.
   - Koroplet kesiapan memakai `band()` dari `lib/readiness.ts` dan `scoreAll` dari plan 08. Palet kesiapan berbeda dari palet populasi.
   - Cakupan sel: lingkaran `Circle` per menara dengan status mati diberi garis putus. Kandidat yang memotong zona sintetis tetap sama dengan `Targets.tsx`.
   - Klik poligon desa atau penanda fasilitas memanggil `onSelect`. Tooltip tidak lagi satu-satunya jalur (perangkat sentuh tidak punya hover).
10. `apps/web/src/components/Legend.tsx` (baru): memakai `legendFor`. Satu blok per layer aktif, masing-masing dengan judul, kunci warna, sumber, dan waktu. Blok WMS memakai gambar `GetLegendGraphic` dengan `alt` bermakna dan penanda "galat muat legenda" bila `onError`. Setiap legenda punya bagian tabel alternatif (`<details>` "Lihat sebagai tabel", memakai `Grid`).
11. `apps/web/src/pages/GeoTwin.tsx` (baru): rute `twin/:kode` di `main.tsx`, satu item navigasi di `Shell.tsx`. Hanya `MER`. Susunan sama dengan `Exposure`: `AnalysisHeader`, `DataCard analysis`, `Grid`.
12. Rapikan Atlas: `Atlas.tsx:120-150` memakai `WmsLayers` dan `Legend` yang sama. Toggle WMS tidak lagi bersembunyi di `<details>` bila `publicView`, karena zona resmi relevan bagi publik (hanya tampil, tanpa angka internal).

### D. Verifikasi WMS (lihat bagian 7)

13. Menjalankan langkah uji pada 7.1 sampai 7.4 lalu mencatat hasil singkat (tanggal, zoom, jumlah tile, status) di bagian kecil "Catatan verifikasi" pada berkas ini atau di `docs/` yang sudah ada (jangan membuat berkas baru).

### E. Pola mobile

14. Lihat bagian 6.4. Perubahan di `GeoTwin.tsx` dan `Legend.tsx` saja.

## 6. Perilaku UI (teks Indonesia, tanpa polesan visual baru)

Komponen yang dipakai ulang: `Heading`, `DataCard`, `Grid`, `Metrics`, `Choice`, `Checkbox`, `Label`, `Sheet`, `Button`, `Empty`, `Go`. Tanpa warna, ikon, atau animasi baru selain kelas koroplet dan arsir di bagian 4.

### 6.1 GeoPopulation

- Ringkasan: "Estimasi orang berada di zona: **base 8.000** (rentang 6.700–10.000), jendela rata-rata harian, kualitas **baik**, dihitung 13 Des 2026 21.00 WIB. Data simulasi, bukan hasil penghitungan jiwa."
- Setiap angka disertai: rentang, jendela, kualitas, waktu hitung, versi asumsi, "GEOREACH — data simulasi".
- Desa bernilai kecil: "Disembunyikan (nilai kecil)". Bukan nol, bukan kosong.
- Desa dengan jaringan terganggu: "Kualitas menurun. Jaringan terganggu; ini bukan berarti penduduk berkurang. Menampilkan angka terakhir diketahui (jendela …)" atau "Tidak tersedia".
- Dedup tidak diketahui: "Tidak tersedia: deduplikasi belum diketahui."
- Rasio tidak valid pada pengaturan operator demo: pesan galat yang menolak, nilai tetap sebelumnya.
- Tren: "Tidak ada data" untuk jendela yang tidak sebanding. Tidak ada panah naik/turun tanpa kedua jendela sebanding.
- Tidak ada teks yang menyiratkan keputusan evakuasi atau "aman".
- Pengaturan operator demo (opsional, hanya bila ada waktu): isian `r_min`, `r_base`, `r_max` dengan validasi. Disimpan di `sessionStorage`, tombol "Atur ulang skenario".

### 6.2 GeoTwin

- Judul: "GeoTwin Merapi (simulasi)". Satu baris di bawah judul: "Peta dua dimensi. Zona resmi MAGMA dan zona sasaran simulasi ditampilkan terpisah dan tidak saling menggantikan."
- Panel "Layer": kotak centang berteks untuk `Zona resmi (ga_rek)`, `KRB gunung api (KRB_GA_2023_KSP)`, `Zona sasaran simulasi`, `Batas desa simulasi`, `Fasilitas`, `Populasi (koroplet)`, `Kesiapan (koroplet)`, `Cakupan sel virtual`. Dua layer WMS dipisah dari yang sintetis oleh judul grup "Resmi, MAGMA Indonesia, PVMBG" dan "Simulasi GEOREACH".
- Layer dengan `status:'unavailable'` tidak bisa diaktifkan dan menampilkan alasannya ("Poligon KRB tidak tersedia. Hanya raster WMS yang tampil."). Tidak ada buffer pengganti.
- Layer galat: lencana teks "Galat muat" di barisnya. Peta dan layer lain tetap berfungsi (AC-02).
- Poligon tanpa nilai: abu-abu dengan arsir, label "Tidak tersedia".
- Legenda: satu blok per layer aktif, tidak digabung. Kelas populasi, kelas kesiapan, dan WMS punya blok sendiri. Tidak ada warna yang dipakai ganda antar layer. Judul blok menyebut sumber dan waktu.
- Klik desa membuka panel detail (di bawah peta pada ponsel, di samping pada layar lebar):
  - Nama, status geometri ("sintetis").
  - Hitungan: estimasi base dengan rentang, perangkat teramati (bila tidak disembunyikan), cakupan sel, jendela.
  - Bukti: sumber `GEOREACH — data simulasi`, versi asumsi `pop-1`, daftar alasan kualitas.
  - Waktu: waktu hitung dan label jendela.
  - Kesiapan: skor DRS dari plan 08 atau "Tidak tersedia", beserta kelengkapan.
  - Daftar fasilitas di desa itu dengan IPS (bila ada).
- Klik fasilitas: nama, jenis, desa, jarak ke kawah, IPS dan rinciannya (`ips()` yang ada), serta catatan "bukan penilaian kerusakan".
- Klik pada area WMS (opsional, lihat 7.5): jendela kecil "Info zona (resmi)" berisi respons `GetFeatureInfo` apa adanya, atribusi MAGMA. Bila terblokir CORS atau CSP: "Info zona tidak tersedia dari peta ini."
- Teks di dasar peta: "Zona resmi: MAGMA Indonesia, PVMBG, dimuat langsung dari layanan publik. Zona sasaran, desa, penduduk, fasilitas, dan sel adalah data simulasi GEOREACH. Aplikasi ini bukan kanal peringatan resmi PVMBG."
- Alternatif tabel: tombol "Lihat sebagai tabel" memuat `Grid` desa (nama, estimasi, rentang, kualitas, DRS) dan fasilitas.

### 6.3 Satu layer gagal

Layar tetap tampil. Lencana "Galat muat" pada layer yang gagal. Kegagalan OSM tetap memakai banner "Sebagian tile tidak tersedia" yang sudah ada (`GeoMap.tsx:170-174`).

### 6.4 Mobile

- Peta penuh lebar dengan tinggi `h-[60vh]` dan batas minimum 320 px. Panel layer, legenda, dan detail tidak berada di samping.
- Tombol "Layer & legenda" membuka `Sheet` dari bawah (komponen yang sudah dipakai di `Atlas.tsx:214-220`), berisi kotak centang dan legenda. Satu layer WMS aktif per sekali bila lebar ≤ 640 px untuk menekan jumlah tile (usulan; pilihan dicatat di plan, bukan aturan panitia).
- Detail terbuka sebagai `Sheet` bawah saat desa atau fasilitas diketuk, bukan `Popup` Leaflet kecil. Tombol tutup dengan teks.
- Target sentuh minimal 44 px untuk kotak centang dan tombol. Fokus keyboard terlihat.
- Tooltip bukan jalur utama informasi. Semua info ada di detail.
- Uji di lebar 360, 390, dan 768 px.
- `scrollWheelZoom` tetap `false` (sudah, `GeoMap.tsx:121`). Peta tidak menjebak gulir halaman di ponsel.

## 7. Verifikasi WMS publik (wajib sebelum selesai)

Endpoint: `https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms`. Layer: `pmbgi:ga_rek` dan `pmbgi:KRB_GA_2023_KSP`. Tanpa token. Operasi yang dipakai hanya `GetMap`, `GetFeatureInfo`, `GetLegendGraphic`. Tidak pernah `GetCapabilities`.

### 7.1 Persiapan
- Dev: salin `.env.example` ke `.env`, isi `VITE_WMS_URL` dengan endpoint di atas, jalankan `bun run dev`. Produksi: image sudah berisi nilai itu (`apps/web/Dockerfile:12`).
- Peramban dengan DevTools, tab Network difilter `wms`. Centang "Disable cache" hanya untuk uji pertama, lalu matikan agar perilaku cache normal teruji.

### 7.2 Layer benar-benar muncul
1. Buka `/twin/MER` (atau `/peta`), zoom ke Merapi (sekitar `[-7.54, 110.446]`, zoom 11–12).
2. Aktifkan `ga_rek`. Pada tab Network harus muncul permintaan `.../wms?...request=GetMap&layers=pmbgi:ga_rek&srs=EPSG:3857&width=256&height=256&bbox=...` dengan status 200 dan `Content-Type: image/png`.
3. Buka salah satu URL tile langsung di tab baru. Gambar harus bukan teks galat/HTML dan bukan 403.
4. Secara visual: ada pewarnaan transparan di atas OSM di sekitar gunung (zona rekomendasi). Matikan layer lalu aktifkan lagi dan bandingkan. Catat bila area Merapi tidak berwarna (layer bisa saja kosong di bbox tertentu).
5. Ulangi untuk `KRB_GA_2023_KSP`.
6. Legenda: buka URL `GetLegendGraphic` pada `Legend` dan pastikan gambar muncul dan punya teks `alt`.
7. Bila tile 403 atau HTML "Request Rejected", baca catatan Aturan §2: kemungkinan IP diblokir atau salah workspace. Jangan mengulang tanpa jeda. Beralih jaringan, jangan loop.

### 7.3 Aturan tile terpenuhi
1. Hitung permintaan `GetMap` pada satu tampilan Merapi (zoom 12, layar desktop): harus sekitar 20 per layer (acuan panitia) dan tidak ada permintaan di luar bbox viewport.
2. Pan atau zoom sedikit: hanya tile baru yang diminta, tile lama dari cache peramban (status `200 (from disk cache)` atau 304).
3. Tidak ada loop pemuatan otomatis, tidak ada `setInterval` yang membuat tile baru, tidak ada pra-ambil (tidak ada kode yang mengisi cache tile).
4. Tidak ada permintaan ke `GetCapabilities` (filter `request=GetCapabilities` kosong).
5. Hanya workspace `pmbgi:`. Cari `layers=` pada Network: seluruhnya diawali `pmbgi:`.
6. Pada zoom nasional (4) dengan layer aktif, `minZoom` WMS mencegah tile dimuat (nol permintaan `wms`). Verifikasi di Network.
7. Atribusi "MAGMA Indonesia, PVMBG" tampil di kanan bawah peta dan di legenda. Teks "Aplikasi ini bukan kanal peringatan resmi PVMBG." tampil di dasar halaman.
8. Tidak ada tile WMS yang disimpan di repo atau di server GEOREACH. Pola panitia (25 tile/layer, zoom 12, sekali sehari, cache server) tidak dipakai di MVP karena browser langsung. Catat di README bahwa ini keputusan D5.

### 7.4 Kegagalan layer
1. Putuskan jaringan atau blokir `vsi.esdm.go.id` di DevTools. Layer WMS menampilkan lencana "Galat muat", legenda tidak rusak, OSM, desa, dan layer sintetis tetap berfungsi (AC-02).
2. Nyalakan kembali jaringan: layer dapat dicoba ulang lewat tombol "Coba lagi" (mengganti `key` layer agar Leaflet memuat ulang, bukan polling).

### 7.5 GetFeatureInfo
Dipakai hanya bila CORS mengizinkan. Uji dulu `fetch` dari konsol halaman. Bila diblokir CORS atau CSP, **potong fitur ini**. Jangan menambah proksi backend (D5 menetapkan langsung dari browser). Bila CORS lolos, tambahkan `https://vsi.esdm.go.id` pada `connect-src` CSP di `apps/web/deploy/security-headers.conf` (hanya host itu) dan unggah hasilnya apa adanya dengan atribusi. Satu permintaan per klik, tanpa polling.

## 8. Tes

### 8.1 `bun test` (fungsi murni)

`apps/web/scripts/population.test.ts`:
- 6.000 perangkat, `rBase 0,75` berarti `base 8000`.
- `min`/`max` memakai pembalikan rasio yang benar (`rMax` besar menghasilkan `min` kecil).
- `rBase = 0`, negatif, `NaN`, `> 1`, atau `rMin > rBase` ditolak.
- `devices = null` berarti `unavailable`, semua angka `null`, bukan 0.
- `dedup:'tidak_diketahui'` berarti `unavailable`.
- `networkUp:false` berarti `quality menurun`, alasan memuat "bukan berarti penduduk berkurang", dan `base` tidak turun otomatis.
- Perangkat di bawah ambang berarti `suppressed`, `shown` seluruhnya `null`.
- Pembulatan 50 dan 100, serta total dihitung dari mentah lalu dibulatkan sekali.
- `allocate`: bobot per sel tidak berjumlah 1 menghasilkan galat. Sel tumpang tindih tidak dihitung dua kali (jumlah alokasi sama dengan jumlah perangkat).
- `windowsComparable` benar hanya untuk jendela sama panjang dan jam.
- Keluaran publik `publicView()` tidak memuat properti `min`/`base`/`max` mentah dan tidak memuat id perangkat.

`apps/web/scripts/twin.test.ts`:
- Poligon desa sintetis tidak saling tumpang tindih dan semuanya punya `geometry:'synthetic'`.
- `legendFor` per layer menghasilkan blok sendiri. Tidak ada swatch yang sama antara populasi, kesiapan, dan level gunung api.
- `detailFor(desa)` memuat estimasi, rentang, sumber, waktu, kualitas. `detailFor` untuk desa tanpa data kesiapan memuat "Tidak tersedia", bukan 0.
- Layer dengan geometri `unavailable` tidak menghasilkan poligon pengganti.
- Status layer galat tidak mengubah status layer lain.

Semua dijalankan lewat `bun test`, ditambah `bun run typecheck` dan `bun run lint` hijau.

### 8.2 Cek manual peta

- [ ] Semua langkah 7.2, 7.3, 7.4 lulus untuk dua layer WMS, dengan hasil dicatat (tanggal, zoom, jumlah tile).
- [ ] Toggle tiap layer menambah/menghapus legenda yang sesuai, dan legenda layer lain tidak berubah.
- [ ] Zona sasaran sintetis dan zona resmi WMS dapat diaktifkan bersamaan tanpa tertukar. Zona sasaran selalu berlabel "Simulasi".
- [ ] Klik desa menampilkan angka yang sama dengan tabel (konsistensi AC-02).
- [ ] Desa nilai kecil menampilkan "Disembunyikan", bukan nol.
- [ ] Desa jaringan terganggu menampilkan arsir dan alasan, bukan warna kelas terendah.
- [ ] Peta tanpa layer WMS (variabel kosong) tetap berfungsi dan menampilkan "WMS nonaktif".
- [ ] Satu layer dibuat gagal (blokir URL WMS): sisa peta utuh.
- [ ] Ponsel 360 px: peta, tombol layer, dan detail dapat dipakai satu tangan. Tidak ada teks terpotong.
- [ ] Keyboard dan pembaca layar: kotak centang bernama, legenda memiliki alternatif tabel.
- [ ] Tidak ada warna hijau untuk kelas yang bermakna aman.
- [ ] Tidak ada teks "MAGMA" pada elemen sintetis. Tidak ada label simulasi pada elemen WMS.
- [ ] Footer simulasi satu baris tetap ada, tidak ada banner besar baru (K8).
- [ ] Mode `replay`/`api`: peta tetap sama, hanya sumber snapshot yang berbeda, dan zona sintetis tidak berubah label.

## 9. Kriteria selesai

1. `estimatePopulation` lulus uji AC-04 (6.000 → 8.000, rasio tidak valid ditolak, tidak ada hitung ganda, supresi bekerja, jaringan mati tidak menghasilkan nol).
2. Angka penduduk di UI selalu berupa rentang dengan jendela, kualitas, dan waktu. Teks lama pada `Exposure.tsx:335-340` digantikan.
3. Tampilan publik tidak pernah menerima angka di bawah ambang atau angka mentah (via `publicView()` atau rute API).
4. `/twin/MER` memiliki tujuh toggle layer, legenda terpisah per layer, dan detail desa/fasilitas yang memuat hitungan, bukti, waktu, rentang.
5. Dua layer WMS terbukti tampil dengan langkah 7.2, aturan tile 7.3 terpenuhi, dan hasil tercatat. Bila `GetFeatureInfo` diputus, tertulis jelas alasannya.
6. Satu layer gagal tidak merusak peta (7.4).
7. Cek mobile lulus pada 360 px.
8. `bun test` seluruh paket, `typecheck`, dan `lint` hijau. Tidak ada rahasia baru, tidak ada token di klien.
9. Tidak ada label MAGMA pada data sintetis. Tidak ada perubahan interpretasi zona resmi.

## 10. Estimasi jam

| Pekerjaan | Jam |
| :-- | --: |
| A. Mesin populasi + fixture + tes | 2,0 |
| B. Mesin twin + geometri desa + tes | 1,5 |
| C. `WmsLayers`, `TwinMap`, `Legend`, halaman, refactor Atlas | 3,5 |
| D. Verifikasi WMS dan catatan | 0,75 |
| E. Mobile dan cek manual | 1,0 |
| Rute API publik (opsional) | 1,0 |
| Cadangan 15% | 1,5 |
| **Total** | **sekitar 10,25 (tanpa API: sekitar 9,25)** |

Dengan batas kumpul 13 Des 23.59 WIB, jumlah ini tidak muat. Rencana ini adalah target penuh untuk pengembangan lanjutan (pasca-pengumpulan atau finalis). Untuk malam ini, kerjakan garis potong di bawah.

## 11. Risiko

| Risiko | Dampak | Penanganan |
| :-- | :-- | :-- |
| WMS tidak bisa dijangkau dari jaringan tertentu (blacklist IP, timeout) | Layer tidak tampil saat demo | Rekam bukti tile saat jaringan bagus. Layer gagal menampilkan "Galat muat", bukan kosong diam. Rekaman layar sebagai cadangan. |
| `GetFeatureInfo` diblokir CORS/CSP | Fitur info zona tidak jalan | Potong fitur. Jangan proksi. |
| Terlalu banyak tile (zoom luas) | Memicu pemblokiran IP | `minZoom 8`, tanpa pra-ambil, uji hitung tile 7.3. |
| `ga_rek` kosong di bbox Merapi | Tampak seperti layer rusak | Catat di verifikasi, jelaskan di legenda ("tidak ada zona di tampilan ini"). |
| Bobot atau ambang supresi dikira kebijakan resmi | Salah baca | Beri label "usulan, bukan kebijakan" dan versi `pop-1`. |
| Pembalikan `r` dikira keliru oleh juri | Kebingungan | Tulis rumus `orang = perangkat / r` dan contoh 6.000 → 8.000 di dokumentasi dan di UI. |
| Jendela dan asumsi tercampur lagi | Teks lama berulang | Uji teks (cari "siang" terkait asumsi) dan tinjauan. |
| Geometri sintetis tampak seperti batas administratif | Salah klaim | Tooltip dan legenda "Batas desa simulasi". Tidak memakai nama desa nyata. |
| Konflik berkas dengan plan 04/08 (`Shell.tsx`, `main.tsx`, `Exposure.tsx`) | Merge sulit | Kerjakan setelah keduanya selesai, atau batasi sentuhan ke satu baris per berkas bersama. |
| Pemisahan logika backend dan frontend menggandakan kode | Drift | Tes kontrak sama di kedua sisi, atau jangan buat rute API bila tidak sempat. |
| Rasa aman dari warna koroplet | Salah baca keselamatan | Palet bukan hijau, legenda menyebut "bukan penilaian keselamatan". |

## 12. Garis potong (potong dari bawah)

1. Rute API publik `apps/api` dan pengaturan operator `r_*`.
2. `GetFeatureInfo` dan pengaturan satu layer di ponsel.
3. Layer cakupan sel di GeoTwin (tetap tampil di `/sasaran`).
4. Penambahan poligon desa menjadi 6 sampai 8 (pakai empat desa yang ada, pertahankan tes tumpang tindih).
5. Alternatif tabel per legenda (pertahankan satu tabel desa).

Yang tidak boleh dipotong: `estimatePopulation` dan tesnya (termasuk 6.000 → 8.000, supresi, jaringan mati bukan nol), `publicView()` yang menyembunyikan angka mentah, perbaikan teks jendela vs asumsi, verifikasi WMS 7.2 dan 7.3 untuk dua layer, label sumber dan disclaimer, serta perilaku "satu layer gagal tidak merusak peta".

Bila hanya tersisa sekitar 2 jam malam ini: kerjakan A1–A3 dan A5, refactor `WmsLayers` (C8) dan verifikasi 7.2–7.4, lalu legenda terpisah di Atlas dan Exposure. Halaman `/twin` penuh menjadi peta jalan yang dinyatakan jujur di README.

## 13. Dependensi

- Plan 04 (label, mode, pembersihan) dan 08 (skor DRS, `scoreAll`, `band`): koroplet kesiapan memakai keluaran 08. Bila 08 belum rampung di cabang kerja, layer kesiapan ditandai "tidak tersedia".
- Plan 03 (backend) hanya untuk rute populasi opsional. Kontrak `types.ts` hanya bertambah field opsional.
- Plan 05 (CI) bila tes baru dimasukkan ke alur.
- Plan 06 (dokumen): catatan WMS dan teks metode `orang = perangkat / r`.
- Tidak ada pustaka baru. Leaflet 1.9.4 dan react-leaflet 2.8.0 yang ada dipakai (`apps/web/package.json`).
- Kepemilikan berkas: `apps/web/src/**` dan `apps/web/scripts/**`, `apps/web/package.json` (skrip tes), `apps/web/deploy/security-headers.conf` (hanya bila `GetFeatureInfo` lolos CORS), `apps/api/**` (hanya opsi rute populasi). Tidak ada commit atau push oleh rencana ini.
