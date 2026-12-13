# 10 — Backend operator dan audit: autentikasi, API pesan sandbox, log audit

Status: Peta jalan, belum dikerjakan. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Melanjutkan [03](03-backend-api-tiga-mode.md). Dibuat 13 Des 2026 sekitar 21.10 WIB. Tenggat 23:59 WIB, jadi bagian 11 (garis potong) mengikat. Plan ini membuka kembali butir 01 §6.2 ("sandbox alerts dan auth, audit SQLite") yang sebelumnya dipotong. Konsumen: plan 09 (frontend pesan sandbox).

## 1. Tujuan

1. Peran **operator** dan **publik** ditegakkan di server, bukan di UI. Kata sandi demo dari env, tanpa kredensial di repo.
2. API siklus pesan sandbox: buat draf, setujui, kirim simulasi, batalkan, dengan idempotency key, validasi, kedaluwarsa, dan penolakan bukti basi.
3. Log audit append-only untuk semua mutasi sandbox dan login, dengan endpoint baca khusus operator.
4. Penyimpanan data yang tahan redeploy dan punya jalur migrasi.
5. Tidak ada pengiriman nyata ke operator seluler dan tidak ada panggilan MAGMA dari jalur ini.

Bukan tujuan: mendefinisikan ulang mesin status pesan (rujuk FSD FR-03 dan plan 09), geometri irisan sel (tetap di frontend, lihat bagian 5.4), akun pengguna publik, unggah berkas.

## 2. Rujukan FR dan AC

| Rujukan | Isi yang dipenuhi plan ini |
| :-- | :-- |
| FSD §1 | Publik hanya baca. Semua mutasi (kecuali evaluasi klaim tanpa status) butuh autentikasi. Tanpa unggah berkas. Operator melihat log simulasi. |
| FR-03 / AC-03 | Siklus hidup pesan, draf menyimpan digest tak berubah, `status=Test`, `scope=Private`, retry idempotency key mengembalikan hasil sama, `EXPIRED` tidak bisa dikirim, tulis tanpa otorisasi gagal, tidak ada transport nyata. |
| FR-10 / AC-10 | Rute operator terautentikasi, galat dengan kode stabil dan request ID, tanpa log rahasia, audit mutasi sandbox, mutasi tanpa otorisasi ditolak, tidak ada jalur dispatch nyata. |
| FSD §5 | Galat: kode stabil, pesan aman, request ID. Sukses hanya setelah API lokal mengonfirmasi. |
| FSD demo §6 langkah 8 | Dispatch berbasis bukti basi ditolak. |
| PRD §3.4, §7 | Tidak ada peran yang bisa mengaktifkan CBC nyata. Bukti basi memblokir dispatch. |
| Aturan §6 | HTTPS, validasi input, admin terautentikasi, `.env.example`, tanpa rahasia di repo. Kredensial aplikasi untuk juri diisi di wadah formulir pengumpulan (aturan §1, bagian Deployment). |

## 3. Kondisi sekarang (bukti)

| Fakta | Bukti |
| :-- | :-- |
| Backend hanya punya 3 rute GET: health, status, snapshot. Tidak ada auth, tulis, atau penyimpanan. | `apps/api/src/app.ts:30-33` |
| Urutan middleware: request ID, log (path tanpa query), header aman, CORS, rate limit global, rute. | `apps/api/src/app.ts:14-31` |
| Galat berbentuk `{error:'kode'}`; 500 menambah `requestId`. | `apps/api/src/app.ts:34-38` |
| CORS hanya GET dan OPTIONS, tanpa credentials, origin dari daftar tanpa wildcard. | `apps/api/src/middleware/security.ts:15-21`, `apps/api/src/config.ts:47` |
| Rate limit per IP, jendela tetap 60 detik, default 120/menit, IP publik paling kanan dari `X-Forwarded-For`. | `apps/api/src/middleware/ratelimit.ts:9-15`, `apps/api/src/config.ts:88` |
| Redaksi log: pola `Bearer ...` plus daftar rahasia dari `built.secrets()`. | `apps/api/src/log.ts:7-10`, `apps/api/src/index.ts:7-11` |
| Token MAGMA live disimpan berkas JSON mode 600 dengan tulis atomik di `/data`. Pola ini dipakai ulang untuk berkas DB. | `apps/api/src/magma/token-store.ts:22-37` |
| Dockerfile: `USER bun`, `/data` dibuat milik `bun` mode 700, `HEALTHCHECK`, hanya `types.ts` dan `mock/index.ts` web yang disalin. | `apps/api/Dockerfile:13-29` |
| Tidak ada penyimpanan persisten yang diprovisikan di Coolify. Skrip tidak membuat storage. Plan 05 baru menyebut volume `/data` untuk `live`. | `scripts/coolify/provision.mjs` (tanpa kata "storage"/"volume"), `plans/05-deploy-coolify-replay.md:26` |
| Backend juga terbuka langsung di `api-georeach.kafi.gg`, selain lewat proksi nginx frontend. | `scripts/coolify/provision.mjs:15` |
| Frontend memanggil `/api` same-origin lewat nginx; `X-Forwarded-For` ditambah nginx. Cookie karenanya same-origin. | `apps/web/deploy/nginx.conf.template:15-22`, `apps/web/src/lib/api/client.ts:12-18` |
| Aturan basi di klien: rekaman dan sintetis tidak dianggap basi, sumber lain basi bila `stale`/`unavailable` atau umur ≥ 120 menit. Server harus menegakkan aturan yang sama. | `apps/web/src/lib/api/client.ts:73-80` |
| Frontend sudah memvalidasi teks pesan (maks 360, filter karakter) dan membentuk CAP `Test`/`Private`. Server harus memvalidasi ulang. | `apps/web/src/lib/cap.ts:3-9`, `apps/web/src/lib/cap.ts:30-33` |
| Daftar sel simulasi (`MR-01`..`MR-04`) ada di fixture web; berkasnya tidak ikut image saat ini. | `apps/web/src/lib/api/mock/towers.ts:12-60`, `apps/api/Dockerfile:21-22` |
| Laporan membawa `noticenumber` dan `tanggal`; `Snapshot` punya `fetchedAt`, `source`, `freshness`. | `apps/web/src/lib/api/types.ts:14-22,46-56` |
| Tes yang ada: `bun test`, `app.request()` tanpa jaringan, uji rahasia di log dan respons. | `apps/api/test/app.test.ts:24-147`, `apps/api/test/helpers.ts` |
| Plan 09 belum ada di repo saat plan ini ditulis. | `ls plans` |

## 4. Keputusan

| # | Keputusan | Alasan |
| :-- | :-- | :-- |
| D1 | **Penyimpanan: SQLite berkas di volume `/data`** lewat `bun:sqlite` (bawaan Bun, tanpa dependensi baru). Alasan dan perbandingan di bagian 8. | Terpendek ke tenggat, satu replika sudah menjadi syarat plan 05. |
| D2 | Sesi: cookie `HttpOnly`, `Secure`, `SameSite=Strict`, token acak 256 bit, di DB hanya hash SHA-256. Bukan header bearer di `sessionStorage`. | Token tidak terbaca skrip (XSS). Frontend same-origin lewat nginx sehingga cookie langsung bekerja. |
| D3 | CSRF: cookie `SameSite=Strict` ditambah cek `Origin` terhadap `ALLOWED_ORIGINS` ditambah header `X-CSRF-Token` yang dikembalikan saat login. | Backend terbuka langsung di subdomain yang satu situs dengan frontend, jadi `SameSite` saja tidak cukup. |
| D4 | CORS tidak diubah: tetap GET/OPTIONS tanpa credentials. Mutasi hanya sah lewat origin sama (proksi nginx). | Tulis lintas origin tidak pernah dibuka. |
| D5 | Kata sandi: env `OPERATOR_PASSWORD` (min 12 karakter, divalidasi di `config.ts`), dibandingkan dengan `timingSafeEqual` atas digest SHA-256. Tanpa env ini fitur operator mati (503), publik tetap jalan. | Fail closed. Tidak ada kata sandi bawaan di repo. |
| D6 | Satu peran operator (demo). Tidak ada tabel pengguna. `actor` di audit = `operator` atau `system`. | FSD §1 hanya mendefinisikan satu peran operator demo. |
| D7 | Mesin status: tabel transisi mengikuti FSD FR-03 dan plan 09 **tanpa perubahan**. Server menaruhnya di satu modul `src/alerts/state.ts` dan tidak menambah status. Bila 09 berbeda dari FSD, FSD menang dan 09 diperbaiki. | Instruksi: tidak mendefinisikan ulang. |
| D8 | Audit: tabel hanya-tambah, trigger `BEFORE UPDATE/DELETE` menolak, rantai hash `prev_hash`→`hash` agar perubahan di luar aplikasi terdeteksi. | Trigger tidak melindungi dari pemegang berkas DB, rantai hash memberi bukti kerusakan. Dinyatakan jujur di README. |
| D9 | Percobaan mutasi tanpa sesi **tidak** ditulis ke audit (hanya log stdout). Hanya login gagal yang ditulis, dibatasi 60 baris/menit. | Mencegah penyerang anonim mengisi disk lewat audit. |
| D10 | Format galat tetap kompatibel: `{error:'<kode>', message:'<pesan aman>', requestId}`. | Tidak mematahkan `app.ts:34-38`, memenuhi FSD §5. |

## 5. Desain

### 5.1 Alur

```
browser (publik / operator)
   │ same-origin /api/*   (nginx frontend, proksi ke backend)
   ▼
Hono app
  requestId → log (path saja) → security headers → CORS(GET) → /api/health
     → rateLimit global (120/mnt/IP)
     → bodyLimit + cek Content-Type JSON (hanya POST)
     → /api/status, /api/snapshot            (publik, tetap)
     → /api/auth/*                           (login: limiter login)
     → requireOperator  [sesi cookie → peran]
         → requireCsrf  [Origin + X-CSRF-Token, hanya POST]
         → /api/alerts/*  → service (validasi, bukti, state, idempotensi) ─┐
         → /api/audit/*                                                    │
                                                                           ▼
                         SQLite /data/georeach.db (WAL):  alerts, idempotency_keys,
                         sessions, audit_log (hanya-tambah, rantai hash)
   Sumber bukti: source.getSnapshot() (cache yang sama; tidak ada panggilan baru ke MAGMA di mode mock/replay)
   Dispatch: fungsi murni lokal "virtual network", tanpa fetch keluar
```

### 5.2 Autentikasi dan peran

- Peran: `public` (tanpa cookie sah) dan `operator`.
- Login: bandingkan digest, buat sesi 8 jam (absolut), simpan `sha256(token)`, set cookie. Cookie `__Host-georeach_sid` di produksi (`Secure`, `Path=/`, tanpa `Domain`), `georeach_sid` bila `COOKIE_SECURE=false` untuk dev lokal. `HttpOnly`, `SameSite=Strict`.
- Respons login mengembalikan `csrfToken` (acak, hash-nya disimpan di sesi). Frontend menyimpannya di memori, bukan `localStorage`.
- Rate limit login: 5 gagal per 15 menit per IP, dan 20 gagal per 15 menit global. Lewat batas: 429 `login_locked` dengan `Retry-After`. Jeda tetap ±300 ms pada setiap percobaan gagal. Penghitung di memori (satu replika).
- Rate limit tulis: 30 permintaan POST/menit per sesi, di atas limiter global.
- Logout menghapus baris sesi dan cookie. Sesi kedaluwarsa dibersihkan malas saat dibaca.
- IP di audit disimpan sebagai `sha256(ip + AUDIT_SALT)` dipotong 16 heks. `AUDIT_SALT` dibuat acak sekali dan disimpan di tabel `meta`. Tidak ada IP mentah di DB.

### 5.3 Tabel endpoint

Semua respons JSON, `Cache-Control: no-store` untuk `/api/auth`, `/api/alerts`, `/api/audit`. Semua POST wajib `Content-Type: application/json`, selain itu 415. Kolom Auth: `P` publik, `O` operator (cookie), `O+C` operator plus CSRF (Origin dan `X-CSRF-Token`).

| Metode | Path | Auth | Request | Respons sukses | Galat (kode) |
| :-- | :-- | :-- | :-- | :-- | :-- |
| POST | `/api/auth/login` | P | `{password: string(1..128)}` | 200 `{role:'operator', csrfToken, expiresAt}` + `Set-Cookie` | 400 `invalid_body`, 401 `invalid_credentials`, 403 `forbidden_origin`, 415, 413, 429 `login_locked`/`rate_limited`, 503 `operator_disabled` |
| POST | `/api/auth/logout` | O+C | kosong | 204, cookie dihapus | 401 `unauthenticated`, 403 `csrf_failed` |
| GET | `/api/auth/me` | P | - | 200 `{role:'public'}` atau `{role:'operator', csrfToken, expiresAt}`; selalu menyertakan `operatorEnabled:boolean` | tidak ada (selalu 200) |
| POST | `/api/alerts` | O+C | header `Idempotency-Key` (8..64 `[\w-]`). Body `{volcanoCode, language:'id-ID'\|'en-US', text(1..360), targetCellIds:string[1..50], parentId?}` | 201 `{alert}` (status awal dari FSD FR-03). Retry kunci sama: 200 dengan `alert` yang sama dan header `Idempotent-Replay: true` | 400 `invalid_body`, 400 `idempotency_key_required`, 422 `invalid_text`, 422 `invalid_cells`, 422 `no_report` (tidak ada laporan untuk gunung itu), 422 `idempotency_key_reuse` (kunci sama, isi beda), 409 `stale_evidence`, 404 `parent_not_found`, 409 `parent_not_dispatched` |
| GET | `/api/alerts` | O | query `status?`, `limit?`(1..100, default 50), `cursor?` | 200 `{items:Alert[], nextCursor}` urut terbaru | 401, 400 `invalid_query` |
| GET | `/api/alerts/:id` | O | - | 200 `{alert, events:AuditEntry[]}` | 401, 404 `not_found` |
| POST | `/api/alerts/:id/approve` | O+C | `Idempotency-Key`, `{expectedVersion:int}` | 200 `{alert}` | 404, 409 `invalid_transition`, 409 `version_conflict`, 409 `expired`, 409 `stale_evidence`, 409 `report_superseded` |
| POST | `/api/alerts/:id/dispatch` | O+C | `Idempotency-Key`, `{expectedVersion:int, confirm:true, offlineCellIds?:string[]}` (subset `targetCellIds`) | 200 `{alert}` berisi `dispatchResult:{sent:string[], offline:string[]}` | 400 `confirm_required`, 404, 409 `invalid_transition`, 409 `version_conflict`, 409 `expired`, 409 `stale_evidence`, 409 `report_superseded`, 422 `invalid_cells` |
| POST | `/api/alerts/:id/cancel` | O+C | `Idempotency-Key`, `{expectedVersion:int, reason?:string(..200)}` | 200 `{alert}` (bila sebelumnya dikirim, `cancelKind:'simulated_cancel_message'`) | 404, 409 `invalid_transition`, 409 `version_conflict` |
| GET | `/api/audit` | O | `limit?`(1..200, default 100), `cursor?`(seq), `entityId?`, `action?` | 200 `{items:AuditEntry[], nextCursor}` urut `seq` turun | 401, 400 `invalid_query` |
| GET | `/api/audit/verify` | O | - | 200 `{ok:boolean, checked:int, brokenAtSeq?:int}` | 401 |
| POST | `/api/demo/stale` | O+C | `{on:boolean}` | 200 `{stale:boolean}`; hanya bila `DATA_MODE != live`; ditulis ke audit | 409 `not_available_in_live` |

Catatan:

- 401 `unauthenticated` untuk rute O tanpa sesi sah, 403 `csrf_failed` untuk Origin atau token salah. Publik tidak pernah mendapat data alert maupun audit.
- Bentuk `Alert` (nama status mengikuti FSD FR-03): `id, status, version, volcanoCode, language, text, textDigest, targetCellIds, targetDigest, report:{noticeNumber, date, source, freshness, fetchedAt}, capStatus:'Test', scope:'Private', recipient:'simulasi-lokal', createdAt, approvedAt, dispatchedAt, cancelledAt, expiresAt, parentId, dispatchResult, cancelKind`. Kontrak TypeScript ditaruh di `src/alerts/types.ts`; plan 09 menyalin tipe itu ke `apps/web/src/lib/api/` (bagian 10).
- `version` naik 1 pada setiap transisi. `expectedVersion` mencegah dua tab menimpa satu sama lain.
- Kedaluwarsa: `expiresAt = createdAt + ALERT_TTL_MIN` (default 60, nilai usulan, bukan dari dokumen). Kedaluwarsa dievaluasi malas pada setiap baca dan transisi untuk status sebelum kirim. Hasilnya status `EXPIRED`, entri audit `alert.expire` oleh `system`, dan transisi ditolak 409 `expired`.
- Bukti basi (`stale_evidence`): server memakai aturan klien (`client.ts:74-80`): `freshness` `stale` ditolak, `live`/`cache` dengan umur ≥ 120 menit ditolak, `mock`/`replay` dianggap tidak basi (rekaman sengaja bisa dipakai peragaan). Bendera `/api/demo/stale` memaksa basi. Dicek ulang di approve dan dispatch.
- `report_superseded`: `noticenumber` laporan gunung itu di snapshot sekarang berbeda dari yang tersimpan di draf. Revisi dibuat sebagai draf baru dengan `parentId` (FR-03: revisi menjadi draf bertaut). Hanya induk berstatus terkirim yang boleh dirujuk.
- Dispatch virtual: fungsi murni `virtualDispatch(targetCellIds, offlineCellIds)` mengembalikan `sent` dan `offline`. Tidak ada `fetch`, soket, atau modul transport. Kapan hasil menjadi `FAILED` mengikuti FR-03 dan 09; default server: `FAILED` bila `sent` kosong. Konfirmasi dengan 09 sebelum rilis.

### 5.4 Validasi

- Skema zod per rute, `.strict()` (field asing ditolak 400).
- `text`: aturan identik dengan `cap.ts:3-9` (tidak kosong, ≤ 360, tanpa karakter kontrol dan bidi). Disalin ke `src/alerts/validate.ts`, ditambah tes paritas yang mengimpor `validMessage` dari web hanya di berkas tes.
- `targetCellIds`: unik, harus anggota daftar sel simulasi (`towers.ts`). Salinan `towers.ts` dan `analysis.ts` ikut image (bagian 7). Irisan poligon tetap dihitung frontend; server tidak mengklaim menghitung ulang, dan README mencatatnya.
- `volcanoCode` harus ada di `snapshot.active`; laporan diambil dari `snapshot.reports` untuk gunung itu.
- Digest: `textDigest = sha256(language + '\n' + text)`, `targetDigest = sha256(sorted ids joined)`. Disimpan saat buat. Draf tidak bisa disunting (tidak ada rute edit): perubahan = draf baru.
- Ukuran: `bodyLimit` 8 KB untuk `/api/alerts*`, 1 KB untuk `/api/auth/*`, dan `maxRequestBodySize` 16 KB di `Bun.serve`.
- Idempotensi: tabel `idempotency_keys(route, key)` menyimpan `request_digest`, status, dan body respons. Kunci sama dan digest sama mengembalikan respons tersimpan tanpa efek ganda dan tanpa baris audit baru. Digest beda: 422. Kunci dibersihkan setelah 24 jam (malas). Kunci dipakai per rute dan per `:id`.
- Setiap transisi dan tulis idempotensi berada dalam satu transaksi SQLite.

### 5.5 Keamanan

| Area | Keputusan |
| :-- | :-- |
| Header | Tetap `security()` yang ada (`security.ts:5-13`). Tambah `Cache-Control: no-store` pada rute baru. |
| CORS | Tidak diubah (D4). Uji: preflight `POST` dari origin yang diizinkan tidak mendapat `Access-Control-Allow-Methods` berisi POST dan tidak ada `Allow-Credentials`. |
| CSRF | Cek `Origin` ∈ `ALLOWED_ORIGINS` (hilang atau asing: 403 `forbidden_origin`) lalu `X-CSRF-Token` dibandingkan hash sesi. Berlaku untuk semua POST kecuali `login` (yang hanya cek Origin). |
| Cookie | `HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`. Nama berawalan `__Host-` di produksi. |
| Log | Body tidak pernah dicatat. Tambahkan ke daftar rahasia redaksi: `OPERATOR_PASSWORD`, token sesi, token CSRF. Tambah pola redaksi untuk `Cookie`, `Set-Cookie`, dan `georeach_sid=...` di `log.ts`. Teks pesan tidak dicatat di log, hanya `id`. |
| Brute force | Limiter login (5.2) dan jeda tetap. Kata sandi tidak masuk audit. |
| Injeksi | Semua SQL berparameter. Tidak ada penggabungan string. |
| XSS | Respons JSON dengan CSP `default-src 'none'`. Frontend wajib merender `text` sebagai teks (rujuk 09). |
| Reuse token | Token sesi tidak pernah dikembalikan di body setelah login. `me` hanya mengembalikan `csrfToken`. |
| Tanpa jalur nyata | Tidak ada modul HTTP keluar di `src/alerts`. Tes statis: `grep` pada `src/alerts` tidak menemukan `fetch(`, `Bun.connect`, `node:net`, `node:http`. |

## 6. Skema data

DB: `DB_PATH` default `/data/georeach.db`. Pragma: `journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout=3000`, `synchronous=NORMAL`. Berkas dibuat mode 600 (pola `token-store.ts:35-36`). Migrasi bernomor di `src/db/migrations/001_init.sql`, dicatat di `schema_migrations`. Tipe sengaja portabel (`TEXT`, `INTEGER`, JSON sebagai `TEXT`) agar mudah dipindah.

```sql
CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);           -- audit_salt

CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,            -- sha256(token)
  csrf_hash TEXT NOT NULL,
  created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
  ip_hash TEXT NOT NULL
);

CREATE TABLE alerts (
  id TEXT PRIMARY KEY,                 -- uuid v7/ulid
  status TEXT NOT NULL,                -- nilai mengikuti FSD FR-03
  version INTEGER NOT NULL DEFAULT 1,
  volcano_code TEXT NOT NULL, language TEXT NOT NULL,
  text TEXT NOT NULL, text_digest TEXT NOT NULL,
  target_cell_ids TEXT NOT NULL,       -- json array
  target_digest TEXT NOT NULL,
  report_notice TEXT NOT NULL, report_date TEXT NOT NULL,
  source_label TEXT NOT NULL, source_freshness TEXT NOT NULL, source_fetched_at TEXT NOT NULL,
  cap_status TEXT NOT NULL DEFAULT 'Test' CHECK (cap_status = 'Test'),
  scope TEXT NOT NULL DEFAULT 'Private' CHECK (scope = 'Private'),
  parent_id TEXT REFERENCES alerts(id),
  created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
  approved_at TEXT, dispatched_at TEXT, cancelled_at TEXT,
  dispatch_result TEXT,                -- json {sent, offline}
  cancel_kind TEXT, cancel_reason TEXT
);
CREATE INDEX alerts_status_created ON alerts(status, created_at DESC);

CREATE TABLE idempotency_keys (
  route TEXT NOT NULL, key TEXT NOT NULL,
  request_digest TEXT NOT NULL,
  response_status INTEGER NOT NULL, response_body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (route, key)
);

CREATE TABLE audit_log (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  actor TEXT NOT NULL,                 -- 'operator' | 'system'
  action TEXT NOT NULL,                -- auth.login, auth.login_failed, auth.logout,
                                       -- alert.create, alert.approve, alert.dispatch,
                                       -- alert.cancel, alert.expire, alert.reject, demo.stale
  entity_type TEXT, entity_id TEXT,
  entity_version INTEGER,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok','rejected','error')),
  code TEXT,                           -- kode galat bila bukan ok
  request_id TEXT, ip_hash TEXT,
  detail TEXT,                         -- json kecil: digest, report notice, jumlah sel; tanpa teks pesan, tanpa rahasia
  prev_hash TEXT NOT NULL, hash TEXT NOT NULL
);
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'audit append-only'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'audit append-only'); END;
```

- `hash = sha256(prev_hash + canonicalJson({ts, actor, action, entity_type, entity_id, entity_version, outcome, code, request_id, detail}))`. `prev_hash` baris pertama = 64 nol. Hash tidak memuat `seq` agar bisa diimpor ke DB lain.
- Siapa = `actor` (+ `ip_hash`), apa = `action` + `entity`, kapan = `ts` (UTC ISO), versi = `entity_version`, hasil = `outcome` + `code`.
- Penolakan transisi yang berasal dari operator sah (409/422) ditulis sebagai `alert.reject` dengan `code`. Penolakan 401/403 tanpa sesi tidak ditulis (D9).
- Penulisan audit dan perubahan `alerts` dalam transaksi yang sama, jadi tidak ada mutasi tanpa jejak.
- Kebijakan retensi: tidak ada penghapusan otomatis. `alerts` dan `audit_log` kecil; sesi dan kunci idempotensi dibersihkan malas.

## 7. Pekerjaan terinci

Angka jam adalah estimasi untuk satu pelaksana, termasuk tes tahap itu. Seluruhnya di `apps/api/**` kecuali dicatat lain (kepemilikan jalur 03 per 01 §5). Jalankan setelah 03 selesai agar tidak konflik di `app.ts` dan `config.ts`.

### Tahap A: fondasi data, audit, autentikasi (1:30)

| # | Pekerjaan | Berkas |
| :-- | :-- | :-- |
| A1 | Config: `OPERATOR_PASSWORD` (min 12), `DB_PATH`, `ALERT_TTL_MIN`, `COOKIE_SECURE`, `LOGIN_MAX_FAILS`. Fitur operator mati dengan peringatan bila kata sandi kosong atau DB tak bisa dibuka (publik tetap hidup). | `src/config.ts` |
| A2 | Modul DB: buka berkas, pragma, chmod 600, jalankan migrasi bernomor, antarmuka `Store` tipis. | `src/db/open.ts`, `src/db/migrate.ts`, `src/db/migrations/001_init.sql` |
| A3 | Audit: `appendAudit(tx, entry)` dengan rantai hash, `listAudit`, `verifyChain`. | `src/audit/log.ts` |
| A4 | Sesi dan login: pembuat token, hash, cookie, limiter login, jeda tetap, `requireOperator`, `requireCsrf`, `originCheck`. | `src/auth/session.ts`, `src/auth/limiter.ts`, `src/middleware/auth.ts` |
| A5 | Rute `/api/auth/login|logout|me`, `/api/audit`, `/api/audit/verify`. Pasang di `createApp` setelah rate limit global; tambah `bodyLimit`, cek Content-Type, galat berformat D10. | `src/routes/auth.ts`, `src/routes/audit.ts`, `src/app.ts` |
| A6 | Log: pola redaksi cookie, tambahan rahasia (kata sandi, token sesi, CSRF) lewat `secrets()`. | `src/log.ts`, `src/index.ts` |
| A7 | `Bun.serve({ maxRequestBodySize: 16384 })`. Buka DB di `index.ts`, tutup saat SIGTERM. | `src/index.ts` |
| A8 | Tes tahap A (bagian 9.1 dan 9.2). | `test/auth.test.ts`, `test/audit.test.ts` |

### Tahap B: API pesan sandbox (1:45)

| # | Pekerjaan | Berkas |
| :-- | :-- | :-- |
| B1 | Tipe dan tabel transisi dari FSD FR-03 (satu sumber, tanpa status baru). | `src/alerts/types.ts`, `src/alerts/state.ts` |
| B2 | Validasi zod, `validMessage` salinan, digest, daftar sel simulasi. | `src/alerts/validate.ts`, `src/alerts/cells.ts` |
| B3 | Evaluasi bukti: ambil snapshot lewat `source.getSnapshot()`, hitung basi (aturan 5.3), bendera demo, cek `noticenumber`. | `src/alerts/evidence.ts` |
| B4 | Idempotensi: pembungkus transaksi `withIdempotency(route, key, digest, fn)`. | `src/alerts/idempotency.ts` |
| B5 | Layanan: `create`, `approve`, `dispatch`, `cancel`, `expireIfDue`, `virtualDispatch`; setiap langkah menulis audit dalam transaksi. | `src/alerts/service.ts`, `src/alerts/dispatch.ts` |
| B6 | Rute `/api/alerts*` dan `/api/demo/stale`. | `src/routes/alerts.ts`, `src/routes/demo.ts`, `src/app.ts` |
| B7 | Tes tahap B (9.3 sampai 9.5). | `test/alerts.test.ts`, `test/alerts-idempotency.test.ts`, `test/alerts-evidence.test.ts` |

### Tahap C: keamanan, Docker, Coolify, dokumen (0:45)

| # | Pekerjaan | Berkas |
| :-- | :-- | :-- |
| C1 | Dockerfile: `ENV DB_PATH=/data/georeach.db`; `COPY` tambahan `apps/web/src/lib/api/mock/towers.ts` dan `analysis.ts` (keduanya hanya mengimpor `../types` dan satu sama lain, terverifikasi); `/data` tetap `bun:bun` 700. Bangun dan jalankan dengan volume bernama. | `apps/api/Dockerfile` |
| C2 | `.env.example`: `OPERATOR_PASSWORD=` kosong, `DB_PATH`, `ALERT_TTL_MIN`, `COOKIE_SECURE`. Tanpa nilai nyata. | `apps/api/.env.example` |
| C3 | `/api/status` menambah `operator:{enabled:boolean}` (tanpa rahasia). | `src/routes/status.ts` |
| C4 | Coolify (pemilik atau agen utama, di luar `apps/api`): tambah Persistent Storage ke service `georeach-backend-dev` dengan tujuan `/data`; set env `OPERATOR_PASSWORD` di panel (bukan repo), `DB_PATH`; pastikan `replicas=1`. Perbarui `scripts/coolify/provision.mjs` bila API Coolify mendukung pembuatan storage, bila tidak catat langkah manual di plan 05. | panel Coolify, `scripts/coolify/provision.mjs` (jalur 05) |
| C5 | README `apps/api`: bagian operator, audit, aturan "tidak ada transport nyata", batasan (trigger tidak menghalangi pemegang berkas, irisan sel dihitung di frontend). | `apps/api/README.md` |
| C6 | CI: tidak ada langkah baru selain yang sudah di plan 05 (`typecheck`, `bun test`, `bun audit`). Tambah smoke: `/api/auth/me` mengembalikan `role:'public'`. | `.github/workflows/deploy.yml` (jalur 05) |

### Tahap D: kontrak dan integrasi dengan 09 (0:45)

| # | Pekerjaan |
| :-- | :-- |
| D1 | Sinkronkan nama status dan transisi dengan 09 dan FSD FR-03. Satu rapat tulis: daftar status di `state.ts` harus sama persis dengan yang dipakai 09. |
| D2 | Tulis `docs`-ringan di README `apps/api` untuk kontrak (tabel 5.3 diringkas). Berkas `bruno/` tidak wajib. |
| D3 | Uji tangan lewat `docker run` dan `curl`: skenario 11.3. |
| D4 | Uji dari frontend nyata di Coolify: login, buat, setujui, kirim, batalkan, lihat audit. |

Total penuh: 4:45. Versi garis potong (bagian 11): sekitar 3:00.

## 8. Penyimpanan: SQLite di volume vs database baru di Voyager (Coolify)

| Kriteria | SQLite berkas `/data` (`bun:sqlite`) | Database baru di Coolify milik pemilik (mis. PostgreSQL) |
| :-- | :-- | :-- |
| Dependensi baru | Nol (modul bawaan Bun 1.4.5) | Driver Postgres, plus string koneksi sebagai rahasia |
| Setup | Satu storage persisten di service backend. Pola berkas sudah dipakai `token-store.ts`. | Buat resource DB, jaringan antar-service, kredensial, SSL, kebijakan akses |
| Tes | `:memory:` atau berkas sementara, tanpa layanan luar. Cocok dengan `bun test` yang ada. | Perlu DB hidup di CI atau tiruan; tes lebih lambat dan rapuh |
| Replika | Hanya 1 (sudah syarat plan 05 butir 5) | Banyak replika dimungkinkan |
| Konkurensi tulis | WAL, satu penulis. Cukup untuk demo satu operator. | Penuh |
| Backup | Salin berkas memakai `VACUUM INTO` atau salin saat idle | `pg_dump`, backup terjadwal bila dikonfigurasi |
| Risiko tenggat | Rendah. Satu risiko: storage persisten belum diprovisikan (bagian 3) | Menengah: kegagalan kredensial atau jaringan baru pada jam terakhir, tanpa jaring pengaman |
| Penilaian lomba | Tidak menambah komponen proprietary | Sama (Postgres open source), tetapi menambah komponen runtime untuk dicatat lisensinya |
| Bila volume hilang | Operator mati (503) atau data baru; publik tetap hidup | Bergantung konektivitas DB |

**Rekomendasi tegas: SQLite berkas di volume `/data`.** Alasan: nol dependensi, nol kegagalan jaringan baru, tes cepat, dan satu replika memang sudah menjadi syarat deploy. Kebutuhan data ini kecil (draf, log audit, sesi) dan satu penulis.

Jalur migrasi ke database Voyager kelak:

1. Semua akses data lewat modul `src/db` dan antarmuka `Store`. Tidak ada SQL di rute.
2. Skema memakai tipe portabel dan migrasi bernomor. Port ke Postgres: `TEXT`→`text`/`jsonb`, `AUTOINCREMENT`→`bigserial`, trigger append-only ditulis ulang dengan `RAISE EXCEPTION`.
3. Tambah adapter `Store` Postgres, dipilih oleh `DATABASE_URL` (variabel dicadangkan, **tidak** diimplementasikan sekarang).
4. Pindahkan data: ekspor `alerts` dan `audit_log` ke JSONL (`bun scripts/export-db.ts`, usulan, tidak dikerjakan sekarang), impor ke Postgres. Karena hash audit tidak memuat `seq`, `verifyChain` tetap valid setelah impor.
5. Sesi dan kunci idempotensi tidak dimigrasi (sementara).
6. Setelah `verifyChain` lulus di DB baru, matikan volume lama dan hapus.

## 9. Tes (`bun test`, tanpa jaringan)

Pola mengikuti `app.test.ts`: `createApp(...).request(...)` dengan DB `:memory:` dan jam palsu (`helpers.ts`). Tambah helper `loginAs(app)` yang mengembalikan cookie dan `csrfToken`.

### 9.1 Autentikasi dan sesi

- Tanpa `OPERATOR_PASSWORD`: login 503 `operator_disabled`, `me` 200 `role:'public'`, rute publik normal.
- Kata sandi salah 401; benar 200 dengan `Set-Cookie` mengandung `HttpOnly`, `Secure`, `SameSite=Strict`, dan body tidak memuat token sesi.
- Perbandingan memakai `timingSafeEqual` (uji unit pada fungsi pembanding, termasuk panjang berbeda).
- Limiter: gagal ke-6 dari IP sama 429 `login_locked` dengan `Retry-After`; IP lain tidak terkunci sampai batas global; jendela bergeser dengan jam palsu.
- Sesi kedaluwarsa (8 jam) ditolak 401; logout menghapus sesi.
- CSRF: POST tanpa `Origin`, `Origin` asing, atau `X-CSRF-Token` salah: 403.
- CORS: preflight POST dari origin diizinkan tidak mengizinkan POST dan tidak ada `Allow-Credentials`.
- Body > 8 KB: 413; `Content-Type` bukan JSON: 415; field asing: 400.

### 9.2 Audit

- Setiap mutasi sukses menambah tepat satu baris dengan `actor`, `action`, `entity_id`, `entity_version`, `outcome`, `ts`.
- `UPDATE` dan `DELETE` langsung lewat SQL gagal (trigger).
- `verifyChain` lulus; ubah satu baris dengan menonaktifkan trigger di tes, `verifyChain` melaporkan `brokenAtSeq` yang benar.
- Login gagal tercatat tanpa kata sandi; mutasi tanpa sesi tidak menambah baris.
- `GET /api/audit` 401 bagi publik, 200 bagi operator, urut turun, `cursor` bekerja.

### 9.3 Siklus pesan

- Tabel transisi dari `state.ts` diuji penuh terhadap daftar transisi sah FSD FR-03 (uji berbasis tabel: setiap pasangan status/aksi yang tidak sah memberi 409 `invalid_transition`).
- Draf menyimpan `textDigest`, `targetDigest`, dan data laporan; tidak ada rute untuk menyunting draf.
- `capStatus='Test'` dan `scope='Private'` tak bisa diubah (constraint `CHECK`; uji insert langsung gagal).
- Kedaluwarsa: setelah `ALERT_TTL_MIN` (jam palsu) approve dan dispatch memberi 409 `expired`, status `EXPIRED`, entri `alert.expire` oleh `system`.
- `expectedVersion` basi: 409 `version_conflict`.
- `offlineCellIds`: sel luar `targetCellIds` ditolak 422; sel offline tetap dalam target dan masuk `offline`, tidak masuk `sent`.
- Batal setelah terkirim menyetel `cancelKind='simulated_cancel_message'`.
- Revisi: draf dengan `parentId` terkirim sah, induk belum terkirim 409.

### 9.4 Idempotensi

- Kunci sama dan isi sama pada create, approve, dispatch, cancel: respons sama, `Idempotent-Replay: true`, jumlah baris `alerts` dan `audit_log` tidak bertambah.
- Kunci sama, isi beda: 422 `idempotency_key_reuse`.
- Tanpa kunci: 400 `idempotency_key_required`.
- Dua permintaan dispatch berurutan dengan kunci berbeda: yang kedua 409 `invalid_transition` (tidak ada dispatch ganda).

### 9.5 Bukti basi dan laporan

- `freshness=stale` atau live/cache berumur 121 menit: create, approve, dispatch 409 `stale_evidence` (jam palsu).
- `replay` dan `mock` tidak basi; `/api/demo/stale {on:true}` membuatnya basi, dan 409 `not_available_in_live` di mode live.
- `noticenumber` berubah antara create dan dispatch: 409 `report_superseded`.
- Gunung tanpa laporan: 422 `no_report`.

### 9.6 Rahasia dan jalur nyata

- Uji gaya `app.test.ts:123-146`: setelah login, buat, kirim: log, respons, dan header tidak memuat kata sandi, token sesi, CSRF token, atau `OPERATOR_PASSWORD`.
- Uji statis: tidak ada `fetch(`, `Bun.connect`, `node:net`, `node:http`, `node:https` di `src/alerts` dan `src/db`.
- Mode `mock` dan `replay`: tidak ada panggilan jaringan (klien tiruan tidak dipanggil).
- Paritas: `validMessage` api = `validMessage` web pada korpus kasus (kosong, 360/361 karakter, kontrol, bidi).

## 10. Kontrak ke frontend (plan 09)

- 09 memakai API ini dan **tidak** mendefinisikan ulang status atau transisi. Sumber nama status: FSD FR-03 (dan 09 bila selaras). Server hanya menegakkan; UI hanya menampilkan `status` yang dikembalikan.
- Alur UI: `GET /api/auth/me` saat muat; bila `operator`, simpan `csrfToken` di memori. Setiap POST mengirim `credentials` default (same-origin), header `X-CSRF-Token`, `Idempotency-Key` baru per aksi pengguna dan dipakai ulang bila mencoba lagi atas aksi yang sama.
- Setelah 401 saat sesi hidup: kembali ke layar login. Setelah 409 `version_conflict`: muat ulang `GET /api/alerts/:id`.
- Sukses hanya ditampilkan setelah respons 2xx (FSD §5).
- Tipe TypeScript dari `src/alerts/types.ts` disalin ke `apps/web/src/lib/api/` oleh 09 (milik jalur 04/09, kontrak hanya bertambah field opsional per 01 §4). `client.ts:28` hanya menyebut `/snapshot`; 09 menambah fungsi untuk rute baru dengan pembatasan same-origin yang sama (`client.ts:12-18`).
- Mode `mock` frontend (tanpa backend): 09 mempertahankan simulasi lokal; login operator server hanya aktif pada `VITE_DATA_MODE=api`. UI harus menampilkan "Mode simulasi lokal, tidak tercatat di audit server" pada mode `mock`.
- Bila `operatorEnabled=false` atau 503: UI memperlihatkan konsol operator sebagai tidak tersedia, tidak menyamar berhasil.
- Kode galat stabil di tabel 5.3 menjadi pemetaan teks UI.

## 11. Kriteria selesai, risiko, garis potong

### 11.1 Kriteria selesai (dapat diuji)

1. `bun run --cwd apps/api typecheck`, `bun test` (semua tes 9.1 sampai 9.6) dan `bun audit` hijau.
2. Tanpa `OPERATOR_PASSWORD`: `curl -X POST /api/auth/login` memberi 503 dan `/api/snapshot` tetap 200.
3. `docker run -v georeach-data:/data -e OPERATOR_PASSWORD=... -p 3000:3000 georeach-api` berjalan sebagai `bun`; berkas `/data/georeach.db` mode 600; setelah `docker restart`, draf dan audit masih ada.
4. Skenario `curl` (dengan `Origin` dan `X-CSRF-Token`): login → create (201) → create ulang kunci sama (200, `Idempotent-Replay`) → approve → dispatch → dispatch ulang kunci sama (respons sama) → cancel; `GET /api/audit` memuat tepat 5 baris `alert.*` plus `auth.login`; `GET /api/audit/verify` `{ok:true}`.
5. Tanpa cookie atau tanpa `X-CSRF-Token`: semua POST alerts memberi 401 atau 403; publik tidak bisa membaca `/api/alerts` dan `/api/audit`.
6. Dispatch saat `/api/demo/stale` aktif: 409 `stale_evidence`.
7. `grep -rniE "OPERATOR_PASSWORD=.+|sid=" ` pada log kontainer setelah skenario 4: kosong. `git grep` tidak menemukan kata sandi atau token di repo.
8. Tidak ada kode transport nyata (uji statis 9.6 lulus).
9. Frontend produksi Coolify (HTTPS) menyelesaikan alur operator lewat 09 dan `/api/status` melaporkan `operator.enabled:true` tanpa rahasia.

### 11.2 Estimasi jam

| Tahap | Jam |
| :-- | :-- |
| A fondasi, audit, auth | 1:30 |
| B API pesan sandbox | 1:45 |
| C Docker, env, Coolify, README | 0:45 |
| D kontrak dan integrasi | 0:45 |
| **Penuh** | **4:45** |
| **Versi potong (11.4, level 1)** | **± 3:00** |

Sisa waktu saat plan ini ditulis sekitar 2 jam 50 menit sampai 23:59, dan frontend 09 serta deploy ikut memakai jendela itu. Jadi hanya level potong 1 atau 2 realistis. Estimasi mengasumsikan pelaksana sudah mengenal Hono dan `bun:sqlite`; tahap B adalah yang paling rawan melar.

### 11.3 Risiko

| Risiko | Dampak | Mitigasi |
| :-- | :-- | :-- |
| Volume `/data` tidak terpasang atau tidak bisa ditulis user `bun` (bind mount milik root) | Operator mati, data hilang saat redeploy | Pakai volume bernama; fitur operator degradasi 503 dengan `storage_unavailable`; uji `docker run -v` di C1 |
| Cookie `Secure` di balik proksi | Cookie tidak terset di HTTP biasa | Produksi memang HTTPS (aturan §6); `COOKIE_SECURE=false` hanya untuk lokal |
| `X-Forwarded-For` salah, IP limiter keliru | Terkunci bersama atau tidak terkunci | Batas global 20 gagal/15 menit tetap berlaku; `clientIp` sudah dites (`ratelimit.ts:9-15`) |
| Jam terakhir: perubahan skema setelah ada data | Migrasi gagal di Coolify | Migrasi bernomor idempoten; DB hanya berisi data demo, boleh dihapus |
| Perbedaan nama status 09 vs FSD | Frontend dan server tak sinkron | Butir D1 tahap D; FSD menang |
| Mode `live`: `getSnapshot()` bisa memicu fetch ke MAGMA saat cache kedaluwarsa | Kuota terpakai oleh aksi operator | Pakai cache yang sama (TTL, coalescing, kuota di `live.ts`); mode `replay` default tidak memanggil MAGMA; uji 9.6 |
| Trigger append-only dianggap bukti mutlak | Klaim berlebihan | README jujur: hanya mendeteksi lewat rantai hash, bukan mencegah pemegang berkas |
| Pengunjung publik menekan `/api/auth/login` terus | Beban dan kunci | Limiter global dan login, jeda tetap, 503 saat dimatikan |
| Sesi dalam DB bertambah bila banyak login | Disk | Maks satu sesi per login, TTL 8 jam, bersih malas; login dibatasi |

### 11.4 Garis potong (potong dari atas bila waktu habis)

Level 1 (target ± 3:00, dipertahankan bila tersisa ≥ 2:00 untuk A+B+C):
- Buang `/api/audit/verify` (rantai hash tetap dihitung, diuji sebagai fungsi), `/api/demo/stale` (tes stale memakai jam/fixture), sweeper (kedaluwarsa tetap malas), paginasi `cursor` (hanya `limit`), `parentId` dan revisi bertaut, rate limit tulis per sesi.
- Tahap D dipadatkan menjadi uji `curl` saja.

Level 2 (tersisa < 2:00):
- Hanya: DB + audit + login/logout/me, `POST /api/alerts`, `approve`, `dispatch`, `cancel` dengan idempotency, bukti basi lewat `freshness`, kedaluwarsa malas. `GET /api/alerts` dan `GET /api/audit` tanpa filter. Tes inti 9.1, 9.2, 9.4 dan bagian 9.3.

Level 3 (tersisa < 1:00 atau frontend 09 tidak sempat):
- Tidak dikerjakan. Operator tetap simulasi lokal di frontend (mode `mock`), README mencatat jujur bahwa autentikasi server dan audit adalah peta jalan. Rute operator tidak boleh setengah jadi di produksi: bila belum lulus tes keamanan 9.1, jangan di-deploy dan `OPERATOR_PASSWORD` tidak diset.

Tidak pernah dipotong: cek `Origin`+CSRF, cookie `HttpOnly`, kata sandi dari env tanpa nilai bawaan, validasi dan batas ukuran body, idempotency key, `Test`/`Private`, tidak ada transport nyata, penyaringan log, audit append-only untuk mutasi.

## 12. Dependensi

| Dependensi | Keterangan |
| :-- | :-- |
| Plan 03 | Harus selesai dulu (`app.ts`, `config.ts`, `Dockerfile`, tes dasar). |
| FSD FR-03, FR-10 | Sumber mesin status dan galat. |
| Plan 09 | Konsumen. Rujukan nama status. Menyalin tipe `Alert`. Belum ada saat plan ini ditulis. |
| Plan 05 | Storage persisten `/data`, `replicas=1`, env Coolify, smoke test. |
| Plan 08 | Tidak bergantung (GeoReadiness terpisah dari sandbox, FSD §4). |
| Pemilik | Menentukan nilai `OPERATOR_PASSWORD` di panel Coolify dan membagikannya ke juri lewat wadah kredensial formulir pengumpulan. Tidak lewat repo, chat, atau commit. |
| Bun 1.4.5 | `bun:sqlite` dan `bodyLimit` dari `hono/body-limit` (versi Hono ^4.10, verifikasi saat memasang). |

Aturan bersama 01 §4 tetap berlaku: komentar sedikit dan huruf kecil, commit oleh `kafi` tanpa atribusi AI, tidak ada rahasia di repo, tidak mengaktifkan `live` tanpa persetujuan pemilik.
