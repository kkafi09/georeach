# 15 — Platform trust, matriks uji, dan QA rilis

Status: Selesai sebagian 13 Des 2026 malam: header ganda dirapikan, HSTS, `test:facts` dan `test:alert` di CI, gerbang audit tanpa `|| true`. WMS belum terbukti tampil (IP ditolak WAF 403, perlu cek dari jaringan lain). Sisanya peta jalan. Dibuat 13 Des 2026. Melengkapi [01](01-mvp-final-replay-dan-kerapian.md), [03](03-backend-api-tiga-mode.md), dan [05](05-deploy-coolify-replay.md). Hanya rencana: belum ada kode atau konfigurasi yang diubah. Semua angka jam, ambang, dan nama berkas baru di bawah adalah usulan, bukan fakta terukur, kecuali ditandai "bukti".

## 1. Tujuan

1. Setiap layar data menampilkan sumber, waktu, dan status (demo, rekaman, live, stale, tidak tersedia) secara konsisten. Status stale dapat diperagakan end-to-end, bukan hanya tombol lokal di UI.
2. Kebijakan kesegaran dan TTL satu pintu, dengan perilaku jelas untuk kegagalan MAGMA (cache, stale, replay) dan format galat sesuai konvensi FSD §5.
3. Keamanan, privasi, lisensi, aksesibilitas, dan performa dasar terbukti lewat cek otomatis, bukan klaim di README.
4. Setiap AC-01 sampai AC-10 dan delapan langkah skrip demo terpetakan ke tes otomatis atau cek manual tertulis. Ada e2e ringan dan gerbang CI.
5. Daftar periksa QA rilis, smoke test produksi `https://georeach.kafi.gg` (backend `replay`), dan rencana rollback yang bisa dijalankan satu orang.

## 2. Rujukan

| Kode | Isi | Dokumen |
| :-- | :-- | :-- |
| FR-10, AC-10 | Platform trust: backend-only MAGMA, cache, rate cap, stale, galat, audit dependensi | FSD §3 |
| AC-01 sampai AC-09 | Kriteria penerimaan modul | FSD §3 |
| FSD §5 | Konvensi UI dan galat: Loading, Unavailable, Stale, Demo, Suppressed; galat berisi kode stabil, pesan aman, request ID | FSD §5 |
| FSD §6 | Skrip demo 8 langkah | FSD §6 |
| KPI-01, 04, 06, 07, 08 | Fidelitas sumber, kejujuran data, resiliensi, keamanan, reproduksibilitas | PRD §5 |
| PRD §1.5, §3.4 | Atribusi, label stale, dilarang prediksi, tanpa identitas perangkat | PRD |
| Aturan §2, §4, §5, §6 | Login ≤ 1x/jam, 60/menit, cache wajib, tanpa polling < 3 s, HTTPS, `.env.example`, audit dependensi, lisensi | `docs/kerja/aturan-dan-klarifikasi.md` |
| K1–K8 | Keputusan arsitektur tiga mode | plan 01 §3 |

## 3. Kondisi sekarang (bukti)

### 3.1 Kepercayaan dan kesegaran

- Label sumber ada satu pintu: `DataCard` memasang `Attribution` atau "Sumber: GEOREACH — data simulasi" (`apps/web/src/components/Data.tsx:123-157`). `FreshnessBadge` punya status Segar, Data tersimpan, Kedaluwarsa, Data contoh, Data rekaman, Gagal memuat (`Data.tsx:95-105`).
- `check.sh` hanya memastikan kata `DataCard` muncul di tiap halaman (`apps/web/scripts/check.sh:3-5`). Itu tidak membuktikan kartu data benar-benar memakainya, dan tidak memeriksa `Attribution` di tampilan non-kartu (peta, popup, ekspor CAP).
- Stale hanya bisa diperagakan secara lokal: `?stale=1` atau tombol "Demo: buat data kedaluwarsa" (`apps/web/src/lib/api/client.ts:60-72`, `apps/web/src/pages/Messages.tsx:343-349`). Pengiriman simulasi ditolak saat stale (`Messages.tsx:150`, `:301`, `:334-338`). Tidak ada tes untuk perilaku ini.
- Data rekaman sengaja tidak pernah dianggap stale (`client.ts:73-75`). Konsekuensinya: kalau backend kelak mengirim `freshness=stale` untuk data rekaman, `origin()` memakai sumber/freshness yang ada dan bisa memberi label `live` (`client.ts:46-52`), sehingga sifat "rekaman" hilang.
- Backend hanya bisa menghasilkan `stale` di jalur `live`: cache dipakai setelah gagal (`apps/api/src/sources/live.ts:46`). Di `replay` dan `mock` freshness tetap `replay`/`mock` (`apps/api/src/sources/replay.ts:33`, `:52`, `apps/api/src/sources/mock.ts:7-15`). Jadi stale end-to-end tidak mungkin diperagakan di URL publik (backend `replay`).
- TTL backend: bawaan 600 detik, minimum 60 (`apps/api/src/config.ts:19`, `:87`). `stale` disajikan tanpa batas umur (`live.ts:46`). Frontend memakai ambang berbeda: 15 menit "Data tersimpan", 120 menit "Kedaluwarsa" (`Data.tsx:57-58`, `client.ts:79`). Dua kebijakan yang tidak saling merujuk.
- Header `Cache-Control: public, max-age=60` pada `/api/snapshot` (`apps/api/src/routes/snapshot.ts:14`) dan `staleTime` 60 detik di klien (`client.ts:37`, `apps/web/src/main.tsx:20`). Tidak ada polling terjadwal. Satu-satunya timer ialah pembaruan label umur tiap 60 detik (`Data.tsx:76-80`).
- Hasil cek publik 13 Des 2026 sekitar 21.05 WIB: `/api/status` menjawab `ok:true`, `mode:replay`, `source:"MAGMA Indonesia, PVMBG"`, `cacheAgeSec:1550`.

### 3.2 Galat

- Galat tak terduga: `{error:'internal_error', requestId}` (`apps/api/src/app.ts:35-38`). 404: `{error:'not_found'}` (`app.ts:34`). 429: `{error:'rate_limited'}` (`apps/api/src/middleware/ratelimit.ts:34`). FSD §5 meminta kode stabil, pesan aman, dan request ID. Pesan aman belum ada, request ID hanya di satu dari tiga (header `X-Request-Id` ada di semuanya lewat `request-id.ts`).
- Klien membuang isi galat: `throw new Error('Snapshot tidak tersedia')` (`client.ts:29`). UI menampilkan "Data tidak dapat dimuat" (`apps/web/src/Shell.tsx:233`) dan "Gagal memuat. Coba lagi" (`Dashboard.tsx:48`) tanpa request ID.
- Klien MAGMA sudah memakai kode galat internal (`blocked`, `login_cooldown`, `quota`, `auth`, `http`, `network`, `invalid`) dan tidak membocorkan URL atau kredensial (`apps/api/src/magma/client.ts:6-15`, uji `apps/api/test/magma.test.ts:125`).

### 3.3 Keamanan

- Backend: header aman Hono, CSP `default-src 'none'`, HSTS, CORP, referrer `no-referrer` (`apps/api/src/middleware/security.ts:5-12`). CORS tanpa wildcard (`security.ts:14-21`, `config.ts:47`). Rate limit 120/menit/IP, kunci IP publik paling kanan di `X-Forwarded-For` (`ratelimit.ts:3-16`, `config.ts:88`). Hanya rute GET (`app.ts:30-33`). Kontainer non-root dan `HEALTHCHECK` (`apps/api/Dockerfile:26`, `:29`).
- Frontend: nginx menambah CSP, `X-Frame-Options`, `Permissions-Policy`, `nosniff`, referrer (`apps/web/deploy/security-headers.conf:1-5`). CSP `script-src 'self'`, `connect-src 'self'`, `img-src ... https:` (mengizinkan tile OSM dan WMS), `style-src 'unsafe-inline'`.
- Bukti dari respons publik (13 Des 2026): `GET /api/snapshot` mengembalikan dua `content-security-policy` dan dua `referrer-policy` (satu dari backend, satu dari nginx via `location /api/` yang meng-include snippet, `nginx.conf.template:15-23`). `GET /` tidak mengirim `strict-transport-security`; HSTS hanya datang dari backend untuk `/api/*`. Respons memuat `server: nginx/1.29.8`.
- Nginx tidak punya `limit_req` dan tidak menyembunyikan versi (`nginx.conf.template`). Image web tidak memasang `USER` non-root (`apps/web/Dockerfile:15-26`).
- Tanpa token di klien: `check.sh:2` menolak pola `VITE_*(APP_ID|SECRET|TOKEN)` dan URL `magma|vsi.esdm.go.id/(api|data)` di `src` dan `.env.example`. Itu pemeriksaan statis atas sumber, bukan atas bundle hasil build atau lalu lintas jaringan.
- Audit dependensi di CI hanya untuk `apps/web`, dan `|| true` membuat langkah tidak pernah menggagalkan build (`.github/workflows/deploy.yml:43-45`). Hasil audit yang dikirim ada di `docs/audit-dependensi.txt` (13 Des 2026 13.49 UTC, 252 paket web, tanpa temuan). Teks yang sama diketik manual di UI (`apps/web/src/pages/About.tsx:79-82`), jadi bisa menyimpang dari audit berikutnya.
- Tidak ada pemindai rahasia di CI. Pemeriksaan "tanpa rahasia di riwayat git" belum otomatis.

### 3.4 Privasi

- Satu-satunya pemakaian geolokasi: tombol "terdekat" di `apps/web/src/pages/Atlas.tsx:57-72`. Koordinat dipakai untuk mengurutkan titik secara lokal dan tidak dikirim lewat `fetch` (satu-satunya `fetch` di klien ialah `client.ts:28` ke `/api/snapshot`). Teks penjelasan ada di `Atlas.tsx:165`. `Permissions-Policy: geolocation=(self)` (`security-headers.conf:4`).
- Penyimpanan lokal: `gr-sims`, `gr-kit`, jawaban kesiapan, `theme`, `app_sidebar_collapsed` di `localStorage`; `gr-role`, `gr-targets` di `sessionStorage` (grep `src`). Tidak ada pengenal pengguna. Tidak ada skrip pihak ketiga yang dapat dimuat karena `script-src 'self'`.

### 3.5 Lisensi dan atribusi

- Halaman Tentang memuat atribusi OSM, rencana WorldPop dan OpenCelliD, daftar komponen dari `licenses.json`, dan `THIRD-PARTY-NOTICES.txt` (`About.tsx:47-62`, `:84-110`). `bun run build` menjalankan `licenses` lebih dulu (`apps/web/package.json`, skrip `build`). Disclaimer resmi tersedia di `Data.tsx:17-32` dan `:242-263`.
- Catatan di `About.tsx:42-43`: "Layer WMS hanya aktif bila dikonfigurasi". README menyatakan image sudah berisi URL WMS bawaan (`README.md`, bagian WMS). Redaksi About perlu disamakan dengan perilaku nyata di produksi.

### 3.6 Aksesibilitas dan performa

- `<html lang="id">` ada (`apps/web/index.html:2`). Grep tidak menemukan tautan "lewati ke konten" di `src`. Banyak `aria-label` dan `role="alert"` sudah dipakai (mis. `Messages.tsx:334`, `Data.tsx:181`). Belum ada pemeriksaan otomatis (axe) atau uji keyboard.
- `dist` lokal (dibangun 13 Des 12.47, mungkin tidak mutakhir): `assets` 1,8 MB; chunk terbesar `PopulationChart` 416.781 B (gzip ±117 KB), `react-dom` 217.849 B (gzip ±67 KB), `GeoMap` 201.750 B (gzip ±57 KB), `index` 129.693 B. Halaman dipecah dengan `lazy` (`apps/web/src/main.tsx:9-18`). Tidak ada anggaran ukuran dan tidak ada ukuran waktu muat.

### 3.7 Pengujian dan CI

- Web: `cap.test.ts` (XSD CAP, escaping, validasi pesan, jumlah terjangkau + buta = total), `readiness.test.ts` (8 tes DRS), `facts.test.ts` (1 tes perbandingan klaim). Skrip `package.json` hanya `test:cap` dan `test:readiness`; `facts.test.ts` tidak dijalankan lokal lewat skrip maupun di CI (`apps/web/package.json`, `deploy.yml:31-36`).
- API: `app.test.ts`, `normalize.test.ts`, `replay.test.ts`, `live.test.ts`, `magma.test.ts` (login 1x/jam, jeda ≥ 3 s, 429/401, kuota 60/5000, tanpa rahasia di log). CI menjalankan `typecheck` dan `bun test` untuk API (`deploy.yml:37-42`).
- Tidak ada tes DOM, tes e2e, atau tes jaringan browser. Tidak ada tes untuk perilaku stale di UI.
- Smoke test CI: `/` harus 200, lalu `/api/status` harus memuat `"ok":true`. Mode `live` hanya memberi peringatan (`deploy.yml:151`), bukan kegagalan. URL dev di-hardcode (`deploy.yml:138`). Tidak memeriksa header, sumber data, atau CORS.
- Mesin lokal: tidak ada `playwright`, `puppeteer`, atau `lighthouse` di `node_modules` maupun global (npm) dan modul Python `playwright` tidak ada. Binary peramban ada di `~/.cache/ms-playwright`: `chromium-1194` tidak bisa jalan (kurang `libcups.so.2`); `chromium_headless_shell-1194` melapor Chromium 141.0.7390.37; `chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell` melapor Chrome for Testing 158.0.8127.18. Repo tidak memuat skrip CDP sebelumnya (hanya entri `.playwright-cli/` dan `output/` di `.gitignore`). Jadi "CDP yang dipakai sebelumnya" tidak punya jejak di repo.

### 3.7a Rollback yang sudah tersedia

- Tiap build mendorong dua tag: `dev`/`latest` dan `dev-<sha7>`/`prod-<sha7>` (`deploy.yml:66-73`, `:103-104`). Coolify diprovisikan memakai tag `dev` (`scripts/coolify/provision.mjs:59-65`). Backend `replay` ialah default image (`apps/api/Dockerfile:13` `DATA_MODE=replay`), jadi membalik `DATA_MODE` hanya butuh env, bukan build.

## 4. Matriks AC ke tes

Kolom "Ada" memuat tes yang sudah ada (bukti berkas:baris). "Baru" memuat tes yang dibuat di plan ini. Kode sandi berkas: `E2E` = `apps/web/e2e/*.e2e.ts` (baru, §5.4), `SM` = `scripts/smoke.sh` (baru), `QA` = `docs/qa-rilis.md` (baru, cek manual). Plan 01 §6 sudah memotong siklus pesan penuh dan sebagian P0 dari MVP. Untuk AC yang fiturnya dipotong, matriks mengikat pada apa yang sungguh ada, dan sisanya tertulis sebagai "di luar cakupan MVP" di `QA`, bukan dianggap lulus.

| AC | Yang dibuktikan | Ada | Baru (otomatis) | Manual (QA) |
| :-- | :-- | :-- | :-- | :-- |
| AC-01 | Level dan teks tidak berubah; tanpa duplikasi; stale tidak memicu peringatan; sintetis tak berlabel resmi | `normalize.test.ts:8`; `replay.test.ts:12,24`; `app.test.ts:36-38`; `live.test.ts:36` (coalescing) | E2E: level dan teks rekomendasi di UI sama dengan `volcano-status.json`/`var.json` di snapshot (KPI-01); E2E stale: tombol kirim nonaktif | Bandingkan satu gunung dengan magma.esdm.go.id (sumber resmi) saat rilis. Tidak ada penyimpanan laporan, jadi "tanpa duplikat" ditutup oleh coalescing |
| AC-02 | Toggle layer memperbarui legenda; tanpa geometri = "tidak tersedia"; popup menampilkan asal; peta tetap hidup bila satu layer gagal | Tidak ada | E2E: toggle WMS, cek legenda; blokir host WMS lewat `page.route` lalu pastikan halaman dan basemap tetap jalan | Visual abu-abu/hatch untuk poligon tidak diketahui |
| AC-03 | Sasaran tower, outage, stale diblokir, tulis tanpa otorisasi gagal, tanpa transport nyata | `cap.test.ts` (Test, Private, XSD, escaping, `reached+blind=total`) | API: POST/PUT/DELETE ke semua rute `/api/*` mengembalikan 404/405 (tidak ada rute tulis); E2E: selama alur demo tidak ada request non-GET ke luar origin; `check.sh`: pola `smtp\|sms\|cbc\|sendBeacon\|WebSocket` ditolak di `src` | Siklus DRAFT sampai EXPIRED dan persetujuan dua langkah dipotong di plan 01 §6; catat sebagai "di luar cakupan MVP" |
| AC-04 | 6.000 × 0,75 = 8.000; rasio nol ditolak; tumpang tindih tidak dihitung ganda; penindasan di API publik | Tidak ada | Unit: fungsi hitung rentang `r_min/r_base/r_max` bila ada di `src/lib` atau `mock/analysis` (ekstrak bila tertanam di komponen, lihat T-20); E2E: label rentang dan jendela waktu tampil di `/analisis/MER` | API tidak punya endpoint penduduk, semua sintetis (`About.tsx:42`). Penindasan sisi API tidak dapat diuji dan ditulis sebagai batas |
| AC-05 | Prioritas fasilitas, model dua faktor, tidak dinilai ≠ 0, filter konsisten | Tidak ada | Unit pada logika IPS bila di `src/lib`; E2E: jumlah baris setelah filter sama dengan angka ringkasan | Tinjau alasan skor di satu baris |
| AC-06 | Cocok, tidak cocok, tidak terverifikasi; XSS inert | `facts.test.ts` (Sesuai/Tidak sesuai/tidak terverifikasi, tolak "akan meletus", tolak HTML) | Hubungkan `facts.test.ts` ke skrip `test:facts` dan CI (T-3); E2E: kirim `<img src=x onerror=...>`, pastikan tidak ada elemen `img` baru dan tidak ada `dialog` | `outdated` dan `ambiguous` tidak ada di label saat ini (`verdictLabel`, `lib/compare.ts:3`). Dicatat sebagai batas, bukan lulus |
| AC-07 | Semua yes=100, semua no=0, unknown atau usang = tidak tersedia, peta = detail, ubah bukti memperbarui skor | `readiness.test.ts:24-65` (8 tes, sudah di CI `deploy.yml:34-36`) | E2E: ubah satu jawaban ke unknown, skor menjadi "tidak tersedia" (langkah demo 6); skor peta = skor detail | Tidak ada |
| AC-08 | Mematikan sel mengubah area tak terjangkau; rencana alternatif selalu tampil | `cap.test.ts:27-31` (coverage) | E2E: matikan satu BTS di `/sasaran/MER`, angka buta berubah; saran kanal alternatif tampil di cakupan tinggi; tidak ada request ke radio/SMS | Cetak (print preview) pesan berlabel DEMO |
| AC-09 | Baca tanpa login, keyboard, label teks selain warna, label demo vs live, panel hilang tak merusak halaman, tanpa kontrol tulis untuk anonim | Tidak ada | E2E: telusuri semua rute dengan Tab, axe-core (aturan WCAG 2 A/AA) per rute, `page.route` mengembalikan 500 untuk `/api/snapshot` dan halaman menampilkan galat dengan tombol coba lagi; peran publik tidak melihat tombol kirim | Pembaca layar satu rute; kontras mode gelap |
| AC-10 | Tanpa token/panggilan MAGMA di klien; login ≤ 1x/jam; polling ≥ 3 s; coalescing; mutasi tanpa otorisasi ditolak; audit terdokumentasi; tanpa jalur dispatch nyata | `magma.test.ts:26,41,56,69,77,89,100,117,125,137`; `live.test.ts:20,36,43,56,68`; `app.test.ts:72,84,92,110,123`; `check.sh:2`; `docs/audit-dependensi.txt` | E2E: rekam semua request browser; tidak ada host `vsi.esdm.go.id` selain jalur `/geohazard/map-layer/wms`, tidak ada header `Authorization`, tidak ada `/api/login` atau `/api/v2`; grep `dist/` untuk `APP_ID\|SECRET\|secret_key\|app_id=`; CI audit menggagalkan build pada temuan high/critical (T-12); pemindai rahasia pada riwayat (T-13) | Isi tabel hasil audit di QA |

### 4.1 Skrip demo (FSD §6) ke tes

| Langkah | Peragaan | Otomatis | Manual |
| :-- | :-- | :-- | :-- |
| 1 | Dashboard publik anonim, laporan resmi, banner simulasi | E2E `demo.e2e.ts`: `/` tanpa login, teks sumber "MAGMA Indonesia, PVMBG" atau label simulasi, disclaimer, waktu WIB; `SM` memeriksa header sumber | Tonton rekaman satu kali |
| 2 | Skenario sintetis, anomali saja tidak mengirim | E2E: buka `/pesan`, peran Operator demo, tidak ada request non-GET sebelum klik kirim | Tidak ada |
| 3 | Sasaran, kandidat BTS, pratinjau ponsel, setujui dan kirim sandbox | E2E: pilih BTS, kirim, riwayat `gr-sims` bertambah, XML bersatus `Test` dan `Private` | Unduh XML dan validasi (sudah ada di `cap.test.ts`) |
| 4 | Outage BTS, celah cakupan, saran relay, kualitas penduduk menurun | E2E: matikan BTS, angka buta naik, saran relay tampil | Narasi "bukan keberhasilan evakuasi" |
| 5 | Pembaruan informasional, rentang paparan, prioritas, peta kesiapan | E2E: `/publik` memuat rentang, daftar prioritas, peta kesiapan | Tidak ada |
| 6 | Satu jawaban kesiapan menjadi unknown | E2E: skor menjadi "tidak tersedia", bukan 0 | Tidak ada |
| 7 | Satu klaim cocok dan satu tidak terverifikasi | E2E: `/cek-fakta` dengan kalimat sesuai `facts.test.ts`; keluaran menampilkan sumber dan waktu | Tidak ada |
| 8 | Outage MAGMA, label stale, kirim ditolak | E2E (lapis UI): `page.route` mengubah header `X-Data-Freshness` menjadi `stale`; tombol kirim nonaktif dan pesan "ditolak" tampil. Bun test (lapis backend, T-6). Smoke lokal dua backend (T-7) | Peragaan hidup memakai tombol "Demo: buat data kedaluwarsa" |

## 5. Pekerjaan terinci

Estimasi dalam jam kerja satu orang. Ukuran: S ≤ 1 jam, M 1–3 jam. Setiap tugas memuat berkas yang disentuh dan cek penerimaannya.

### 5.1 Kesegaran, stale, dan galat

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| T-1 | Tetapkan kebijakan kesegaran satu tabel (usulan): `fresh` ≤ `CACHE_TTL_SEC`; `cache` hingga TTL; `stale` setelah gagal hingga `STALE_MAX_AGE_SEC` (usulan 7.200 detik, selaras ambang 120 menit di frontend `Data.tsx:58`, `client.ts:79`); lewat batas itu jatuh ke `replay` berlabel rekaman, bukan stale tanpa batas. Satu konstanta dibagi lewat `X-Data-Age`, frontend memakai nilai header. Tulis di README bagian Cache | `apps/api/src/config.ts:19,87`, `apps/api/src/sources/live.ts:46`, `apps/web/src/components/Data.tsx`, `client.ts`, README | 2 |
| T-2 | Format galat FSD: `{error:<kode stabil>, message:<teks aman>, requestId}` untuk 404, 429, 500 (kolom `error` tetap string agar kompatibel). Klien membaca `message` dan `requestId`, menampilkan request ID kecil di keadaan galat | `apps/api/src/app.ts:34-38`, `middleware/ratelimit.ts:34`, `apps/web/src/lib/api/client.ts:29`, `Shell.tsx:233`, `pages/Dashboard.tsx:48` | 2 |
| T-3 | Hubungkan `facts.test.ts` sebagai `test:facts`, tambahkan ke CI. Satukan ketiganya menjadi `test` | `apps/web/package.json`, `.github/workflows/deploy.yml:31-36` | 0,5 |
| T-4 | Mode stale backend untuk peragaan: env `SIMULATE_OUTAGE=1` berlaku hanya di `replay`/`mock`. Respons memakai data rekaman dengan `freshness=stale`, `fetchedAt` asli, `source` tetap, header `X-Data-Freshness: stale`, dan `/api/status` melaporkan `simulatedOutage:true`. Tidak ada kontrol runtime lewat HTTP. Default mati di image | `apps/api/src/config.ts`, `sources/replay.ts`, `sources/mock.ts`, `routes/status.ts`, `.env.example` | 2 |
| T-5 | Frontend membedakan "stale dari data rekaman" dengan stale live: perbaiki `origin()` agar `freshness=stale` bersama sumber MAGMA tetap tampil "Data rekaman, kedaluwarsa" dan tidak jadi `live` (`client.ts:46-52`). Label stale menyebut waktu terbit asli dan alasan | `apps/web/src/lib/api/client.ts`, `components/Data.tsx` | 1 |
| T-6 | Tes backend: kebijakan T-1 (cache → stale → replay pada TTL dan batas umur dengan jam palsu), `SIMULATE_OUTAGE`, dan bentuk galat T-2 | `apps/api/test/live.test.ts`, `app.test.ts` | 1,5 |
| T-7 | Tes konsistensi label: skrip `check.sh` diperluas: setiap berkas halaman yang menampilkan data snapshot memakai `DataCard` atau `Attribution`; larang `Date.now()` untuk label sumber; daftar putih halaman. Tambahkan cek E2E bahwa setiap `section`/kartu pada semua rute memuat teks "Sumber:" | `apps/web/scripts/check.sh`, `apps/web/e2e/labels.e2e.ts` | 1,5 |

### 5.2 Keamanan, privasi, lisensi

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| T-8 | Perbaiki header ganda di `/api/`: sembunyikan header keamanan dari hulu atau jangan meng-include snippet di blok itu; tambahkan HSTS ke `security-headers.conf`; `server_tokens off`. Verifikasi dengan `curl -sI` | `apps/web/deploy/nginx.conf.template:15-23`, `security-headers.conf` | 1 |
| T-9 | Rate limit lapis nginx untuk `/api/` (`limit_req_zone`, nilai selaras 120/menit backend) agar backend tak jadi satu-satunya pagar. Tes: 130 permintaan lokal, 429 muncul; bukan di produksi | `nginx.conf.template` | 1 |
| T-10 | CSP: dokumentasikan alasan `style-src 'unsafe-inline'` dan `img-src https:` (tile OSM, WMS) di README dan sempitkan `img-src` ke host yang dipakai (OSM, `vsi.esdm.go.id`) bila e2e menunjukkan daftar host lengkap. Uji laporan pelanggaran CSP di e2e (`page.on('console')` untuk "Refused to") | `security-headers.conf`, README | 1 |
| T-11 | Pemeriksaan klien tanpa rahasia lebih kuat: `check.sh` ditambah langkah `grep` atas `dist/` pasca-build untuk `app_id=`, `secret_key`, `Authorization`, `/api/v2`, `/api/login`; E2E menolak host dan header terlarang (AC-10) | `apps/web/scripts/check.sh`, `e2e/security.e2e.ts` | 1,5 |
| T-12 | Audit dependensi menggagalkan CI: jalankan sekali dari akar (satu `bun.lock`) dengan ambang high/critical, simpan artefak; periksa flag yang didukung `bun audit` 1.4.5 sebelum dipakai; hasil dicatat ke `docs/audit-dependensi.txt` memakai skrip, bukan salinan manual. Hapus `|| true`. Teks audit di `About.tsx:79-82` diganti tautan ke berkas yang dihasilkan build, bukan angka ketikan | `.github/workflows/deploy.yml:43-49`, `apps/web/src/pages/About.tsx`, `docs/audit-dependensi.txt` | 1,5 |
| T-13 | Pemindai rahasia pada kerja dan riwayat (gitleaks via kontainer atau pola `grep` bila kontainer tidak tersedia), dijalankan di CI dan sebelum rilis. Memeriksa `.env*`, `bruno/`, `docs/`, `apps/api/data/snapshots/` | `.github/workflows/deploy.yml`, `scripts/qa/secrets.sh` | 1 |
| T-14 | Uji privasi lokasi: E2E memberi izin geolokasi palsu, klik "terdekat", lalu menegaskan tidak ada request yang URL, header, atau badannya memuat lintang/bujur palsu, dan tidak ada request baru selain tile peta. Pastikan README memuat "lokasi hanya di perangkat" | `apps/web/e2e/privacy.e2e.ts`, README | 1 |
| T-15 | Lisensi dan atribusi: uji E2E atribusi OSM pada peta; `licenses.json` dihasilkan ulang saat build dan hitungan di Tentang sama dengan jumlah baris `THIRD-PARTY-NOTICES.txt`; samakan redaksi WMS di About dengan perilaku produksi; periksa tidak ada logo PVMBG/ESDM di `public/` dan `src/` (aturan §4) | `apps/web/src/pages/About.tsx:42-43`, `scripts/licenses.mjs`, `e2e/labels.e2e.ts` | 1 |

### 5.3 Aksesibilitas dan performa

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| T-16 | Tambah tautan "Lewati ke konten" dan landmark `main`; jalankan axe-core pada tiap rute (mode terang dan gelap), gagal pada pelanggaran `serious`/`critical`; perbaiki yang muncul. Estimasi perbaikan tergantung temuan | `apps/web/src/Shell.tsx`, `apps/web/e2e/a11y.e2e.ts` | 3 |
| T-17 | Anggaran performa: skrip `scripts/size-budget.mjs` mengukur ukuran gzip chunk awal (`index`, `react-dom`, rute pertama) dan total `dist/assets`, membandingkan dengan `size-budget.json`. Ambang awal diisi dari ukuran terukur saat T-17 dikerjakan ditambah margin 15% (usulan, bukan angka final). E2E mencatat `PerformanceNavigationTiming` dan LCP lewat `PerformanceObserver` di dua rute (`/`, `/peta`) dan hanya mencetak, tidak menggagalkan, sampai ada baseline 3 kali | `apps/web/scripts/size-budget.mjs`, `size-budget.json`, `apps/web/e2e/perf.e2e.ts` | 2 |

### 5.4 Infrastruktur e2e dan gerbang CI

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| T-18 | Pilihan alat (urutan preferensi): (a) `playwright-core` sebagai devDependency di `apps/web` dengan `executablePath` dari env `CHROME_PATH`, menjalankan tes lewat `bun test`; versi paket dipilih yang cocok dengan binary tersedia dan dicek di langkah awal; (b) bila (a) gagal dengan `chrome-headless-shell` 158, pakai CDP langsung: jalankan `chrome-headless-shell --remote-debugging-port` lalu klien WebSocket Bun, hanya untuk empat kemampuan yang dibutuhkan (navigasi, evaluasi, intercept request, klik). Catatan: ini perlu verifikasi nyata di mesin ini sebelum jam dikunci. Lisensi Apache-2.0 ditambahkan ke `licenses.json`; peramban tidak masuk repo | `apps/web/package.json`, `bun.lock`, `apps/web/e2e/harness.ts` | 2 |
| T-19 | Harness tanpa Docker: tambahkan proksi `/api` ke `vite preview` (`preview.proxy` di `vite.config.ts`) agar e2e memakai `bun src/index.ts` (replay) di `apps/api` dan `vite preview` hasil build `VITE_DATA_MODE=api`. Harness mengatur port acak, menunggu `/api/health`, dan mematikan proses. Perilaku default produksi tidak berubah | `apps/web/vite.config.ts`, `apps/web/e2e/harness.ts`, `package.json` skrip `test:e2e` | 2 |
| T-20 | Tulis spesifikasi e2e: `demo.e2e.ts` (langkah 1–8), `security.e2e.ts`, `privacy.e2e.ts`, `labels.e2e.ts`, `a11y.e2e.ts`, `perf.e2e.ts`, `states.e2e.ts` (galat 500, offline, WMS diblokir, stale) sesuai §4 | `apps/web/e2e/*.e2e.ts` | 4 |
| T-21 | Gerbang CI: tambahkan job `e2e` setelah `test`, sebelum `build`. Pemasangan binary peramban di runner di-cache; bila gagal, job menandai "dilewati dengan peringatan" hanya untuk `perf`, bukan untuk `security` dan `demo`. Gerbang wajib hijau: lint (`check.sh`), typecheck web dan API, `test:cap`, `test:readiness`, `test:facts`, `bun test` API, `test:e2e`, audit (T-12), pemindai rahasia (T-13), anggaran ukuran (T-17). Hapus kebergantungan `curl`/internet dari satu tes: `validate-cap.sh` mengunduh XSD dari OASIS saat jalan (`validate-cap.sh:5`), jadi unduhan dicek sha256 (sudah, baris 6), dan kegagalan jaringan dilaporkan sebagai peringatan terpisah | `.github/workflows/deploy.yml`, `apps/web/scripts/validate-cap.sh` | 2 |

### 5.5 QA rilis, smoke produksi, rollback

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| T-22 | `scripts/smoke.sh <url>` hanya memakai `curl`, satu permintaan per detik. Memeriksa: HTTP→HTTPS mengalihkan; `/` 200; `/?demo=1` 200; `/peta`, `/tentang` 200 (SPA fallback); `/THIRD-PARTY-NOTICES.txt` 200; header `/` (CSP, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS setelah T-8); header `/api/snapshot` tidak ganda; `/api/status` `ok:true`, `mode` sama dengan yang diharapkan (argumen, bawaan `replay`) dan gagal bila `live` tanpa `--allow-live`; `X-Data-Source` memuat "MAGMA Indonesia, PVMBG" atau label simulasi; `X-Data-Freshness` ∈ {mock, replay, live, cache, stale}; CORS dengan `Origin: https://evil.example` tanpa `access-control-allow-origin`; `/api/tidak-ada` JSON 404 dengan `requestId`; badan respons tidak memuat pola rahasia. Gunakan juga di CI menggantikan blok smoke `deploy.yml:136-157` (URL dari `vars`, bukan hardcode `deploy.yml:138`) | `scripts/smoke.sh`, `.github/workflows/deploy.yml` | 2 |
| T-23 | `docs/qa-rilis.md`: daftar periksa pra-rilis (§6), tabel hasil, templat catatan rilis, dan prosedur rollback (§7). Kosongkan kolom hasil di repo; isi per rilis di catatan rilis | `docs/qa-rilis.md` | 1,5 |
| T-24 | Latihan rollback sekali di lingkungan dev: pasang tag `dev-<sha>` lama di Coolify, jalankan `smoke.sh`, pulihkan. Catat waktu aktual dan langkah di `qa-rilis.md` | Coolify (panel), `docs/qa-rilis.md` | 1 |

### 5.6 Rekap jam

| Kelompok | Jam |
| :-- | --: |
| Kesegaran dan galat (T-1 sampai T-7) | 10,5 |
| Keamanan, privasi, lisensi (T-8 sampai T-15) | 9 |
| Aksesibilitas dan performa (T-16, T-17) | 5 |
| e2e dan CI (T-18 sampai T-21) | 10 |
| QA, smoke, rollback (T-22 sampai T-24) | 4,5 |
| **Total** | **39** |

Satu orang penuh waktu: sekitar lima hari kerja. Tidak termasuk perbaikan yang ditemukan axe di luar tebakan 3 jam, dan tidak termasuk percobaan ulang bila binary peramban tidak kompatibel (T-18).

## 6. Daftar periksa QA rilis

Jalankan berurutan di commit yang akan dirilis. Isi hasil di catatan rilis.

**A. Gerbang otomatis (CI hijau pada commit yang sama)**
- [ ] `check.sh`, typecheck web dan API, `test:cap`, `test:readiness`, `test:facts`, `bun test` API, `test:e2e`, audit, pemindai rahasia, anggaran ukuran.
- [ ] Artefak audit terlampir dan sama dengan `docs/audit-dependensi.txt`.

**B. Kepercayaan data (manual, 10 menit)**
- [ ] Beranda, Gunung Api, Peta, Pesan, Analisis, Kesiapan: tiap kartu data punya baris sumber dan waktu; tidak ada label "terkini" pada data rekaman.
- [ ] Status dan rekomendasi Merapi sama persis dengan sumber MAGMA; tidak ada kata prediksi.
- [ ] Footer memuat disclaimer "Aplikasi ini bukan kanal peringatan resmi PVMBG." dan tautan `magma.esdm.go.id`.
- [ ] Status stale diperagakan dan kirim sandbox ditolak; data pulih setelah tombol dipulihkan.
- [ ] Tidak ada logo PVMBG, Badan Geologi, atau ESDM.

**C. Keamanan dan privasi**
- [ ] `smoke.sh` lulus terhadap URL publik.
- [ ] Panel Coolify: backend tanpa `MAGMA_APP_ID`/`MAGMA_APP_SECRET` dan `DATA_MODE=replay` (kecuali keputusan eksplisit pemilik, dan hanya sebelum 14 Des 2026 07.00 WIB).
- [ ] Tab Network di peramban: tidak ada host MAGMA selain WMS publik, tidak ada `Authorization`.
- [ ] Tombol "terdekat" meminta izin, tidak mengirim koordinat.

**D. Lisensi dan dokumen**
- [ ] `/tentang` memuat atribusi OSM, daftar komponen, tautan pemberitahuan lisensi, dan catatan penggunaan AI.
- [ ] `LICENSE`, `docs/komponen-dan-lisensi.md`, `docs/penggunaan-ai.md`, `docs/dokumentasi.pdf` sesuai kode saat ini.

**E. Aksesibilitas dan performa**
- [ ] Tab melalui satu alur penuh tanpa tetikus; tautan lewati-konten berfungsi.
- [ ] Layar 360 px: tidak ada konten terpotong pada Beranda, Peta, Pesan.
- [ ] Ukuran muat sesuai `size-budget.json`; muat pertama di jaringan seluler yang dikendalikan tidak kosong lebih dari beberapa detik (ambang dicatat setelah baseline).

**F. Pasca-deploy (setelah §7 langkah 1)**
- [ ] `smoke.sh` lulus lagi; `/api/status` `cacheAgeSec` wajar; kontainer sehat di Coolify.

## 7. Rencana rollback

| Pemicu (usulan) | Tindakan | Waktu target |
| :-- | :-- | :-- |
| `smoke.sh` gagal setelah deploy, atau UI putih | Di Coolify, ubah tag image frontend dan backend ke `dev-<sha7>` build sehat sebelumnya, deploy ulang, jalankan `smoke.sh` | ≤ 10 menit |
| Backend sakit, frontend sehat | Ubah hanya tag backend; bila tetap gagal, bangun ulang frontend dengan `VITE_DATA_MODE=mock` (cadangan plan 05) agar halaman tetap bisa dipakai juri | ≤ 20 menit |
| Backend ada di `live` atau data tidak sesuai | Setel `DATA_MODE=replay`, hapus `MAGMA_APP_ID` dan `MAGMA_APP_SECRET` dari panel, redeploy tanpa build. Setelah 14 Des 07.00 WIB `live` tidak boleh dipakai | ≤ 5 menit |
| Kebocoran rahasia dicurigai | Putar kredensial di sisi MAGMA bila masih berlaku, kosongkan variabel di Coolify, lapor bila menyangkut celah (aturan: ≤ 1x24 jam), bersihkan riwayat hanya dengan persetujuan pemilik (plan 07) | segera |
| Regresi kode tanpa tag sehat | `git revert <sha>` pada cabang `dev`, push, tunggu CI dan deploy otomatis | ≤ 15 menit setelah CI |

Prasyarat: dua tag terakhir yang lulus smoke dicatat di catatan rilis. Image tidak dihapus dari registry sebelum rilis berikutnya lulus. Snapshot replay ikut dalam image backend (`apps/api/Dockerfile:19`), sehingga mengembalikan tag sekaligus mengembalikan data.

## 8. Kriteria selesai

1. Setiap AC-01 sampai AC-10 dan langkah demo 1–8 punya baris di §4 dengan tes yang berjalan, atau catatan "di luar cakupan MVP" yang jujur di `docs/qa-rilis.md`. Tidak ada sel kosong.
2. Stale dapat diperagakan pada backend (`SIMULATE_OUTAGE=1`) dan UI. Kirim sandbox ditolak di kedua lapis oleh tes otomatis.
3. Kebijakan TTL dan batas umur stale tertulis di satu tempat dan sama di backend dan frontend. Tidak ada respons stale tanpa batas umur.
4. 404, 429, dan 500 memakai bentuk galat yang sama dengan `requestId` dan `message`.
5. `curl -sI` pada `/` dan `/api/snapshot` tidak memuat header ganda dan `/` memuat HSTS.
6. CI gagal bila audit menemukan high/critical, pemindai rahasia menemukan sesuatu, e2e keamanan atau demo gagal, atau anggaran ukuran terlampaui.
7. `smoke.sh https://georeach.kafi.gg` lulus dengan `mode=replay`.
8. Latihan rollback sekali berhasil dan waktu aktualnya tercatat.
9. axe tidak melaporkan pelanggaran serious atau critical pada semua rute.

## 9. Risiko

| Risiko | Dampak | Mitigasi |
| :-- | :-- | :-- |
| Binary peramban lokal tidak kompatibel dengan `playwright-core` yang dipasang (hanya `chrome-headless-shell` 158 yang terbukti berjalan; `chromium-1194` gagal karena `libcups.so.2`) | e2e tertunda | Jalur cadangan CDP langsung di T-18; di CI pakai pemasangan resmi peramban pada runner |
| e2e tidak stabil (animasi `motion`, peta Leaflet, tile eksternal) | CI merah palsu | `reducedMotion` di konteks uji; blokir tile OSM dan WMS dengan `page.route` kecuali tes khusus; tanpa `sleep`, hanya tunggu kondisi |
| Mengubah nginx dan header menjatuhkan situs yang sedang dinilai | Juri melihat situs rusak | Kerjakan setelah pengumpulan; uji lewat image lokal; rollback §7 siap sebelum deploy |
| Menyempitkan CSP memblokir tile atau WMS | Peta kosong | Daftar host dari e2e; `Content-Security-Policy-Report-Only` dahulu |
| `SIMULATE_OUTAGE` terbawa ke produksi | Data rekaman berlabel stale di situs juri | Default mati, `smoke.sh` gagal bila `simulatedOutage:true` pada URL produksi |
| Ambang performa ditentukan tanpa baseline | Gerbang terlalu longgar atau terlalu ketat | Mulai mencetak saja, kunci setelah tiga ukuran |
| Fitur yang dipotong (siklus pesan penuh, penindasan sisi API, `outdated`/`ambiguous`) dikira lulus | Klaim berlebih di dokumentasi | Dicatat jelas sebagai batas di `qa-rilis.md` dan README |
| Kredensial MAGMA berakhir 14 Des 07.00 WIB | Jalur `live` tidak bisa diuji ulang | Uji `live` hanya dengan klien tiruan (`magma.test.ts`, `live.test.ts`); produksi tetap `replay` |
| Unduhan XSD CAP di `validate-cap.sh` bergantung pada situs OASIS | CI intermiten | Sudah dicek sha256; pertimbangkan menyimpan XSD di cache CI |
| Audit dengan ambang high/critical memblokir rilis karena temuan transitif | Rilis tertahan | Daftar pengecualian tertulis dengan alasan dan tanggal tinjau |

## 10. Garis potong

Potong dari bawah ke atas bila waktu atau energi habis. Tingkat "Wajib" tidak dipotong.

| Tingkat | Isi | Jam | Waktu |
| :-- | :-- | --: | :-- |
| Wajib (aman, tidak mengubah perilaku) | T-22 `smoke.sh` (dijalankan manual), T-23 `qa-rilis.md`, T-3 sambung `facts.test.ts`, T-12 audit mengganjal CI dan teks audit di About | 5,5 | Sebelum pengumpulan bila masih ada waktu; kalau tidak, segera setelahnya |
| Tingkat 2 (kepercayaan) | T-1, T-2, T-4, T-5, T-6, T-8 | 9,5 | Setelah pengumpulan, sebelum juri menilai bila memungkinkan; wajib uji lokal dan rollback siap |
| Tingkat 3 (bukti otomatis) | T-18 sampai T-21, T-7, T-11, T-13, T-14 | 15 | Hari-hari berikutnya |
| Tingkat 4 (polesan) | T-9, T-10, T-15, T-16, T-17, T-24 | 9 | Opsional |

Bila e2e tidak jadi dibuat, matriks §4 tetap berlaku dengan kolom "Manual" sebagai pengganti dan celahnya dinyatakan di `qa-rilis.md`. Tidak mengubah apa pun di produksi pada jam-jam terakhir tanpa rollback §7 yang sudah diuji.

## 11. Dependensi

- Plan 01, 03, 05 dan hasil deploy `replay` di `https://georeach.kafi.gg` (sudah menjawab 13 Des 2026).
- Plan 04/08 untuk bentuk UI final (label, Kesiapan); T-7 dan e2e mengikuti markup yang ada saat dikerjakan.
- Keputusan pemilik: mengubah `deploy.yml`, nginx, dan CSP di cabang `dev` (yang memicu deploy otomatis ke URL publik), serta menambah `playwright-core` ke `bun.lock`.
- Plan 07 untuk pembersihan riwayat: pemindai rahasia (T-13) dijalankan sebelum dan sesudahnya.
- Tidak ada ketergantungan pada kredensial MAGMA. Semua tes memakai `replay`, `mock`, atau klien tiruan.
