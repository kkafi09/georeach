# 13 — GeoSense dan GeoVerify penuh: riwayat laporan, deteksi revisi, dan hasil "usang"

Status: Paket A0 selesai sebagian 13 Des 2026 malam: label "Laporan terakhir", `compare.ts` konservatif, `facts.test.ts` 5 tes lulus. Riwayat laporan Merapi dan umur laporan belum. Paket berikutnya peta jalan. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Rujukan: PRD PR-01 dan PR-06, FSD FR-01 dan FR-06, AC-01, AC-06, UC-01, FR-09 (timeline pembaruan), `docs/kerja/aturan-dan-klarifikasi.md` §4. Berkas ini hanya rencana. Tidak ada kode, commit, atau snapshot yang diubah saat menulisnya.

## 1. Tujuan

1. GeoSense: halaman gunung menampilkan riwayat laporan resmi yang benar-benar ada di data, penanda perubahan teks antar laporan, label sumber, waktu terbit dan waktu ambil yang terpisah, umur laporan, dan penanganan data lama. Level dan teks resmi ditampilkan apa adanya.
2. GeoVerify: klaim lebih luas dibandingkan dengan bukti resmi bertanda waktu. Kelima hasil (`supported`, `contradicted`, `outdated`, `unverified`, `ambiguous`) dapat dicapai oleh logika, dengan bukti, sumber, waktu, dan cakupan hasil selalu tampil.
3. Semua tanpa prediksi, tanpa tafsir ulang level, tanpa NLP berat, tanpa polesan visual baru.

Aturan akurasi yang mengikat (`aturan-dan-klarifikasi.md` §4): level ditampilkan apa adanya, dilarang memprediksi, turunan boleh bila status MAGMA tidak berubah dan turunan berlabel bukan informasi resmi. Data sintetis tidak boleh berlabel MAGMA.

## 2. Rujukan FR dan AC

| Kode | Isi yang dipakai |
| :-- | :-- |
| FR-01 | Teks status dan rekomendasi asli tidak diterjemahkan. Pengenal dan waktu dinormalisasi terpisah. Riwayat ditampilkan. Rekaman baru atau revisi dideteksi dengan ID atau hash stabil. Tidak ada ambang abnormal universal. Laporan baru bukan otomatis darurat. Status: loading, fresh, stale, unavailable, demo. Waktu terbit terpisah dari waktu ambil. Kurva sensor sintetis wajib berlabel eksplisit. |
| AC-01 | Status dan teks resmi tidak berubah. Pengambilan ganda tidak membuat laporan ganda. Stale atau gagal tidak menghasilkan peringatan. Nilai sintetis tidak pernah berlabel resmi. |
| FR-06 | Teks 1–1.000 karakter. Tanpa fetch URL, tanpa unggah, tanpa generatif eksternal. Klaim: identitas gunung, level pada waktu tertentu, teks rekomendasi yang didukung langsung. Klaim historis memakai catatan historis bila ada, bukan hanya yang terbaru. Klaim majemuk diurai atau diminta dipisah. Lima hasil. Bukti dan cakupan selalu tampil. Ketiadaan bukti bukan bukti hoaks. |
| AC-06 | Level cocok → supported. Status bertanggal tidak cocok → contradicted hanya dengan bukti langsung. Status lama bernada kini → outdated bila ada bukti resmi yang lebih baru. Laporan stale, absen, atau ambigu → ketidakpastian. XSS tampil inert. |
| FR-09 | Timeline pembaruan informatif pada rute publik. Ada di sini sebagai satu komponen timeline per gunung. Dashboard publik lanjutan dipotong di plan 01 dan tidak diperluas. |

## 3. Kondisi sekarang (bukti berkas:baris)

Semua jalur relatif terhadap akar repo.

| # | Temuan | Bukti |
| :-- | :-- | :-- |
| K1 | Halaman gunung hanya menampilkan satu laporan terakhir. Tidak ada daftar laporan, riwayat, atau timeline. | `apps/web/src/pages/Volcanoes.tsx:29` (`find(...)?.laporan_terakhir`), `:40-65` |
| K2 | Label "Berlaku sejak" memakai `since.date`. Di snapshot asli nilai itu sama dengan tanggal laporan terakhir untuk 69 dari 69 gunung (lihat §4), jadi bukan tanggal perubahan level. Label menyesatkan. | `Volcanoes.tsx:41`, `:128`, `:138`, `:150`; `apps/api/src/normalize.ts:41` |
| K3 | `compare` menganggap `since.date` sebagai awal berlakunya level, lalu menolak klaim bertanggal sebelum itu dengan "Riwayat level belum tersedia". Premis salah, jadi `supported` dan `contradicted` bisa keliru untuk klaim bertanggal setelah `since`. | `apps/web/src/lib/compare.ts:187-194` |
| K4 | `outdated` tidak pernah dikembalikan. Tipe `Verdict` memuatnya, tetapi tidak ada cabang yang menghasilkannya. | `compare.ts:2-9`, `:170-195` |
| K5 | Format klaim kaku: harus diawali persis "gunung <nama> " lalu label level, atau tanda kurung levelnya. Tanggal hanya dari pemilih tanggal. Kalimat bebas selalu `unverified` atau `ambiguous`. | `compare.ts:173-186`, `Facts.tsx:76-90`, `:92` (tombol nonaktif tanpa tanggal) |
| K6 | Stale tidak dipertimbangkan sama sekali saat membandingkan. Data lebih lama dari satu laporan bernada "sekarang" tetap `supported`. | `compare.ts:170-195` (tanpa parameter kesegaran), `apps/web/src/lib/api/client.ts:325-331` (`isStale` terpisah, tidak dipakai `compare`) |
| K7 | Bukti di UI hanya level dan "Berlaku sejak". Tidak ada nomor laporan, tanggal laporan, cuplikan teks, atau waktu terbit. Pesan "tidak ditemukannya bukti bukan berarti hoaks" sudah ada. | `Facts.tsx:108-130`, `:111-114` |
| K8 | Kontrak data hanya memuat satu laporan per gunung. Tidak ada tempat untuk riwayat, waktu terbit, atau catatan bertanda waktu. | `apps/web/src/lib/api/types.ts:209-217` (`Report`), `:241-251` (`Snapshot`) |
| K9 | Backend memakai `fetchedAt` sebagai `updatedAt`. Waktu terbit dan waktu ambil tidak terpisah, padahal FR-01 mensyaratkannya. | `apps/api/src/normalize.ts:113-115` |
| K10 | Backend membaca `var.json` saja. `var-MER.json`, `ven-latest.json`, `vona-latest.json`, dan `cap-feed.xml` ada di snapshot dan manifest, tetapi tidak dibaca `normalize`. | `apps/api/src/sources/replay.ts:20-27`, `apps/api/src/normalize.ts:6-12`, `apps/api/data/snapshots/manifest.json` |
| K11 | `isStale` memperlakukan mode `recorded` dan `synthetic` sebagai tidak pernah stale. Itu disengaja untuk demo, jadi umur laporan per gunung perlu dilabeli terpisah. | `client.ts:324-331` |
| K12 | Tes web untuk fakta sudah rusak: mengimpor `unknown` yang tidak diekspor dan mengharapkan string. Hasil `bun test scripts/facts.test.ts`: 0 lulus, 1 gagal. | `apps/web/scripts/facts.test.ts:2-18`, `compare.ts` (tidak ada ekspor `unknown`) |
| K13 | Mock: `since` dibuat bervariasi sintetis dan semua laporan bertanggal 2026-12-13, tanpa riwayat. | `apps/web/src/lib/api/mock/index.ts:38`, `:57-60` |
| K14 | Render aman XSS sudah terpenuhi secara struktur: tidak ada `dangerouslySetInnerHTML` atau `innerHTML` di `apps/web/src`. Klaim dirender sebagai teks (`Facts.tsx:118`). Belum ada tes yang membuktikan. | pencarian `grep` pada `apps/web/src`; `Facts.tsx:118` |

## 4. Inventaris data snapshot: tersedia vs diminta FSD

Diperiksa read-only dengan python pada `apps/api/data/snapshots/` (diambil 13 Des 2026, manifest `fetchedAt` 13:39:49Z, sumber "MAGMA Indonesia, PVMBG").

### 4.1 Yang benar-benar ada

| Berkas | Isi nyata | Berguna untuk |
| :-- | :-- | :-- |
| `var.json` | 69 gunung, tepat **satu** laporan terakhir per gunung. Field: `noticenumber`, `tanggal` (hanya tanggal, tanpa jam), `dibuat_oleh`, `visual.{deskripsi,lainnya,foto}`, `klimatologi.deskripsi`, `gempa.{deskripsi[],grafik}`, `rekomendasi`, `url`. `gunung_api.status` sama dengan `ga_status` di daftar untuk 69 dari 69. | Laporan terbaru. Umur laporan. |
| `var-MER.json` | **Halaman 1** riwayat VAR Merapi: 15 laporan, 10–13 Des 2026, tiap 6 jam (`noticenumber` format `YYYYMMDDHHMM`). `meta.total` 11.003 laporan, 734 halaman. Entri pertama sama dengan Merapi di `var.json` (`noticenumber` 202612130600). Hanya urutan `gempa.deskripsi` dan `url` yang berbeda. | Satu-satunya riwayat laporan nyata. Hanya Merapi, hanya 15 terbaru. |
| `volcano-list.json` | 69 gunung. `ga_status`, `since.date`, `has_vona`. | Level terkini. |
| `volcano-status.json`, `dashboard-gunung-api.json` | Empat level dengan daftar gunung. Isi sama. | Daftar level. |
| `ven-latest.json` | **Satu** VEN terbaru (Semeru, 2026-12-13 20:09 WIB), dengan `tingkat_aktivitas` "Level III (Siaga)", `rekomendasi`, `deskripsi.{visual,instrumental}`, `iso_datetime`. | Satu catatan bertanda waktu. |
| `vona-latest.json` | **Satu** VONA terbaru (Semeru 20:09:33 WIB): `cu_code` ORANGE, `prev_code` ORANGE, `type` REAL. Kode warna penerbangan, bukan level aktivitas. | Satu catatan bertanda waktu, tidak dipakai sebagai level. |
| `cap-feed.xml` | Atom, `updated` 2026-12-13T20:39:45+07:00. **50 entri**: 25 VEN dan 25 VONA, dari 12 s.d. 13 Des (VEN lebih lama bisa sampai 11 Des). Judul VEN memuat level pada saat kejadian, mis. "Ibu — Volcanic Eruption — Level II (Waspada)", "Semeru — Volcanic Eruption — Level III (Siaga)", "Karangetang — ... Level II (Waspada)". Tiap entri punya `id`, `updated` (dengan zona waktu), `link`, `summary`. | **Satu-satunya catatan level bertanda waktu** dalam jumlah banyak, untuk Ibu, Semeru, Karangetang. Dukono hanya VONA. |
| `dashboard-rektek.json` | Tiga rilis terakhir (lapsus, gerakan tanah, analisis geologi) dengan `date`, `context`, `url`. | Opsional untuk timeline: tautan siaran pers. |
| `dashboard-statistics.json` | Jumlah `var`, `ven`, `vona`. | Tidak dipakai. |

### 4.2 Kesenjangan jujur terhadap FSD

| # | Diminta FSD | Kenyataan di snapshot | Akibat |
| :-- | :-- | :-- | :-- |
| G1 | Riwayat level per gunung ("retrieve relevant historical record") | **Tidak ada riwayat level.** Tidak ada endpoint atau field "level pada tanggal T". `since.date` sama dengan tanggal laporan terakhir untuk 69 dari 69 gunung (termasuk HOB 2025-08-05 dan IBU 2026-07-03), jadi itu tanggal laporan, bukan tanggal perubahan level. | Jangan membaca `since` sebagai awal level. Label diganti (§6.6). |
| G2 | Level per laporan VAR | `gunung_api.status` di 15 laporan Merapi semuanya 3, sama dengan status terkini. Tidak ada bukti bahwa field itu level saat laporan dibuat. Teks rekomendasi Merapi memuat kata "Level/Siaga/Waspada/Awas" nol kali dari 15 laporan (hanya 2 dari 69 gunung yang menyebut). | Level per laporan VAR **tidak** dipakai sebagai catatan historis. Entri VAR tampil tanpa klaim level. |
| G3 | Perubahan level terdeteksi | Pada snapshot ini tidak ada gunung yang levelnya berubah di antara catatan. Level VEN Semeru konsisten III, Ibu II, Karangetang II di seluruh feed. | Pendeteksi perubahan level diimplementasikan dan diuji dengan data buatan uji, tetapi pada replay nyata keluarannya "tidak ada perubahan level pada catatan tersedia". |
| G4 | Hasil `outdated` | Butuh minimal dua level berbeda bertanda waktu untuk satu gunung. Tidak ada di replay. Di mode `live` baru ada bila backend mengakumulasi snapshot dari waktu ke waktu (tidak ada penyimpanan lintas waktu sekarang). | `outdated` tercapai di logika dan tes, dan di UI hanya pada mode simulasi (`mock`) dengan riwayat sintetis berlabel. Di replay nyata tidak akan muncul, dan itu dinyatakan jujur di dokumen (§11). |
| G5 | Riwayat laporan per gunung | Hanya Merapi (15 dari 11.003). Gunung lain hanya satu laporan. Halaman berikutnya `var/MER?page=N` tidak ada di snapshot. Mengambilnya butuh live dan menambah kuota, tidak dilakukan. | Timeline Merapi punya 15 laporan VAR. Gunung lain: satu laporan VAR plus catatan CAP bila ada. |
| G6 | Waktu terbit terpisah dari waktu ambil | VAR hanya punya `tanggal` (tanpa jam). `noticenumber` memuat jam, tetapi bentuknya ambigu (`202612122400` bertanggal 2026-12-12, dan urutan sumber tidak selalu kronologis). VEN dan VONA punya jam penuh dengan zona waktu. | Waktu terbit VAR ditampilkan sebagai tanggal laporan apa adanya. Jam tidak diturunkan dari `noticenumber`. Waktu terbit penuh hanya untuk VEN dan VONA. |
| G7 | Kurva sensor sintetis | Tidak ada data sensor di API MAGMA yang terdokumentasi. FSD hanya mengatakan "can use synthetic sensor timeline, visibly DEMO", jadi opsional. | Hanya di mode `mock`, berlabel simulasi, bukan bagian paket minimum (§9, Paket C). |
| G8 | Teks `gempa.deskripsi` stabil | Urutan butir `gempa.deskripsi` berbeda untuk laporan yang sama antara `var.json` dan `var-MER.json`. | Hash revisi tidak boleh memakai urutan butir itu. Dipakai: `rekomendasi` dan `visual.deskripsi` yang sudah disalin normalize. |

## 5. Keputusan desain (berlaku untuk seluruh plan ini)

| # | Keputusan | Alasan |
| :-- | :-- | :-- |
| D1 | Catatan level historis hanya dari sumber yang menyatakan level dan waktu secara tertulis: judul entri VEN di `cap-feed.xml`, field `tingkat_aktivitas` di `ven-latest.json`, dan level terkini dari VAR terbaru bertanggal laporan. VAR lama, `since.date`, dan `gunung_api.status` pada halaman riwayat **tidak** dipakai sebagai level historis. | Menghindari penafsiran ulang (G1, G2). |
| D2 | `outdated` hanya bila ada dua catatan bertanda waktu, level klaim cocok dengan catatan yang lebih lama, dan ada catatan resmi lebih baru dengan level berbeda. | Memenuhi AC-06 tanpa menebak. |
| D3 | Klaim tanpa waktu dianggap bernada kini dan dibandingkan dengan level terkini. Asumsi itu ditulis eksplisit pada cakupan hasil ("Waktu klaim tidak disebut, dibandingkan dengan data diambil <waktu>"). | Hoaks lazim tanpa tanggal. FSD mengizinkan klaim "saat ini". Keputusan pemilik: bila ingin ketat, ubah menjadi `ambiguous` (satu baris kode). |
| D4 | Klaim bertanggal "bukti langsung" hanya bila ada catatan level bertanda waktu pada tanggal kalender WIB yang sama dengan klaim. Tanpa itu: `unverified`, bukan `contradicted`. | AC-06: contradicted hanya dengan bukti langsung. |
| D5 | Klaim prediksi atau perubahan di masa depan ("akan", "bakal", "naik ke", "turun ke", "diprediksi", "kemungkinan") → `unverified` dengan alasan "di luar cakupan: prediksi". Level pada klaim tidak dibandingkan. | Dilarang memprediksi, dan tidak boleh menjadi saluran prediksi. |
| D6 | Klaim majemuk (lebih dari satu gunung berbeda, atau lebih dari satu level berbeda) → `ambiguous` dengan permintaan memisahkan. Tidak diurai otomatis. | FSD mengizinkan "ask user to split". NLP minimal. |
| D7 | Tidak ada pustaka NLP atau dependensi baru di web. Pengurai pakai pencocokan kata berbatas dan beberapa ekspresi reguler tanggal. | Komponen dan lisensi tidak bertambah. |
| D8 | Umur laporan per gunung ditampilkan sebagai angka hari. Tanda "laporan lama" memakai satu konstanta `LAPORAN_LAMA_HARI = 7` di `apps/web/src/lib/report.ts`, ditulis sebagai keputusan tampilan, bukan penilaian aktivitas. Pada snapshot: 61 gunung berumur 1 hari, 3 gunung 0 hari, dan 5 lebih lama (2, 3, 8, 163, 495 hari; antara lain TAR 8 hari, IBU 163 hari, HOB 495 hari). Dengan ambang 7 hari, tiga gunung bertanda lama (TAR, IBU, HOB). | Penanganan stale per gunung tanpa tafsir. Angka 7 dapat diubah pemilik. |
| D9 | `compare` menjadi fungsi murni yang menerima snapshot, masukan, dan waktu sekarang. Tidak membaca jam sistem sendiri. | Tes deterministik. |

## 6. Pekerjaan terinci

### 6.1 Kontrak `apps/web/src/lib/api/types.ts` (hanya field opsional)

Semua penambahan opsional. Tidak ada field yang dihapus atau diubah tipenya.

| Penambahan | Bentuk | Dipakai oleh |
| :-- | :-- | :-- |
| `Snapshot.publishedAt?: string` | ISO. Waktu terbit terbaru yang dinyatakan sumber (catatan CAP terbaru). Terpisah dari `fetchedAt`. Absen bila sumber hanya punya tanggal. | `GeoSense` kepala laporan, label sumber |
| `Snapshot.history?: { data: HistoryEntry[] }` | daftar entri riwayat dari semua gunung, tanpa duplikat | Timeline, GeoVerify |
| tipe baru `HistoryEntry` | `{ id: string; code: string; kind: 'var' \| 'ven' \| 'vona'; at: string; atKind: 'date' \| 'datetime'; title: string; level?: number; text?: string; textHash?: string; url?: string }` | semua di atas |
| `Snapshot.sources?` | sudah dikirim backend (`routes/snapshot.ts:15`) tetapi belum diketik. Ditambahkan bentuk `{ active: string; activity: string; reports: string; analysis: string; history?: string }`. | label sumber per bagian |
| `Snapshot.simulatedHistory?: boolean` | hanya di mock, menandai bahwa `history` sintetis | label simulasi |

Catatan bentuk:
- `at` untuk `var` adalah `YYYY-MM-DD` dengan `atKind: 'date'` (apa adanya dari sumber). Untuk `ven` dan `vona` adalah ISO dengan zona waktu dari sumber, `atKind: 'datetime'`.
- `level` hanya diisi untuk `ven` (dari judul atau `tingkat_aktivitas`) dan, untuk laporan VAR **terbaru saja**, dari `ga_status`. Untuk VAR lain dan `vona` kosong (D1, G2).
- `id` untuk VAR = `noticenumber`. Untuk VEN dan VONA = `id` Atom tanpa awalan `urn:magma:`.
- `textHash` untuk VAR = hash stabil dari `rekomendasi` dan `visual.deskripsi` (G8). Dihitung di backend (SHA-256 hex dipotong 16 karakter via `Bun.CryptoHasher`), bukan di browser.
- `text` untuk VAR hanya `rekomendasi` (apa adanya). Untuk VEN dan VONA = `summary`.

**Backend `normalize` perlu diubah?** Ya, untuk mengisi `history` dan `publishedAt` dari `var-MER.json`, `cap-feed.xml`, `ven-latest.json`. Frontend tetap berfungsi bila field absen (kontrak opsional), jadi backend tidak memblokir frontend. Perubahan backend ada di §6.2.

### 6.2 Backend `apps/api` (jalur plan 03, perlu koordinasi kepemilikan berkas)

| Berkas | Perubahan |
| :-- | :-- |
| `apps/api/src/normalize.ts` | `RawFiles` ditambah `varByVolcano?: Record<string, unknown>`, `capFeed?: string`, `venLatest?: unknown`. Fungsi baru `history(raw, active)` membentuk `HistoryEntry[]`: (a) laporan VAR dari `var.json` dan `var-<KODE>.json`, dedup dengan kunci `noticenumber` sehingga laporan yang sama di dua berkas menjadi satu (AC-01); (b) VEN dari feed dan `ven-latest.json`, dedup dengan `id`; (c) VONA dari feed. Urutan: `at` menurun, dan untuk VAR dalam tanggal yang sama `noticenumber` menurun (cukup, karena 2400 adalah akhir hari). `publishedAt` = `at` datetime terbaru. `sections.history` = `source` bila ada isi, selain itu tidak diisi. Entri tidak valid dilewati, bukan melempar. |
| `apps/api/src/cap.ts` (baru, kecil) | Pembaca Atom minimal berbasis ekspresi reguler untuk bentuk feed MAGMA: `entry`, `id`, `title`, `updated`, `link`, `summary`. Decode entitas dasar (`&amp; &lt; &gt; &quot; &#39;`). Judul VEN diurai menjadi nama dan level lewat pola `Level (I{1,3}\|IV) \(` lalu dipetakan 1–4. Judul tanpa pola level, dan semua VONA, tidak mendapat `level`. Batas: 200 entri, 5 MB (sudah ada di `replay.ts:8`). **Tanpa dependensi baru.** |
| `apps/api/src/sources/replay.ts` | `readSnapshotDir` juga membaca `var-*.json` (pola nama `var-<KODE>.json`, tanpa kode yang tidak cocok `/^[A-Z]{3}$/`), `cap-feed.xml` (teks), dan `ven-latest.json`. Tidak ada pemanggilan jaringan. |
| `apps/api/src/sources/live.ts` | Tidak diubah. `live` tetap mengambil `var` dan seterusnya persis seperti sekarang (`live.ts:26-28`). Riwayat di `live` kosong sampai plan terpisah. Dinyatakan jujur. |
| `apps/api/src/types.ts` | Tipe `Snapshot` bersumber dari web (`types.ts:1`), jadi otomatis mengikuti 6.1. `Sections` ditambah `history?: string`. |
| `apps/api/src/sources/fixture.ts` dan mock | Tidak diubah. Riwayat sintetis ada di fixture web (6.4). |

Catatan: `normalize` tidak mengubah `ga_status`, `rekomendasi`, atau `visual` (tetap disalin apa adanya, `normalize.ts:74-82`). Tes memastikannya.

### 6.3 Pustaka web `apps/web/src/lib`

| Berkas | Isi |
| :-- | :-- |
| `report.ts` (baru) | Fungsi murni: `reportAge(tanggal, fetchedAt): number` (selisih hari kalender WIB, tidak negatif), `isOldReport(age)` memakai `LAPORAN_LAMA_HARI`, `timeline(data, code): TimelineItem[]` (gabungan `history` untuk gunung itu, urut menurun, dengan penanda `sameText`/`textChanged` untuk VAR berturutan berdasarkan `textHash`), `levelChanges(entries): LevelChange[]` (dari entri ber-`level`, urut naik waktu; satu `LevelChange` tiap pergantian level berturut-turut: `{from, to, at, evidenceId}`), `diffReports(prev: Snapshot \| undefined, next: Snapshot)` untuk deteksi noticenumber baru dan teks yang berubah pada `noticenumber` sama (`textHash` berbeda), keluaran hanya struktur informatif (tidak mengimpor `cap.ts`, `Messages`, atau apa pun tentang peringatan). |
| `compare.ts` (ditulis ulang, ekspor `compare`, `verdictLabel`, `Verdict` tetap) | Lihat §6.5. Tanda tangan baru: `compare(data: Snapshot, input: { code: string; claim: string; time?: string }, now?: number): Result`. |
| `compare.ts` tipe `Result` | `{ verdict: Verdict; reason: string; scope: string; evidence: Evidence[]; parsed: { code?: string; level?: number; at?: string; tense: 'current' \| 'dated' \| 'future' } }`. `Evidence = { label: string; at: string; atKind: 'date' \| 'datetime'; level?: number; excerpt?: string; url?: string; origin: 'var' \| 'ven' \| 'vona' \| 'simulasi' }`. |
| `apps/web/src/lib/api/client.ts` | Tidak diubah, selain mungkin ekspor tipe `Origin` yang sudah ada (`:296`). `compare` menerima `stale: boolean` dari pemanggil lewat `input` (`input.stale?`), dihitung di halaman dengan `isStale(data, demo)` yang sudah ada (`:325`). |

### 6.4 Fixture mock (hanya mode simulasi)

`apps/web/src/lib/api/mock/index.ts` ditambah `history` sintetis dan `simulatedHistory: true`. Konten (semua jelas sintetis, id berawalan `CONTOH-`):

- Merapi: catatan `ven` bertanda waktu level II pada 2026-12-12 10:00 WIB, lalu level III pada 2026-12-13 08:00 WIB; laporan VAR contoh dengan `textHash` berbeda antara dua hari, agar `levelChanges`, `textChanged`, dan hasil `outdated` dapat diperagakan.
- Satu gunung lain tanpa perubahan level, untuk membandingkan.
- Tiap entri berasal dari asal `simulasi`, dirender dengan label "Simulasi" dan tidak pernah dengan "MAGMA" (AC-01, keputusan K7 di plan 01).

Tidak ada penulisan ke `apps/api/data/snapshots`. Fixture ini tidak boleh ikut ke replay.

### 6.5 Logika GeoVerify (`compare.ts`)

Pengurai (tanpa NLP berat), urutan:

1. Validasi: kosong atau lebih dari 1.000 karakter → `ambiguous`. Normalisasi: NFKC, hapus karakter kontrol, huruf kecil, spasi tunggal. Teks asli tidak pernah dimodifikasi untuk tampilan.
2. Gunung: `input.code` dari pemilih (wajib, seperti sekarang). Bila teks menyebut gunung lain dengan awalan "gunung", "g." atau "gunung api" dan nama persis dari `data.active`, → `ambiguous` (nama berbeda). Bila menyebut dua nama berbeda → `ambiguous` (majemuk, D6). Nama tanpa awalan "gunung" tidak dicocokkan (menghindari "ibu" sebagai kata biasa).
3. Level: kamus tetap dari `data.activity.latest[].status` (apa adanya) ditambah padanan: "level 1–4", "level i–iv", "normal", "waspada", "siaga", "awas" (kata berbatas, bukan substring). Lebih dari satu level berbeda → `ambiguous` (D6). Nol level → cabang teks rekomendasi (6.5.2) bila ada kata kunci, selain itu `unverified`.
4. Waktu: urutan prioritas (a) `input.time` bila diisi; (b) tanggal di teks: `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `D <bulan> YYYY` dengan nama bulan Indonesia penuh atau singkat ("Des", "Desember"); (c) isyarat kini: "saat ini", "sekarang", "kini", "masih", "hari ini"; (d) tidak ada → kini (D3). Tanggal tidak valid atau dua tanggal berbeda → `ambiguous`.
5. Prediksi (D5) dicek sebelum perbandingan.

Bukti tersedia per gunung: `E = entri history gunung itu dengan level`, ditambah satu catatan "level terkini" `{level: g.ga_status, at: laporan terakhir (date), origin: 'var'}`.

Aturan hasil, dievaluasi berurutan:

| # | Kondisi | Hasil | Cakupan dan bukti |
| :-- | :-- | :-- | :-- |
| R1 | Kosong, > 1.000, majemuk, nama beda, tanggal tidak valid | `ambiguous` | alasan spesifik, minta dipisah |
| R2 | Nada prediksi | `unverified` | "di luar cakupan: prediksi" |
| R3 | Snapshot stale atau tidak tersedia (`input.stale`) | `unverified` | "data tidak segar, tidak dapat dipakai untuk klaim kini atau historis" |
| R4 | Waktu klaim > `data.fetchedAt` | `unverified` | "lebih baru dari data" |
| R5 | Nada kini, laporan terakhir bergunung itu berumur > `LAPORAN_LAMA_HARI` | `unverified` | tampil umur dan tanggal laporan, tidak dibandingkan |
| R6 | Nada kini, level klaim = level terkini | `supported` | bukti: laporan terakhir (tanggal, noticenumber) dan, bila ada, catatan VEN terbaru |
| R7 | Nada kini, level klaim ≠ level terkini, dan `E` memuat catatan lebih lama dengan level klaim lalu catatan lebih baru dengan level berbeda | `outdated` | bukti: kedua catatan (level, waktu, sumber). Cakupan: "level itu pernah tercatat resmi, kini sudah digantikan" |
| R8 | Nada kini, level klaim ≠ level terkini, tanpa catatan lama berlevel klaim | `contradicted` | bukti: level terkini bertanggal laporan. Cakupan: "terhadap status terbaru per <waktu ambil>" |
| R9 | Bertanggal, ada catatan berlevel pada tanggal kalender WIB yang sama (D4) | level sama → `supported`; level beda → `contradicted` | bukti: catatan itu (waktu penuh, sumber, id) |
| R10 | Bertanggal, tanggal sebelum catatan tertua atau tanpa catatan berlevel pada tanggal itu | `unverified` | "tidak ada catatan level bertanggal itu pada data tersedia". Menyebut rentang tanggal catatan yang ada. Pesan: tidak ditemukannya bukti bukan berarti klaim hoaks |
| R11 | Level tidak ada di klaim, tetapi ada kata kunci rekomendasi (6.5.2) | `supported` atau `unverified` | cuplikan |

Catatan penting R7: pada replay nyata tidak ada gunung dengan dua level berbeda di `E`, jadi R7 tidak muncul di sana (G4). Logikanya diuji dengan fixture mock dan data uji.

#### 6.5.2 Pencarian bukti teks rekomendasi (opsional, Paket B)

Untuk klaim tanpa level tetapi bernada rekomendasi (kata: "radius", "km", "jarak", "rekomendasi", "dilarang", "tidak boleh", "mengungsi", "zona"):
- Ambil token angka+satuan (`\d+([.,]\d+)?\s?(km|m|meter)`) dan kata isi tanpa kata henti (daftar kata henti tetap 40–60 kata Indonesia).
- Cari kalimat di `rekomendasi` laporan terakhir gunung itu yang memuat semua token angka+satuan klaim → `supported`, bukti: kalimat itu persis (dipotong 300 karakter), nomor laporan, tanggal.
- Bila ada angka+satuan yang sama konteksnya tetapi nilai berbeda, **tidak** disimpulkan `contradicted` (risiko salah baca). Hasil `unverified` dengan cuplikan terdekat ditampilkan untuk dibandingkan pengguna.
- Tidak menemukan apa pun → `unverified` dengan pesan standar.
Disorot dengan memecah string menjadi bagian teks biasa, bukan HTML.

### 6.6 UI GeoSense — `apps/web/src/pages/Volcanoes.tsx`

Teks dan struktur saja (komponen `DataCard`, `Empty`, `Grid`, `Level`, `Go` yang ada). Tidak ada gaya baru.

1. Ganti label "Berlaku sejak" menjadi "Tanggal laporan terakhir" pada `:41`, `:128`, `:138`, `:150` dan kolom "Diperbarui (VAR)" tetap. Alasan G1.
2. Kartu "Laporan aktivitas": tambah baris sumber dan waktu: "Sumber: <sourceName[origin]> · Laporan bertanggal <tanggal> · Data diambil <wib(fetchedAt)>". Bila `publishedAt` ada: "Catatan resmi terakhir: <wib(publishedAt)>". Label simulasi dengan teks "Data simulasi, bukan informasi resmi" bila `origin === 'synthetic'`.
3. Umur laporan: "Laporan terakhir <N> hari sebelum data diambil." Bila `isOldReport`: tambahkan "Laporan sudah lama. Periksa laporan terbaru di MAGMA." tanpa tafsir tentang aktivitas.
4. Status state: loading dan error ditangani halaman induk (`useSnapshot`). Bila `isStale` benar: tampilkan "Data tidak segar. Terakhir diambil <waktu>." Level tetap tampil dengan label itu. Tidak ada kata "peringatan", tidak ada tombol sandbox di blok ini.
5. Kartu baru "Riwayat pembaruan" di bawah laporan: daftar `timeline(data, g.ga_code)` maksimal 15 baris, tiap baris: `[jenis] tanggal/waktu WIB · judul · nomor` dengan tautan "Lihat di MAGMA" bila ada `url` (`rel="noopener noreferrer"`). Penanda teks: "Teks rekomendasi sama dengan laporan sebelumnya" atau "Teks rekomendasi berbeda dari laporan sebelumnya". Tidak ada kata "naik" atau "turun".
6. Perubahan level: bila `levelChanges` tidak kosong, satu baris informatif per perubahan: "Level tercatat berubah dari <apa adanya> ke <apa adanya> pada <waktu>, menurut <jenis catatan> <id>." Bila kosong: "Tidak ada perubahan level pada catatan yang tersedia (<rentang>)." Bukan kesimpulan bahwa level stabil.
7. Teks pembatas: "Riwayat ini hanya memuat catatan yang tersedia pada data (Merapi: 15 laporan VAR terakhir)". Kalimat gunung-spesifik diturunkan dari panjang `timeline`, bukan ditulis tetap.
8. Kosong: "Riwayat belum tersedia untuk gunung ini." Tanpa mengisi dengan data lain.
9. Daftar gunung: tambahkan kolom "Umur laporan" bila ruang cukup (opsional, dipotong lebih dulu).
10. Rekomendasi tetap `whitespace-pre-line` apa adanya (`Volcanoes.tsx:46-48`).

Timeline sensor sintetis (Paket C, hanya `mock`): komponen kecil `SensorSimulasi` memakai deret angka tetap dari fixture, berjudul "Simulasi observasi sensor (bukan data MAGMA)". Hanya tabel teks tiga kolom (waktu, besaran, nilai), tanpa grafik baru dan tanpa ambang. Teks: "Observasi saja. Tidak memicu peringatan." Tidak tampil di `replay` atau `live`.

### 6.7 UI GeoVerify — `apps/web/src/pages/Facts.tsx`

1. Panggil `compare(data, { code, claim, time, stale }, Date.now())`. Tombol "Bandingkan" aktif bila klaim tidak kosong (tanggal tidak lagi wajib, D3). Label pemilih tanggal menjadi "Waktu klaim (WIB), opsional".
2. Teks bantu klaim diganti: "Contoh: “Gunung Merapi Siaga”, “Merapi Awas per 12 Desember 2026”, “Level III Semeru saat ini”. Satu gunung dan satu level per klaim. Prediksi tidak dapat diverifikasi."
3. Tombol "Isi contoh" ditambah dua contoh (satu bernada kini, satu bertanggal) yang nilainya disusun dari data aktif (level dan tanggal diambil dari snapshot, bukan ditulis mati).
4. Hasil: judul = label hasil (`verdictLabel`, `outdated` diberi teks "Usang (kedaluwarsa)"), baris alasan, baris "Cakupan: <scope>", daftar bukti. Tiap bukti: label sumber (VAR, VEN, VONA atau Simulasi), tanggal atau waktu WIB penuh, level apa adanya (komponen `Level`), cuplikan teks (teks biasa), tautan "Buka di MAGMA" (`portal` atau `url` bukti).
5. Pesan tetap untuk `unverified` dan `ambiguous`: "Tidak ditemukannya bukti bukan berarti klaim itu hoaks." Pada hasil lain tetap ada kalimat "Hasil hanya berlaku untuk data yang tersedia." (sudah ada di `Facts.tsx:111-114`).
6. Bila `origin === 'synthetic'`: judul bukti "Data contoh" dan label "Simulasi" sebelum hasil (sudah ada logika `evidence`, `Facts.tsx:26`).
7. Klaim ditampilkan di `<p className="break-words whitespace-pre-wrap">` sebagai teks (sudah, `:118`). Tidak ada `dangerouslySetInnerHTML`. Teks `Bagikan hasil` tetap teks biasa dan ditambah satu baris "Bukti: <id> · <waktu>".
8. Halaman kosong bila `g` tidak ada: pesan dari K1 tetap, tetapi diganti dengan teks netral tanpa kata "simulasi" bila origin bukan synthetic (`Facts.tsx:23`).

## 7. Perilaku UI ringkas (daftar teks Indonesia utama)

| Konteks | Teks |
| :-- | :-- |
| Sumber di kartu laporan | "Sumber: MAGMA Indonesia, PVMBG · Laporan bertanggal 2026-12-13 · Data diambil <wib>" |
| Umur | "Laporan terakhir 0 hari sebelum data diambil." |
| Laporan lama | "Laporan sudah lama. Periksa laporan terbaru di MAGMA." |
| Stale | "Data tidak segar. Terakhir diambil <wib>." |
| Tanpa perubahan level | "Tidak ada perubahan level pada catatan yang tersedia (<rentang>)." |
| Timeline kosong | "Riwayat belum tersedia untuk gunung ini." |
| Teks sama | "Teks rekomendasi sama dengan laporan sebelumnya." |
| Teks berbeda | "Teks rekomendasi berbeda dari laporan sebelumnya." |
| Hasil `outdated` | "Usang. Level itu pernah tercatat resmi, tetapi sudah digantikan catatan yang lebih baru." |
| Tidak ditemukan | "Tidak ditemukannya bukti bukan berarti klaim itu hoaks." |
| Prediksi | "Di luar cakupan: aplikasi tidak memverifikasi atau membuat prediksi." |
| Majemuk | "Klaim memuat lebih dari satu gunung atau level. Pisahkan menjadi klaim tunggal." |
| Asumsi waktu | "Waktu klaim tidak disebut. Dibandingkan dengan data diambil <wib>." |
| Disclaimer | tetap `disclaimer` dari `Data.tsx:17` |

## 8. Tes

Jalankan: `bun test` di `apps/api` (normalize, cap, replay) dan `bun test scripts/facts.test.ts scripts/report.test.ts` di `apps/web` (tambah skrip `test:facts` di `apps/web/package.json`, saat ini hanya `test:cap` dan `test:readiness` yang terdaftar, `package.json:13-14`).

Berkas tes:

| Berkas | Isi |
| :-- | :-- |
| `apps/web/scripts/facts.test.ts` (ditulis ulang, K12) | Tabel AC-06 di bawah, memakai fixture mock dan fixture uji lokal. |
| `apps/web/scripts/report.test.ts` (baru) | `reportAge`, `isOldReport`, `timeline`, `levelChanges`, `diffReports`. |
| `apps/web/scripts/geosense.test.ts` (baru, jika Paket A selesai) | Render `renderToStaticMarkup` kartu timeline dan hasil GeoVerify untuk uji inert dan label. |
| `apps/api/test/normalize.test.ts` (tambah) | Dedup, hash, level VEN, nol perubahan data asli. |
| `apps/api/test/cap.test.ts` (baru) | Pembaca Atom pada potongan feed asli di `data/snapshots/cap-feed.xml`. |
| `apps/api/test/replay.test.ts` (tambah) | Replay nyata menghasilkan `history` untuk MER dengan 15 VAR, tanpa duplikat. |

### 8.1 Tabel kasus AC-01 (satu per satu)

| # | Kasus | Masukan | Harapan |
| :-- | :-- | :-- | :-- |
| A1-1 | Status resmi tak berubah | `normalize` dengan `var.json` dan `volcano-list.json` nyata | `ga_status` tiap gunung sama dengan sumber (69 dari 69), `ga_status` tidak pernah dari `history` |
| A1-2 | Teks resmi tak berubah | Merapi: `rekomendasi` hasil normalize | sama persis (`===`) dengan `var.json` (939 karakter, termasuk `\n`) |
| A1-3 | Teks visual tak berubah | `visual.deskripsi` | sama persis dengan sumber, termasuk spasi akhir |
| A1-4 | Pengambilan ganda tidak menggandakan | `normalize` dengan `var.json` dan `var-MER.json` yang memuat `202612130600` dua kali | `history` memuat tepat satu entri `id=202612130600` |
| A1-5 | Idempoten | `normalize` dipanggil dua kali pada masukan sama | `history` identik, jumlah sama |
| A1-6 | Hash stabil | Urutan `gempa.deskripsi` dibalik | `textHash` laporan 202612130600 tidak berubah (G8) |
| A1-7 | Revisi terdeteksi | Dua snapshot uji: `noticenumber` sama, `rekomendasi` diubah satu kata | `diffReports` melaporkan `revised` dengan id itu |
| A1-8 | Laporan baru terdeteksi | Snapshot kedua punya `noticenumber` baru | `diffReports` melaporkan `added`, bukan `revised` |
| A1-9 | Tanpa perubahan | Dua snapshot identik | `diffReports` kosong |
| A1-10 | Stale/gagal tidak memunculkan peringatan | `diffReports` dan `timeline` dari snapshot `freshness: 'stale'` | keluaran hanya struktur informatif. Uji statis: `report.ts` tidak mengimpor `cap.ts`, `Messages`, atau modul sandbox (cek isi berkas dengan `readFileSync`) |
| A1-11 | Stale tampil berlabel | `isStale` benar → kartu laporan | markup memuat "Data tidak segar" dan tidak memuat "peringatan" |
| A1-12 | Sintetis tak berlabel resmi | Fixture mock → render timeline | markup memuat "Simulasi" dan tidak memuat "MAGMA Indonesia" pada baris riwayat |
| A1-13 | Sintetis tidak di replay | `loadReplay` pada snapshot nyata | tidak ada entri dengan `id` berawalan `CONTOH-` |
| A1-14 | Waktu terbit terpisah | Replay nyata | `publishedAt` ≠ `fetchedAt` (CAP terbaru 2026-12-13T21:20:00+09:00 vs ambil 13:39:49Z). Bila `cap-feed.xml` absen: `publishedAt` undefined, `fetchedAt` tetap |
| A1-15 | Level VEN diurai | Judul "Semeru — Volcanic Eruption — Level III (Siaga)" | `level: 3`. Judul VONA "ORANGE" → tanpa `level` |
| A1-16 | VAR lama tanpa level | 14 laporan VAR lama Merapi | semua `level === undefined`, hanya laporan terbaru berlevel (D1) |
| A1-17 | Entri rusak dilewati | feed dengan satu entri tanpa `updated` | entri lain tetap, tidak melempar |
| A1-18 | Umur laporan | HOB `2025-08-05` terhadap `2026-12-13` | 495 hari dan `isOldReport` benar. Merapi 0 hari dan tidak lama |

### 8.2 Tabel kasus AC-06 (satu per satu)

Data uji: fixture lokal `uji` dengan Merapi: catatan VEN level II pada 2026-12-12 10:00 WIB, level III pada 2026-12-13 08:00 WIB, `ga_status` 3, laporan terakhir 2026-12-13, `fetchedAt` 2026-12-13T14:05+07:00. Gunung B: satu level (II) tanpa riwayat. `now` tetap.

| # | Klaim | Waktu | Harapan | Alasan uji |
| :-- | :-- | :-- | :-- | :-- |
| A6-1 | "Gunung Merapi Siaga" | kosong | `supported` | nada kini, level sama (R6), cakupan memuat asumsi waktu (D3) |
| A6-2 | "Merapi Level III (Siaga) saat ini" | kosong | `supported` | padanan level, nada kini |
| A6-3 | "Gunung Merapi Level 3" | kosong | `supported` | padanan numerik |
| A6-4 | "Gunung Merapi Siaga" | 2026-12-13 09:00 WIB | `supported` | R9, catatan VEN 08:00 level III pada tanggal sama |
| A6-5 | "Gunung Merapi Waspada" | 2026-12-12 12:00 WIB | `supported` | R9, level II tanggal 12 |
| A6-6 | "Gunung Merapi Awas" | 2026-12-13 09:00 WIB | `contradicted` | R9, ada bukti langsung level III pada tanggal itu |
| A6-7 | "Gunung Merapi Waspada" | 2026-12-13 09:00 WIB | `contradicted` | catatan level II ada tetapi tanggal 12, pada tanggal 13 bukti langsung III |
| A6-8 | "Gunung Merapi Waspada" | kosong | `outdated` | R7: II tercatat lama, kini III |
| A6-9 | "Merapi Waspada saat ini" | kosong | `outdated` | isyarat kini eksplisit |
| A6-10 | "Gunung B Siaga" | kosong | `contradicted` | R8: level terkini II, tanpa catatan lama level III |
| A6-11 | "Gunung Merapi Awas" | 2026-12-05 | `unverified` | R10: tidak ada catatan berlevel pada tanggal itu, bukan `contradicted` |
| A6-12 | "Gunung Merapi Siaga" | 2026-12-05 | `unverified` | sebelum catatan tertua, tidak menebak dari `since` |
| A6-13 | "Gunung Merapi Siaga" | 2027-01-01 | `unverified` | R4, lebih baru dari data |
| A6-14 | "Gunung Merapi akan naik ke Awas" | kosong | `unverified` | R2, prediksi |
| A6-15 | "Gunung Merapi diprediksi meletus" | kosong | `unverified` | R2 |
| A6-16 | "Gunung Merapi Siaga" saat snapshot stale | kosong, `stale: true` | `unverified` | R3 |
| A6-17 | "Gunung Merapi Siaga" saat laporan terakhir 495 hari | kosong | `unverified` | R5 |
| A6-18 | "Gunung Merapi Siaga dan Gunung Semeru Awas" | kosong | `ambiguous` | R1 majemuk gunung |
| A6-19 | "Gunung Merapi Siaga atau Awas" | kosong | `ambiguous` | R1 dua level |
| A6-20 | "Gunung Krakatau Siaga" dengan pemilih Merapi | kosong | `ambiguous` | nama beda |
| A6-21 | "" | kosong | `ambiguous` | kosong |
| A6-22 | 1.001 karakter | kosong | `ambiguous` | batas panjang |
| A6-23 | "Merapi Siaga pada 13/12/2026" | kosong | `supported` atau `unverified` sesuai catatan, tanggal diurai dari teks | uji tanggal DD/MM/YYYY |
| A6-24 | "Merapi Siaga 13 Desember 2026" dan "13 Des 2026" | kosong | hasil sama dengan A6-23 | nama bulan penuh dan singkat |
| A6-25 | "Merapi Siaga 31/02/2026" | kosong | `ambiguous` | tanggal tidak valid |
| A6-26 | "Merapi Siaga 12 Desember dan 13 Desember" | kosong | `ambiguous` | dua tanggal |
| A6-27 | "Ibu hamil siaga" dengan pemilih Merapi | kosong | tidak menganggap "ibu" sebagai gunung | nama tanpa awalan "gunung" tidak dicocokkan |
| A6-28 | Mock, laporan sebelumnya tidak ada | tidak ada `history` | `unverified` untuk klaim bertanggal, `supported` untuk klaim kini yang cocok | tahan `history` absen |
| A6-29 | Payload XSS: `<img src=x onerror=alert(1)>Gunung Merapi Siaga` | kosong | verdict dihitung (nama gunung dikenali), dan markup hasil memuat `&lt;img` dan tidak memuat `<img` | `renderToStaticMarkup` pada komponen hasil |
| A6-30 | Payload XSS: `<script>alert(1)</script>` | kosong | `unverified` atau `ambiguous`, markup memuat `&lt;script&gt;` | inert |
| A6-31 | Payload di cuplikan bukti (teks rekomendasi fixture memuat `<b>x</b>`) | | markup memuat `&lt;b&gt;`, bukan elemen | inert di bukti |
| A6-32 | Teks bagikan hasil | klaim XSS | string plain, tidak melempar | clipboard teks |
| A6-33 | Pesan hoaks | hasil `unverified` | markup memuat "bukan berarti klaim itu hoaks" | R10, R2 |
| A6-34 | Bukti memuat sumber dan waktu | A6-6 | tiap `Evidence` punya `origin`, `at`, `atKind` dan tampil di markup | FR-06 |
| A6-35 | Replay nyata, "Gunung Semeru Siaga" | kosong | `supported`, bukti memuat VEN terbaru 2026-12-13 20:09 WIB | data nyata |
| A6-36 | Replay nyata, "Gunung Ibu Siaga" | kosong | `unverified` (laporan terakhir 163 hari, R5) | data nyata |
| A6-37 | Replay nyata, "Gunung Semeru Waspada" | kosong | `contradicted` (tidak `outdated`) | G4: tidak ada riwayat dua level di replay |
| A6-38 | Replay nyata, "Gunung Semeru Siaga" | 2026-12-12 15:00 WIB | `supported` | VEN level III pada 12 Des tersedia di feed |
| A6-39 | Replay nyata, "Gunung Dukono Siaga" | 2026-12-13 | `unverified` | hanya VONA, tidak berlevel |
| A6-40 | Klaim rekomendasi (Paket B) "Merapi radius 3 km dari puncak" | kosong | `supported` dengan cuplikan yang memuat "3 km" | 6.5.2, teks rekomendasi nyata memuat "radius 3 km" |
| A6-41 | "Merapi radius 9 km" (Paket B) | kosong | `unverified`, bukan `contradicted` | tidak menyimpulkan kontradiksi dari angka |

Catatan: A6-37 dan A6-36 dijalankan terhadap normalisasi nyata dari `apps/api/data/snapshots`, dimuat sebagai JSON lewat `readFileSync` di tes web (tidak lewat HTTP).

## 9. Paket kerja, estimasi jam, dan garis potong

Total jam kerja satu orang yang menulis kode. Sisa waktu ke tenggat (13 Des 23:59 WIB) pendek, jadi pekerjaan dibagi dalam paket yang masing-masing berdiri sendiri. Potong dari bawah.

| Paket | Isi | Berkas utama | Jam |
| :-- | :-- | :-- | --: |
| A0 | Perbaikan kejujuran minimal: ganti label "Berlaku sejak" (K2), `compare` berhenti memakai `since` sebagai awal level (K3), tambah umur laporan (D8), tulis ulang `facts.test.ts` agar lulus (K12), skrip `test:facts` | `Volcanoes.tsx`, `compare.ts`, `report.ts`, `Facts.tsx`, `facts.test.ts`, `package.json` | 1,5 |
| A1 | Kontrak opsional 6.1 dan backend `history` (var-MER, VEN) tanpa CAP | `types.ts`, `normalize.ts`, `replay.ts`, tes | 1,5 |
| A2 | Pembaca CAP dan VEN berlevel, `publishedAt` | `cap.ts`, `normalize.ts`, `cap.test.ts` | 1,5 |
| A3 | `compare` baru lengkap (R1–R10), pengurai tanggal, `Evidence`, tampilan bukti, tes AC-06 | `compare.ts`, `Facts.tsx`, `facts.test.ts` | 2,5 |
| A4 | Timeline dan penanda perubahan teks/level di halaman gunung, label sumber dan stale | `Volcanoes.tsx`, `report.ts`, `report.test.ts` | 1,5 |
| B | Pencarian bukti rekomendasi (6.5.2) | `compare.ts`, `facts.test.ts` | 1,0 |
| C | Fixture riwayat sintetis mock dan `SensorSimulasi` | `mock/index.ts`, `Volcanoes.tsx` | 1,0 |
| Z | Uji render XSS dan `geosense.test.ts`, dokumentasi singkat di `docs/dokumentasi.md` | tes, `docs` | 1,0 |
| | **Total** | | **11,5** |

Garis potong (dari atas):
1. Bila tersisa kurang dari 2 jam: kerjakan **A0 saja** (1,5 jam). Itu memperbaiki label yang salah, mengembalikan kejujuran `compare`, dan memperbaiki tes yang rusak.
2. Bila 4 jam: A0 + A3 (tanpa pembaca CAP, memakai fixture) + sebagian Z (tes XSS). Hasil `outdated` hanya terlihat di mock.
3. Bila 6 jam: tambah A1 dan A4 (timeline Merapi nyata dari `var-MER.json`).
4. A2 (CAP) dipotong bila waktu habis: timeline tanpa level VEN, `contradicted` dan `supported` bertanggal tidak tersedia (selalu R10 `unverified`).
5. Paket B dan C dipotong lebih dulu. Paket C tidak boleh dikerjakan sebelum A3 selesai.
6. Tidak pernah dipotong: label "Tanggal laporan terakhir" dan pencabutan premis `since`, penanganan XSS inert (tes), pesan "bukan berarti hoaks", sumber dan waktu di bukti.

Rekomendasi: karena batas kumpul 13 Des 23:59 WIB, jalankan A0 sekarang. Sisanya hanya bila tersisa waktu dan tidak mengganggu plan 05 sampai 07.

## 10. Kriteria selesai

Paket A0 (wajib):
- `Volcanoes.tsx` tidak lagi memakai kata "Berlaku sejak" untuk `since.date`.
- `compare` tidak membaca `since.date` sebagai awal level.
- `bun test scripts/facts.test.ts` hijau (tidak ada impor `unknown`).
- `bun run lint` dan `typecheck` hijau di `apps/web`.

Penuh (A1–A4, Z):
- Semua baris tabel 8.1 dan 8.2 untuk paket yang dikerjakan lulus. Kasus Paket B dan C ditandai dilewati di dalam berkas tes dengan alasan.
- `bun test` di `apps/api` hijau, termasuk dedup dan hash.
- `types.ts` hanya bertambah field opsional (diperiksa dengan `git diff` hanya baris `+`, tanpa baris `-` pada tipe yang ada).
- Replay nyata: halaman Merapi menampilkan 15 laporan VAR (tanpa duplikat) dengan sumber, tanggal, umur, dan penanda teks sama/berbeda.
- Pada replay nyata, tidak ada klaim yang menghasilkan `outdated`, dan dokumentasi menyatakannya (§11).
- Tidak ada `dangerouslySetInnerHTML` di `apps/web/src` (dicek tes statis).
- Tidak ada kata "prediksi" sebagai keluaran fitur selain penolakan di GeoVerify.
- Mock: `outdated` dapat diperagakan dengan contoh yang diberi tombol "Isi contoh" dan berlabel simulasi.
- README atau `docs/dokumentasi.md` menyebut keterbatasan G1–G4 secara jujur.

## 11. Risiko

| # | Risiko | Mitigasi |
| :-- | :-- | :-- |
| 1 | Waktu sempit. Total 11,5 jam tidak muat sebelum 23:59. | Paket dan garis potong §9. Mulai dari A0. |
| 2 | Bentuk judul VEN bisa berubah atau memuat bentuk level lain, sehingga level salah diurai. | Pola ketat `Level (I{1,3}\|IV) \(`, hasil tak dikenali → tanpa `level`, tes pada feed asli (A1-15). |
| 3 | Pembaca Atom berbasis ekspresi reguler rapuh terhadap XML tak terduga. | Batas ukuran dan jumlah, entri rusak dilewati, hanya dipakai pada snapshot dan feed MAGMA, ada tes. Cadangan: hanya `ven-latest.json`. |
| 4 | `contradicted` keliru dari catatan VEN yang tidak mewakili level resmi seluruh hari. | D4 mensyaratkan catatan pada tanggal yang sama dan menampilkan buktinya. Tetap hasil sampel, bukan jaminan. Cakupan menulis "menurut catatan <jenis> <id> pada <waktu>". |
| 5 | Pengguna menganggap `unverified` berarti klaim palsu. | Pesan standar dan nada netral. Tidak ada warna merah untuk `unverified` (komponen yang sama). |
| 6 | Asumsi D3 (tanpa waktu = kini) bisa dianggap menebak. | Ditulis eksplisit di cakupan, mudah diubah jadi `ambiguous`. Keputusan pemilik. |
| 7 | Replay tidak pernah menghasilkan `outdated`, dan juri dapat menilai fitur tidak berfungsi. | Dijelaskan jujur di UI dan dokumen, dan diperagakan di mode simulasi berlabel. Tidak membuat data resmi palsu. |
| 8 | Hash `textHash` berbeda antar versi normalize bila field yang di-hash berubah. | Dokumentasikan field yang di-hash. Hash hanya perbandingan internal, bukan penanda resmi. |
| 9 | Perubahan di `Volcanoes.tsx` dan `Facts.tsx` berbenturan dengan plan 04 dan 08 (Shell, Dashboard, rute). | Plan ini tidak menyentuh `Shell.tsx`, `Dashboard.tsx`, rute. Mulai setelah 04 selesai atau ambil kepemilikan dua halaman itu secara eksplisit. |
| 10 | Konflik kepemilikan berkas dengan plan 03 untuk `apps/api`. | Perubahan backend kecil dan terpisah (A1, A2). Minta persetujuan jalur 03 atau jalankan setelah 03 selesai. |
| 11 | Hasil "kedaluwarsa" bisa dibaca sebagai prediksi. | Teks hanya menyatakan catatan resmi lebih baru ada, tidak menyebut arah ke depan. |
| 12 | Nama petugas pada VAR (`dibuat_oleh`) sensitif. | Tidak dimasukkan ke kontrak. |
| 13 | Kredensial MAGMA berakhir 14 Des 07.00 WIB dan `live` tidak menyimpan riwayat lintas waktu. | Riwayat di `live` kosong, dinyatakan di dokumen. Tidak ada pemanggilan jaringan baru dalam plan ini. |

## 12. Dependensi

- Plan 02 (snapshot) sudah selesai dan menjadi sumber data. Tidak ada pengambilan ulang.
- Plan 03 (backend): `normalize.ts`, `replay.ts`, `types.ts` dimiliki 03. Paket A1 dan A2 perlu 03 selesai atau persetujuan kepemilikan.
- Plan 04 (frontend final): `Volcanoes.tsx` dan `Facts.tsx` dimiliki 04. Mulai setelah 04 atau dengan persetujuan.
- Plan 08 (GeoReadiness): tidak bergantung. Hindari menyentuh `Shell.tsx` dan rute bersama.
- Plan 05 (Docker): image backend harus tetap menyertakan `var-*.json` dan `cap-feed.xml` di `apps/api/data/snapshots/` (sudah ikut folder). Tidak ada perubahan Dockerfile.
- Plan 06 (dokumen): perbarui `docs/dokumentasi.md` dengan keterbatasan G1–G4 setelah paket selesai. Tidak ada dependensi baru, jadi `docs/komponen-dan-lisensi.md` tidak berubah.
- Kontrak: `apps/web/src/lib/api/types.ts` hanya bertambah field opsional (aturan bersama 01 §4).
