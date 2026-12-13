# 14 — Dashboard publik anonim yang ramah ponsel

Status: Peta jalan, belum dikerjakan. Induk: [01](01-mvp-final-replay-dan-kerapian.md) (dashboard publik lanjutan dipotong pada garis potong 1, dan README bagian "Peta jalan" masih mencantumkannya). Dependensi data: [08](08-geo-readiness.md) (DRS, sudah terpasang). Rencana 11 (prioritas) **tidak ada** di `plans/` saat ini (hanya 01–08), jadi ringkasan prioritas memakai IPS yang sudah ada dan dipasang lewat satu fungsi supaya mudah diganti.

Berkas ini hanya rencana. Tidak ada kode yang diubah dan tidak ada commit saat menulisnya.

## 1. Tujuan

Satu rute publik `/publik` yang bisa dibuka tanpa akun di ponsel 390 px dan menjawab, dalam satu gulir: apa laporan resmi terbaru dan dari mana, apa beda zona bahaya dan sasaran pesan, berapa kira-kira orang yang terpapar (rentang, bukan angka pasti), berapa fasilitas per kategori, mana yang diperiksa lebih dulu, bagaimana kesiapan desa, kapan data diperbarui, seperti apa pesan informasi untuk warga di luar zona, ke mana memeriksa kabar, dan apa yang perlu disiapkan. Semua label sumber, waktu, mode, dan disclaimer tampil. Tidak ada kontrol tulis.

## 2. Rujukan

| Rujukan | Isi yang dipenuhi |
| :-- | :-- |
| FSD FR-09, AC-09 | rute anonim ramah ponsel; laporan resmi, legenda target vs bahaya, rentang penduduk dan kesegaran, jumlah fasilitas per kategori, ringkasan prioritas, DRS, GeoVerify, garis waktu informatif; tanpa login; navigasi keyboard; teks selain warna; atribusi campuran jelas; panel hilang tidak merusak halaman; tanpa kontrol tulis |
| FSD FR-09 (baris 118) | pembaruan untuk warga luar zona: garis waktu dan pratinjau notifikasi **non-darurat** (P0). Notifikasi peramban (P1) tidak dikerjakan |
| FSD §1, UC-01 butir 4–5 | publik membaca tanpa registrasi; data gagal diperbarui tampil sebagai data terakhir dengan umur, bukan laporan karangan |
| FSD §5 | pola Loading/Unavailable/Stale/Demo/Suppressed; kartu sumber dengan `MAGMA Indonesia, PVMBG` dan `Aplikasi ini bukan kanal peringatan resmi PVMBG.`; data sintetis tidak boleh berlabel MAGMA |
| FSD §6 langkah 5 | demo: dashboard publik, pembaruan informatif, pratinjau notifikasi luar zona, interval paparan, prioritas, peta DRS |
| PRD PR-09, §3.4, §4 "Public overview" | pesan darurat dan informasional dipisah; paparan bukan korban, bukan pengungsi, bukan penerima pesan; prioritas bukan kesiapan; agregat dan pembulatan |
| PRD KPI-04, KPI-06 | tiap nilai simulasi, kedaluwarsa, atau tidak tersedia berlabel; keadaan stale tanpa data fiktif |
| penyesuaian-prd-fsd D4, D7, D9, D13 | zona resmi hanya layer WMS, poligon sasaran sintetis berlabel; peran hanya mode demo lokal; rentang `r_min/r_base/r_max`; hanya gunung api |
| FR-07, FR-05, FR-06 | DRS "Tidak tersedia" bukan nol; IPS bukan kerusakan; "tidak terverifikasi" bukan bukti hoaks |

## 3. Kondisi sekarang (bukti)

| Temuan | Bukti |
| :-- | :-- |
| Rute `/publik` ada tetapi hanya peta nasional yang sama dengan `/peta`, dengan filter disembunyikan dan judul "Peta Publik". Bukan dashboard. | `apps/web/src/main.tsx:32`, `apps/web/src/pages/Atlas.tsx:19`, `:82`, `:120`, `:156` |
| Item menu sudah tidak ada. Sidebar hanya Beranda, Peta, Gunung Api, Keterpaparan, Zona & BTS, Pesan CAP, Kesiapan, Cek Fakta, Edukasi, Tentang. | `apps/web/src/Shell.tsx:41-58` |
| Tidak ada rute lain yang menautkan ke `/publik`. | pencarian `publik` di `apps/web/src` hanya mengenai `main.tsx:32`, `Atlas.tsx:19` (dan `gr-role`) |
| Judul tab/breadcrumb untuk `/publik` jatuh ke "GEOREACH" karena nama dicari dari daftar menu. | `apps/web/src/Shell.tsx:116-121` |
| Beranda berorientasi operator: Hero "Mulai demo", status semua gunung, tabel level, kartu DRS, akses cepat ke Pesan CAP. Bukan ringkasan untuk warga. | `apps/web/src/pages/Dashboard.tsx:84-164`, `apps/web/src/components/Hero.tsx:117-128` |
| Sudah ada bahan yang bisa dipakai ulang: kartu sumber dan kesegaran, level berlabel teks, disclaimer, tabel, label simulasi. | `apps/web/src/components/Data.tsx:21-32` (disclaimer), `:33-54` (sumber), `:55-108` (kesegaran), `:123-157` (`DataCard`), `:167-175` (`Level`), `:235-241` (`SimulationBadge`), `Grid.tsx:1-42` |
| Laporan resmi: `reports.data[].laporan_terakhir` berisi `tanggal`, `noticenumber`, `rekomendasi`, `visual.deskripsi`; `since.date` hanya tanggal. | `apps/web/src/lib/api/types.ts:16-24`, `:11-14`; tampilan di `apps/web/src/pages/Volcanoes.tsx:41-51` |
| Hanya tanggal tanpa jam: `Date.parse('2026-12-13')` dibaca UTC lalu `wib()` menampilkan 07:00 WIB. Memakai `wib()` untuk `tanggal` akan menampilkan jam karangan. | `apps/web/src/lib/utils.ts:5-16`, `apps/web/src/lib/events.ts:15` (menambahkan `T00:00:00+07:00` secara eksplisit) |
| Rentang penduduk, fasilitas per jenis, jalan, dan IPS hanya fixture sintetis, selalu sintetis di mode `api` juga. | `apps/web/src/lib/api/mock/analysis.ts:13-70` (4 fasilitas: 2 Sekolah, 2 Kesehatan), `:71-89` (2 ruas jalan), `:92` (`range`), `:95-100` (`ips`); `apps/web/src/lib/api/client.ts:5` |
| Teks jendela waktu dan asumsi rentang ada di halaman Keterpaparan, belum di tempat publik. | `apps/web/src/pages/Exposure.tsx:112-116` |
| Zona 5 km berlabel "Skenario, bukan zona resmi"; tidak ada poligon sasaran resmi. Zona resmi hanya layer WMS `pmbgi:ga_rek` dan `pmbgi:KRB_GA_2023_KSP`, dan legenda WMS hanya muncul di tampilan non-publik. | `apps/web/src/components/ZoneMap.tsx:15-21`, `apps/web/src/components/Data.tsx:20`, `apps/web/src/pages/Atlas.tsx:16`, `:120-150` |
| Pratinjau ponsel yang ada adalah simulasi darurat CAP (TEST), hanya untuk peran Operator. Pratinjau notifikasi informasional untuk warga luar zona **belum ada**. | `apps/web/src/pages/Messages.tsx:68-72`, `:106-112`, `:349-375` |
| Peran adalah `sessionStorage.gr-role`, default **operator** bila belum diatur. Pengunjung anonim yang membuka `/kesiapan` langsung melihat editor checklist. | `apps/web/src/pages/Readiness.tsx:43`, `:150-165`; `apps/web/src/pages/Messages.tsx:76` |
| `scoreAll()` membaca suntingan `localStorage`, jadi DRS di browser yang sama mengikuti suntingan operator. | `apps/web/src/lib/api/mock/readiness.ts:64-82` |
| Rencana 11 tidak ada. | `ls plans/` (01–08, README) |
| Satu kegagalan refetch (mis. sinyal ponsel putus lalu fokus tab kembali setelah 60 dtk) membuat `error` terisi dan Shell mengganti **seluruh halaman** dengan pesan galat, walau data terakhir masih tersimpan. | `apps/web/src/Shell.tsx:115`, `:231-238`; `apps/web/src/main.tsx:46` (`staleTime: 60000`, `retry: false`) |
| Tidak ada service worker, manifest, atau cache luring. Muat ulang saat luring gagal total. | `apps/web/index.html` (tanpa `<link rel="manifest">`), `apps/web/public/` (hanya `geo.svg`, `THIRD-PARTY-NOTICES.txt`), tidak ada berkas sw |
| Tidak ada penangkap galat per blok. | pencarian `ErrorBoundary` di `apps/web/src` kosong |
| Tidak ada tautan "lewati ke konten"; 10 tautan sidebar mendahului isi. Fokus keyboard sudah punya gaya global. | `apps/web/src/Shell.tsx:41-58`, `:229`; `apps/web/src/style.css:32` |
| Tooltip `Hint` (ikon info) dipakai `Metrics` untuk definisi. Tidak bisa diandalkan di layar sentuh. | `apps/web/src/components/Data.tsx:176-192`, `apps/web/src/components/Metrics.tsx:34-42` |
| Footer disclaimer menempel ke dasar layar (sticky) di semua halaman. | `apps/web/src/components/Data.tsx:252` |
| README mencantumkan "Dashboard publik lanjutan" sebagai belum dibuat. | `README.md:159` |
| CI menjalankan `test:cap` dan `test:readiness`, belum ada tes untuk halaman publik. | `.github/workflows/deploy.yml:33-36`, `apps/web/package.json` (skrip `test:*`) |

## 4. Keputusan

**K1. `/publik` adalah halaman dashboard tersendiri, bukan lagi alias peta.** Halaman baru `Public.tsx`. Peta publik lama dipindah ke `/publik/peta` (tetap memakai `Atlas` dengan `publicView`), supaya tidak ada tautan lama yang mati dan peta tidak dimuat di halaman ringkasan.

**K2. Item menu `/publik` TIDAK dikembalikan ke sidebar.** Sidebar sengaja dipangkas ke alur demo operator (10 item) dan tidak diubah. Halaman publik adalah URL yang dibagikan ke warga, bukan fitur navigasi internal. Akses dari dalam aplikasi lewat: kartu "Untuk warga" di Beranda, tombol di halaman Tentang, dan tautan balik dari `/publik/peta`. Konsekuensi yang diterima: tidak ada sorotan menu aktif di `/publik`; ditutup dengan judul halaman dan breadcrumb yang benar (K3).

**K3. Judul halaman diperbaiki lewat satu peta judul tambahan di `Shell.tsx`** (`/publik` → "Ringkasan Publik", `/publik/peta` → "Peta Publik"), tanpa menambah item menu.

**K4. Peran Publik vs Operator tidak mengubah isi `/publik`.** Halaman tidak membaca `gr-role`, tidak menampilkan kontrol tulis, tidak menautkan ke `/pesan` (operator-only) dan tidak ke `/kesiapan` maupun `/sasaran` (di sana editor/pengatur muncul pada peran default operator). Rincian DRS ditampilkan sebaris di halaman (tabel baca-saja). Tautan ke `/analisis/MER` boleh karena baca-saja. Pesan darurat CAP tidak ditampilkan di sini; halaman hanya menyebut bahwa itu ada di simulasi operator.
Keputusan pemilik (dijawab 13 Des 2026: peran default menjadi Publik, sudah diterapkan). Catatan asli: default `gr-role` yang menjadi operator (`Readiness.tsx:43`, `Messages.tsx:76`) membuat pengunjung anonim melihat editor di halaman lain. Mengubahnya merusak rekaman alur demo Pesan CAP, jadi tidak diubah di sini; dicatat di risiko.

**K5. Satu kolom di semua lebar sampai 1440 px dengan pengecualian dua blok berdampingan di `xl`.** Tanpa pola visual baru: `stack`, `DataCard`, `Grid`, `Level`, `Go` yang sudah ada.

**K6. Tanpa peta tertanam, tanpa grafik, tanpa animasi hitung.** Alasan performa seluler (Leaflet, recharts, dan tile tidak dimuat). Peta dilayani lewat tautan ke `/publik/peta`. Tabel menjadi alternatif tekstual (FSD §5).

## 5. Susunan halaman `/publik`

Urutan dari atas ke bawah; tiap blok adalah satu `DataCard` yang dibungkus penangkap galat sendiri (blok gagal menampilkan "Panel ini tidak dapat ditampilkan", sisanya tetap).

| # | Blok | Isi | Sumber data | Label wajib |
| :-- | :-- | :-- | :-- | :-- |
| 0 | Judul dan status data | `h1` "Ringkasan Publik: Gunung Merapi". Satu baris peringatan tanpa warna saja: mode (`SimulationBadge` bila sintetis), bila `stale` atau luring: "Data terakhir diterima {umur}. Bukan data terbaru." | `useData()`, `useOrigin()`, `isStale()` (`client.ts:74`), `useStaleDemo()`, `navigator.onLine` | label mode; `role="status"` |
| 1 | Laporan resmi terbaru | `Level` Merapi, "Berlaku sejak {since.date}", "Laporan {tanggal} · No. {noticenumber}", deskripsi visual, rekomendasi apa adanya (`blockquote` seperti `Volcanoes.tsx:44-48`), tombol "Buka di MAGMA" dan "Peta publik". Tanggal laporan ditampilkan sebagai teks tanggal, **bukan** lewat `wib()`. Bila laporan hilang: `Empty` "Laporan belum tersedia." | `data.reports`, `data.active` (MER) | `Attribution` bawaan `DataCard` (sumber + kesegaran + waktu pembaruan sumber), `OfficialDisclaimer`; bila sintetis: "GEOREACH — data simulasi" |
| 2 | Legenda: sasaran pesan vs zona bahaya | Dua baris legenda dengan penanda bentuk, bukan hanya warna: (a) "Zona bahaya resmi (KRB), PVMBG: dari layer WMS di peta; tidak menentukan sasaran pesan." (b) "Sasaran pesan simulasi: lingkaran 5 km, garis putus-putus oranye. Skenario, bukan zona resmi." Baris (c): "Poligon sasaran resmi belum tersedia." Gambar legenda WMS dimuat hanya bila `wms` terisi dan hanya setelah pengguna membuka `<details>` | teks statis; `wms` (`client.ts:20`), `radius` (`analysis.ts:3`) | `synthetic`: "GEOREACH — data simulasi" untuk (b); "MAGMA Indonesia, PVMBG" untuk (a) |
| 3 | Perkiraan paparan penduduk | "Sekitar {min} sampai {max} jiwa berada di zona simulasi (nilai dasar {base})", angka dibulatkan ke ratusan. Jendela waktu dan asumsi (siang, rata-rata, malam; −20% / +10%) dalam teks biasa, bukan tooltip. Kalimat batas: "Bukan jumlah korban, pengungsi, atau penerima pesan." Kesegaran: "Skenario tetap, bukan hitungan per waktu." | `range`, `total` (`analysis.ts:90-92`) lewat `lib/public.ts` | `DataCard synthetic`; "Data contoh". Angka kecil di bawah ambang ditampilkan "Disembunyikan (privasi)", bukan nol |
| 4 | Fasilitas per kategori | Tabel: Sekolah, Kesehatan (jumlah), Jalan (km). Hanya kategori yang ada di fixture. Catatan: "Jumlah fasilitas dalam skenario. Bukan kondisi atau status layanan." | `sites`, `roads` (`analysis.ts:13`, `:71`) | `synthetic`; metode dirujuk seperti `Exposure.tsx:118-121` |
| 5 | Prioritas inspeksi (tiga teratas) | Tabel: peringkat, fasilitas, desa, skor, alasan ("jarak +x · kesehatan +y"). Urut skor turun, lalu nama. "Urutan pemeriksaan, bukan penilaian kerusakan dan bukan skor kesiapan." Tautan "Rincian" ke `/analisis/MER` | `ips()` (`analysis.ts:95`) lewat `priorityTop()` di `lib/public.ts` (satu titik untuk diganti bila plan 11 terbit) | `synthetic`; versi aturan bila 11 ada |
| 6 | Kesiapan desa (DRS) | Tabel: desa, DRS atau "Tidak tersedia", kelengkapan, komponen terlemah. Legenda kelas DRS dengan teks (`bandLabels`) dan "Tidak tersedia". Catatan: "DRS bukan penilaian keselamatan atau peringkat resmi." Tanpa editor | `scoreAll()` (`mock/readiness.ts:64`), `bandLabels` (`lib/readiness.ts`) | `synthetic`; waktu hitung dan versi `drs-1` |
| 7 | Garis waktu pembaruan | Daftar urut terbaru: data diambil (`fetchedAt`), sumber diperbarui (`updatedAt`), laporan VAR (`tanggal`, nomor), level berlaku sejak (`since.date`). Tiap entri bertanda "Resmi" atau "Simulasi". Catatan: "Riwayat sebelumnya tidak tersedia pada MVP; snapshot hanya memuat laporan terakhir." | `data.fetchedAt`, `data.updatedAt`, laporan MER, `since` lewat `buildTimeline()` | tanda per entri; tidak ada entri yang dikarang |
| 8 | Pratinjau notifikasi untuk warga di luar zona (simulasi, informasional) | Kotak notifikasi biasa (bukan bingkai ponsel darurat, tanpa warna alarm, tanpa bunyi): judul "Informasi Gunung Merapi", isi "Status {level} berlaku sejak {since}. Ini informasi, bukan peringatan. Pantau magma.esdm.go.id.", kaki "Pratinjau simulasi. Tidak dikirim ke perangkat mana pun." Satu kalimat pemisah: "Pesan darurat (CAP, Test/Private) hanya ada di simulasi operator dan tidak ditampilkan di sini." Tanpa `Notification.requestPermission`, tanpa tombol langganan | `data.active` (MER), `data.activity.latest` lewat `infoNotice()` | `SimulationBadge`; disclaimer |
| 9 | Cek kabar (GeoVerify) | Dua kalimat dan tombol `Go` ke `/cek-fakta`: "Bandingkan klaim teks dengan laporan resmi. Hasilnya bisa 'tidak terverifikasi'; ketiadaan bukti bukan bukti bahwa kabar itu hoaks." | statis | tidak ada |
| 10 | Edukasi singkat | Tiga langkah (Sebelum, Saat kejadian, Sesudah) dari `content/siaga.md`, tiap satu kalimat, dan tombol ke `/edukasi`. Kredit "American Red Cross · Ditinjau 13 Des 2026" sama seperti `Education.tsx:37-52` | `content/siaga.md` lewat `lib/guide.ts` | kredit rujukan |
| Akhir | Disclaimer | `DataFooter` sticky yang sudah ada; tidak diubah | `Data.tsx:242-263` | `Aplikasi ini bukan kanal peringatan resmi PVMBG.` |

Hal yang **sengaja tidak ada**: kontrol peran, tombol kirim/setujui, tabel jangkauan BTS per sel (nilai sel dibatasi untuk operator, FR-02), angka per desa untuk penduduk (agregat tingkat skenario saja), peta tertanam, notifikasi peramban, formulir langganan.

## 6. Pekerjaan terinci

### 6.1 Logika murni dan tes
Berkas: `apps/web/src/lib/public.ts` (baru), `apps/web/scripts/public.test.ts` (baru), `apps/web/package.json` (skrip `test:public`).
- `roundCount(n)`: bulatkan ke ratusan; `n < ambang` (usulan 50, konstanta tunggal bernomor versi) mengembalikan `null` untuk label "Disembunyikan".
- `publicRange()`: `{min,base,max}` dibulatkan dari `range`.
- `facilityCounts()`: jumlah per jenis dari `sites`, jalan dari `roads`.
- `priorityTop(n)`: urut skor turun lalu nama; fasilitas tanpa skor di luar daftar ("belum dinilai" tidak pernah dianggap rendah).
- `buildTimeline(data, origin)`: entri sesuai blok 7, `kind: 'resmi' | 'simulasi'`; tidak menghasilkan entri bila field kosong.
- `infoNotice(data)`: teks blok 8; mengembalikan `null` bila Merapi atau label level tidak ada.
- Tes (pola `cap.test.ts`): pembulatan dan penyembunyian; urutan prioritas dari `ips()` (dari skor turun: Klinik Simulasi 02, SD Simulasi 01, Puskesmas Simulasi 04, SMP Simulasi 03, nilai dihitung ulang dari `ips()` di tes, bukan ditulis tangan); jumlah fasilitas 2 Sekolah dan 2 Kesehatan sama dengan Exposure; garis waktu terurut dan tidak berisi `wib()` untuk tanggal tanpa jam; teks notifikasi tidak memuat kata perintah (`segera`, `evakuasi`, `mengungsi`, `aman`) dan memuat "bukan peringatan"; `infoNotice` null bila data hilang.
- CI: tambahkan langkah `bun run test:public` di `.github/workflows/deploy.yml` (berkas milik plan 05; koordinasikan, satu baris).

### 6.2 Halaman
Berkas: `apps/web/src/pages/Public.tsx` (baru, `export default`, harus memuat `DataCard` karena `scripts/check.sh` mewajibkannya), `apps/web/src/components/Boundary.tsx` (baru, penangkap galat kelas kecil dengan `Empty` sebagai isi cadangan).
- Blok 0–10 sesuai §5. Gunakan `Heading`, `DataCard`, `Grid`, `Level`, `Go`, `SimulationBadge`, `OfficialDisclaimer`, `Empty`. Jangan memakai `Metrics` (tooltip dan animasi hitung).
- Tabel memakai `Grid` yang sudah punya pembungkus gulir horizontal (`ui/table.tsx:8`).
- Tidak mengimpor `GeoMap`, `ZoneMap`, `PopulationChart`, `motion`, `Hero`.

### 6.3 Rute, judul, tautan masuk
Berkas: `apps/web/src/main.tsx`, `apps/web/src/Shell.tsx`, `apps/web/src/pages/Atlas.tsx`, `apps/web/src/pages/Dashboard.tsx`, `apps/web/src/pages/About.tsx`.
- `main.tsx`: `publik` → `Public` (lazy); `publik/peta` → `Atlas`.
- `Atlas.tsx:19`: deteksi tampilan publik dengan `pathname.startsWith('/publik')`; tambahkan tautan "Kembali ke ringkasan" ke `/publik` saat `publicView`.
- `Shell.tsx:116-121`: peta judul tambahan untuk dua rute di K3. Daftar `groups` (`:41-58`) tidak diubah.
- `Dashboard.tsx`: satu `DataCard` "Untuk warga" dengan satu kalimat dan `Go` ke `/publik`, di dekat kartu Kesiapan (`:137-150`). Tanpa mengubah tata letak lain.
- `About.tsx`: satu tombol "Ringkasan publik" ke `/publik`.

### 6.4 Stale, luring, aksesibilitas Shell
Berkas: `apps/web/src/Shell.tsx`.
- `:231-238`: galat layar penuh hanya bila `!data`. Bila `data` ada dan `error` terisi, tampilkan isi seperti biasa ditambah satu baris `role="status"` "Gagal memperbarui. Menampilkan data terakhir." dengan tombol "Coba lagi". Ini mengubah semua halaman, tetapi hanya pada keadaan galat; pemilik jalur 04 perlu tahu.
- Tautan "Lewati ke konten" (terlihat saat fokus) sebelum sidebar, dan `id="konten"` pada `<main>` (`:229`) dengan `tabIndex={-1}`.
- `Public.tsx`: pantau `online`/`offline` untuk baris status blok 0. Tidak ada service worker (P1, lihat garis potong).

### 6.5 Edukasi bersama
Berkas: `apps/web/src/lib/guide.ts` (baru), `apps/web/src/pages/Education.tsx`.
- Pindahkan pemecahan `siaga.md` (`Education.tsx:21-25`) dan pembentuk URL kredit ke `lib/guide.ts`; `Education` mengimpor dari sana, perilakunya tidak berubah. Tujuannya agar `Public.tsx` tidak menarik seluruh chunk halaman Edukasi.

### 6.6 Dokumen
- `README.md`: pindahkan "Dashboard publik lanjutan" dari "Peta jalan" ke "Tersedia" dan tambahkan `/publik` (README milik plan 06; ajukan perubahan satu baris, jangan ubah langsung bila 06 masih berjalan).

## 7. Perilaku UI (teks Indonesia)

- Judul halaman: "Ringkasan Publik: Gunung Merapi". Sub: "Informasi untuk warga. Bukan kanal peringatan resmi."
- Status data: sintetis "Data simulasi"; rekaman "Data rekaman, diambil {waktu}" (sudah dari `FreshnessBadge`); kedaluwarsa "Kedaluwarsa. Data terakhir diterima {umur}"; luring "Anda sedang luring. Menampilkan data terakhir yang dimuat."
- Loading: `Skeleton` seperti `Shell.tsx:235`. Galat per blok: "Panel ini tidak dapat ditampilkan." tanpa menghentikan blok lain.
- Tidak ada: toast, dialog, kontrol peran, tombol yang mengubah data.
- Nilai kosong: laporan hilang "Laporan belum tersedia."; DRS "Tidak tersedia" (bukan 0); penduduk kecil "Disembunyikan (privasi)"; prioritas tanpa skor "Belum dinilai".
- Pola komponen: hanya yang sudah ada. Tidak ada warna, ikon, atau animasi baru; penanda legenda memakai bentuk (garis putus-putus, kotak) disertai teks.
- Kata dilarang di seluruh halaman: "aman", "prediksi", "peringatan dini", "korban", "evakuasi" sebagai klaim. Disclaimer hanya dari konstanta `disclaimer` (`Data.tsx:17`).

## 8. Aksesibilitas, performa, luring

Aksesibilitas (AC-09):
- Satu `h1`, tiap blok `h2` (dari `DataCard`, `Data.tsx:143`); urutan DOM = urutan baca; fokus keyboard memakai gaya global (`style.css:32`).
- Informasi tidak bergantung pada warna: level punya teks, DRS punya kelas teks, kedaluwarsa punya kata.
- Kontras: teks kecil memakai token `--sub`/`muted-foreground`; ukur manual dengan alat kontras pada mode terang dan gelap, target 4,5:1, dan perbaiki hanya di halaman ini bila gagal (jangan mengubah token global).
- Definisi penting tampil sebagai teks, bukan tooltip (`Hint`).
- Target sentuh tautan dan tombol baru di halaman ini diperiksa di 390 px; tambahkan tinggi minimum hanya pada elemen baru bila kurang.
- Status dinamis memakai `role="status"`.

Performa:
- Halaman lazy; tidak memuat Leaflet, recharts, motion, atau tile. Data berasal dari satu `useSnapshot()` yang sudah di-cache react-query (`staleTime` 60 dtk). Hitungan lokal ringan (`scoreAll`, `ips`) dibungkus `useMemo`.
- Target usulan (belum terukur): ukuran chunk `Public` hasil `vite build` di bawah 30 kB gzip di luar chunk bersama; dicatat angka sebenarnya di PR.

Luring dan stale:
- Dalam satu sesi tab, data terakhir tetap tampil saat refetch gagal (6.4) dengan umur dan label. Memuat ulang saat luring **tidak** didukung pada MVP (tidak ada service worker).
- Data kedaluwarsa tidak disembunyikan dan tidak ditampilkan sebagai segar; laporan tetap tampil dengan waktu terbit aslinya (UC-01 butir 5, FR-10).
- Mode demo `?stale=1` (`client.ts:60`) harus memicu baris kedaluwarsa di blok 0.

## 9. Tes dan daftar cek manual

Otomatis (jalur CI): `bun run test:public`, `test:cap`, `test:readiness`, `lint` (`scripts/check.sh`, termasuk aturan `DataCard` di tiap halaman), `typecheck`, `vite build`.

Manual, lebar **390 px** dan **1440 px**, terang dan gelap, tiga mode data bila tersedia (`mock` dan `api`):
1. `/publik` terbuka tanpa login; tidak ada kontrol tulis; `gr-role` diubah di Pesan CAP tidak mengubah isi halaman.
2. Tidak ada gulir horizontal halaman pada 390 px; tabel hanya menggulir di dalam kartunya; `DataFooter` sticky tidak menutupi isi saat berhenti menggulir di setiap blok.
3. Tiap blok menampilkan sumber/label yang benar: sintetis berlabel "GEOREACH — data simulasi" dan tidak pernah "MAGMA"; rekaman/live berlabel MAGMA dengan waktu.
4. Blok 1: tanggal laporan tampil apa adanya, tidak ada "07:00 WIB" karangan; rekomendasi tidak dipotong atau diubah.
5. Blok 3: angka dibulatkan, label "Data contoh", tidak ada kata korban/pengungsi/penerima sebagai klaim.
6. Blok 5: urutan sama dengan Keterpaparan untuk jenis yang sama; label bukan kerusakan.
7. Blok 6: ubah satu butir ke "tidak diketahui" di Kesiapan (operator); `/publik` menampilkan "Tidak tersedia" untuk desa itu, bukan 0.
8. Blok 8: tidak ada permintaan izin notifikasi, tidak ada bunyi, tidak ada tombol langganan; konsol bersih.
9. `?stale=1`: baris kedaluwarsa muncul, laporan tetap tampil. Putuskan jaringan (DevTools offline) lalu pindah tab dan kembali setelah 60 dtk: halaman tidak diganti pesan galat; ada baris "menampilkan data terakhir".
10. Keyboard saja: Tab dari awal menemukan "Lewati ke konten", fokus terlihat di semua tautan dan `<details>`, tidak ada jebakan fokus, urutan sesuai tampilan. Pembaca layar membaca heading berurutan dan status.
11. Matikan satu blok (paksa galat di salah satu blok lewat data fixture rusak): blok lain tetap tampil.
12. `/publik/peta` dan `/peta` tetap bekerja; tautan lama ke peta publik tidak 404.
13. Judul tab "Ringkasan Publik • GEOREACH"; sidebar tidak berubah (10 item).
14. Kontras teks kecil dan badge kedaluwarsa pada mode terang dan gelap; ukuran sentuh tombol baru.
15. Lighthouse seluler pada `/publik` untuk skor aksesibilitas dan waktu muat (catat angka; tidak ada ambang yang dijanjikan di dokumen ini).

## 10. Kriteria selesai

- `/publik` tampil di 390 px dan 1440 px dengan semua blok §5 atau pernyataan jujur bila data tidak ada, tanpa login dan tanpa kontrol tulis (AC-09).
- Setiap nilai sintetis, kedaluwarsa, tersembunyi, atau tidak tersedia berlabel; laporan resmi memuat sumber, waktu, dan disclaimer.
- Pratinjau notifikasi luar zona berlabel simulasi dan non-darurat; pesan darurat tidak ada di halaman.
- Kegagalan refetch tidak menghapus halaman; kegagalan satu blok tidak menjatuhkan halaman.
- Daftar cek manual §9 lulus; tes otomatis hijau; sidebar tetap 10 item; judul rute benar.
- README diperbarui (lewat plan 06).

## 11. Estimasi

| Pekerjaan | Jam |
| :-- | :-- |
| 6.1 logika murni dan tes | 1,0 |
| 6.2 halaman blok 0–6 | 2,0 |
| 6.2 halaman blok 7–10 dan Boundary | 1,5 |
| 6.3 rute, judul, tautan masuk | 0,75 |
| 6.4 stale, luring, tautan lewati | 0,75 |
| 6.5 edukasi bersama | 0,25 |
| 6.6 dokumen | 0,25 |
| Cek manual dan perbaikan kontras/sentuh | 1,0 |
| **Total** | **7,5** (inti minimal sekitar 4) |

## 12. Garis potong (potong dari atas bila waktu habis)

1. Blok 7 (garis waktu) disederhanakan jadi dua entri (data diambil, laporan).
2. Blok 10 (edukasi) menjadi satu tautan ke `/edukasi` (6.5 batal).
3. Pemantau `online/offline` dan lacak kontras otomatis (tetap manual).
4. `Boundary` per blok diganti satu penangkap di tingkat halaman.
5. Pemisahan `/publik/peta` batal; tampilan peta publik cukup tautan ke `/peta`.
6. **Tidak dipotong**: label sumber/waktu/disclaimer, blok 1, 2, 3, 6, 8, halaman tanpa kontrol tulis, perbaikan refetch Shell (6.4 butir pertama), tes `public.test.ts`.

Di luar cakupan: notifikasi peramban (P1), service worker dan cache peta luring (P1), garis waktu dari riwayat pesan sandbox (butuh penyimpanan bersama yang belum ada), data penduduk per desa publik, login nyata, mengganti default `gr-role`, terjemahan bahasa daerah.

## 13. Risiko

| Risiko | Dampak | Mitigasi |
| :-- | :-- | :-- |
| Default peran operator (`gr-role` kosong) membuat halaman lain terlihat punya kontrol tulis bagi pengunjung anonim | AC-09 hanya terpenuhi di `/publik`, tidak di `/kesiapan` | `/publik` tidak menautkan ke halaman itu; keputusan pemilik soal default dicatat; jangan diubah sebelum rekaman demo selesai |
| DRS di browser yang sama mengikuti suntingan operator (`localStorage`) | warga yang berbagi peramban dengan operator demo melihat skor suntingan | diberi label sintetis; pengunjung nyata tidak memegang suntingan |
| Angka dibulatkan dan ambang privasi 50 adalah usulan, bukan hasil kajian | pembaca mengira standar resmi | ambang di satu konstanta bernomor versi, disebut "usulan" di docs |
| Rencana 11 terbit dengan model prioritas berbeda | blok 5 tidak sama dengan Keterpaparan | `priorityTop()` satu-satunya titik ganti; tes dibandingkan dengan `ips()` |
| Perubahan `Shell.tsx` (6.4) menyentuh semua halaman dan jalur plan 04 | regresi di halaman lain | diubah hanya pada cabang galat dan penambahan tautan; jalankan cek manual 9 dan 12 pada tiga halaman lain |
| Pratinjau informasional terbaca sebagai peringatan, atau terbaca "aman" | salah tafsir | teks tetap, uji kata terlarang, label simulasi, tanpa warna alarm |
| Footer sticky menutupi isi pada 390 px | teks terpotong | cek manual 2; bila perlu padding bawah pada `Public.tsx`, bukan mengubah footer |
| Tidak ada luring sungguhan (tanpa service worker) | warga dengan sinyal buruk tidak bisa memuat ulang | dinyatakan jujur di §8 dan README; dikerjakan sebagai P1 |
| Fixture analisis sintetis dalam mode `api` | pembaca mengira penduduk/fasilitas nyata | tiap blok analisis `DataCard synthetic` |
| Waktu: tenggat pengumpulan 13 Des 23:59 WIB | tidak sempat 7,5 jam | garis potong §12; inti minimal 4 jam |

## 14. Dependensi

- Plan 04 (frontend final) dan 08 (DRS) sudah terpasang di repo (`Readiness.tsx`, `lib/readiness.ts` ada); plan ini menyentuh `Shell.tsx`, `main.tsx`, `Atlas.tsx`, `Dashboard.tsx`, `Education.tsx`, jadi dikerjakan oleh satu pelaksana pada satu waktu.
- Plan 05 untuk satu baris di `.github/workflows/deploy.yml` (langkah `test:public`).
- Plan 06 untuk perubahan README dan dokumentasi.
- Plan 11: opsional dan belum ada; bila terbit sebelum 6.1, pakai sumbernya di `priorityTop()`.
- Backend (`apps/api`) tidak diubah; kontrak `types.ts` tidak diubah.

## 15. Berkas yang boleh diubah

Baru: `apps/web/src/pages/Public.tsx`, `apps/web/src/components/Boundary.tsx`, `apps/web/src/lib/public.ts`, `apps/web/src/lib/guide.ts`, `apps/web/scripts/public.test.ts`.
Ubah: `apps/web/src/main.tsx`, `apps/web/src/Shell.tsx`, `apps/web/src/pages/Atlas.tsx`, `apps/web/src/pages/Dashboard.tsx`, `apps/web/src/pages/About.tsx`, `apps/web/src/pages/Education.tsx`, `apps/web/package.json`; permintaan perubahan ke pemilik 05 (`deploy.yml`) dan 06 (`README.md`).
Tidak boleh: `apps/api/**`, `apps/web/src/lib/api/types.ts` (kecuali menambah field opsional), token gaya global di `style.css`.
