# 09 — GeoAlert: siklus pesan penuh (FR-03)

Status: Tahap A selesai 13 Des 2026 malam (siklus pesan di browser, `alert.test.ts` 20 tes lulus). Tahap B belum dikerjakan, butuh backend (plan 10). Induk: [01](01-mvp-final-replay-dan-kerapian.md). Plan ini membawa GeoAlert dari "satu tombol simulasi" ke siklus FR-03: DRAFT, APPROVED, DISPATCHED (sandbox), CANCELLED, EXPIRED, ditambah FAILED. Dua tahap: **A** frontend saja dengan `localStorage`, **B** pindah ke API backend.

Catatan jadwal: plan 01 bagian 6 butir 1 memotong "siklus pesan penuh DRAFT→EXPIRED dengan persetujuan dua langkah" dari malam tenggat 13 Des 2026. Plan ini hanya dikerjakan bila ada sisa waktu setelah 04 dan 08, atau sebagai pekerjaan lanjutan. Bila tidak sempat, README mencatatnya sebagai peta jalan (sesuai 01).

## 1. Tujuan

1. Pesan sandbox punya status yang tersimpan dan bergerak hanya lewat transisi yang sah.
2. Persetujuan dan pengiriman simulasi adalah dua tindakan terpisah. Peran Publik tidak bisa menulis.
3. Draf menyimpan versi laporan, versi geometri, dan digest pesan. Perubahan apa pun setelah persetujuan tidak lolos diam-diam.
4. Pratinjau menampilkan sel kandidat (dihitung dari irisan, bukan label tetap), sasaran, estimasi bila ada, sumber, instruksi asli, mode, dan waktu kedaluwarsa.
5. Kirim ulang dengan kunci idempotensi yang sama mengembalikan hasil yang sama. Bukti stale menolak persetujuan dan pengiriman.
6. Jalur peringatan tidak menunggu analitik: estimasi penduduk, kesiapan, dan GeoShield tidak pernah menjadi syarat transisi.
7. Tidak ada pengiriman nyata. Semua muatan CAP tetap `status=Test`, `scope=Private`, penerima lokal.

## 2. Rujukan

| Sumber | Isi yang dipakai |
| :-- | :-- |
| FSD FR-03 | kandidat sel, draf tidak berubah, siklus, idempotensi, Test/Private, AC-03 |
| FSD bagian 1 | aktor: Publik (baca), Operator (pratinjau, setujui, kirim, ubah, batalkan), tulis butuh otorisasi |
| FSD UC-02 langkah 3 sampai 7 | draf diblokir bila geometri atau instruksi hilang; setujui lalu konfirmasi kirim terpisah; analitik tidak memblokir |
| FSD bagian 4 (matriks) | estimasi penduduk tidak pernah prasyarat kirim; GeoVerify tidak mengubah status alert |
| FSD bagian 5 | stempel TEST, konfirmasi tulis, sukses hanya setelah API lokal mengonfirmasi, kode galat stabil |
| FSD bagian 6, langkah 3 dan 8 | demo setujui lalu kirim sandbox; kirim ditolak saat bukti stale |
| FR-10, AC-10 | mutasi tanpa otorisasi ditolak; tidak ada jalur kirim nyata; audit mutasi sandbox |
| PRD PR-03, bagian risiko | "blokir kirim berdasarkan bukti stale"; tanpa akses CBC nyata |
| penyesuaian D3 | status CAP `Test`, `Private` (kode sudah demikian, lihat bagian 3) |
| penyesuaian D6 | tambah status dan persetujuan dua langkah di UI sandbox |
| penyesuaian D7 | peran lewat toggle demo lokal; login nyata di luar plan ini (milik 10) |
| 01 K7, K8 | label simulasi, sumber sintetis tidak boleh berlabel MAGMA |
| 01 bagian 4 | tanpa kredensial di repo; kontrak `types.ts` hanya bertambah field opsional; komentar sedikit dan huruf kecil |

## 3. Kondisi sekarang (bukti)

| Temuan | Bukti |
| :-- | :-- |
| Tidak ada status. Satu tombol "Simulasikan siaran" membuka `AlertDialog` lalu `simulate()` menambah satu baris riwayat dan memutar animasi. | `apps/web/src/pages/Messages.tsx:299-321`, `:149-161` |
| Tidak ada persetujuan. Tombol aktif bila `valid` dan tidak `stale`. | `Messages.tsx:301` |
| Riwayat hanya `{time, cells, people}` di `localStorage['gr-sims']`, maksimum 10. Tidak menyimpan teks, versi laporan, atau status. | `Messages.tsx:46-64`, `:157` |
| Draf teks hanya `useState`, hilang saat muat ulang. Tidak ada digest. | `Messages.tsx:127-136` |
| Laporan sumber diambil langsung dari snapshot saat render (`quote`), tanpa versi. Bila data menyegar, teks sumber berubah tanpa jejak. | `Messages.tsx:139` |
| Peran: toggle `sessionStorage['gr-role']`; Publik hanya melihat `Empty`. Tidak ada pemeriksaan peran di logika tulis. | `Messages.tsx:76-114` |
| Stale: `isStale()` mengembalikan `false` untuk data `synthetic` dan `recorded`, jadi penolakan hanya muncul lewat tombol demo `setStaleDemo`. Kondisi stale bukan bagian dari data draf. | `apps/web/src/lib/api/client.ts:74-80`, `:61-72`; `Messages.tsx:122-123`, `:334-350` |
| Kandidat sel bukan hasil irisan. `Tower.zone` adalah string tetap ("Dalam zona", "Menjangkau zona"); pilihan BTS memakai `defaultIds` dan `coverage(ids)` menjumlahkan `people`. | `apps/web/src/lib/api/mock/towers.ts:1-48`, `:52-60` |
| Menara tidak punya status online/offline, jadi skenario outage dan "tetap sasaran tapi tidak terkirim" belum ada. Footprint selalu berpusat di titik menara (`pos`, `radius`). | `towers.ts:3-11` |
| Zona sasaran sintetis: lingkaran `center`, `radius = 5` km. Saya hitung jarak haversine dari `center` ke `pos` tiap menara: MR-01 2,78; MR-02 3,53; MR-03 3,38; MR-04 5,21 km. Angka itu cocok dengan `km` di fixture, dan keempat footprint beririsan dengan zona. MR-04 berpusat di luar zona tetapi footprint-nya beririsan (kasus pertama AC-03). | `apps/web/src/lib/api/mock/analysis.ts:2-3`, `towers.ts` |
| Kasus "menara di dalam zona tapi footprint tidak beririsan" tidak bisa muncul dengan footprint melingkar berpusat di menara. Perlu footprint yang boleh bergeser dari titik menara. | turunan dari dua baris di atas |
| `coverage()` menjumlahkan penduduk per menara tanpa deduplikasi tumpang tindih, padahal FSD FR-03/FR-04 mensyaratkan dedup. | `towers.ts:52-60` |
| CAP: `Test`, `Private`, `msgType` selalu `Alert`, area `circle` sintetis; belum ada `msgType=Cancel` atau `references` untuk pembatalan. | `apps/web/src/lib/cap.ts:25-28`, `:21-47` |
| Pemilihan BTS disimpan di `sessionStorage['gr-targets']`. | `apps/web/src/lib/useTargets.ts:5-14` |
| Pola yang bisa dipakai ulang: penyimpan eksternal dengan `useSyncExternalStore` (`setStaleDemo`/`useStaleDemo`); tes Bun murni di `apps/web/scripts/*.test.ts`; `Grid`, `DataCard`, `AlertDialog`, `Badge`, `SimulationBadge`. | `client.ts:61-72`; `apps/web/scripts/cap.test.ts`; `components/Grid.tsx`, `components/Data.tsx:235` |
| Lint melarang `<select>`, `type="date"`, dan pemanggilan `confirm(`/`alert(`. Jangan menamai fungsi `alert(`. Setiap halaman wajib memuat `DataCard`. | `apps/web/scripts/check.sh:2-5` |
| Backend hanya `GET`: CORS `allowMethods: ['GET','OPTIONS']`, rute hanya `health`, `status`, `snapshot`. Tidak ada auth, penyimpanan, atau rute tulis. | `apps/api/src/middleware/security.ts:15-20`, `apps/api/src/app.ts:25-31` |
| Backend sudah mengimpor tipe dari web, jadi berkas murni di `apps/web/src/lib` bisa dipakai bersama. | `apps/api/src/types.ts:1` |
| Plan 10 belum ada di `plans/` saat plan ini ditulis. Nama endpoint di tahap B adalah usulan yang harus disamakan dengan 10. | `ls plans/` |

## 4. Mesin status

Keadaan: `DRAFT`, `APPROVED`, `DISPATCHED`, `FAILED`, `CANCELLED`, `EXPIRED`. Akhir: `FAILED`, `CANCELLED`, `EXPIRED`. `DISPATCHED` hanya bisa menuju `CANCELLED` atau `EXPIRED`.

### 4.1 Tabel transisi

| # | Dari | Aksi | Ke | Siapa | Guard (gagal mengembalikan kode) |
| :-- | :-- | :-- | :-- | :-- | :-- |
| T1 | (baru) | `create` | DRAFT | Operator | G-ROLE; G-REPORT; G-GEOM; G-MSG; G-CAND; draf menyimpan snapshot bukti. Stale tidak memblokir pembuatan draf, hanya persetujuan dan kirim. |
| T2 | DRAFT | `edit` | DRAFT | Operator | G-ROLE; G-NOTEXP; G-MSG. Teks berubah, digest dihitung ulang, `version` naik. |
| T3 | DRAFT | `approve` | APPROVED | Operator | G-ROLE; G-NOTEXP; G-FRESH; G-SAMEREPORT; G-DIGEST. Mencatat `approvedBy`, `approvedAt`. |
| T4 | APPROVED | `dispatch` | DISPATCHED | Operator | G-ROLE; G-NOTEXP; G-FRESH; G-SAMEREPORT; G-DIGEST; G-IDEM; G-ONLINE (minimal satu kandidat online). Hasil per sel disimpan. |
| T5 | APPROVED | `dispatch` | FAILED | Operator | Semua kandidat offline, atau adapter sandbox melempar galat. Alasan disimpan. Bukan kesalahan guard, jadi tercatat sebagai status. |
| T6 | DRAFT, APPROVED | `cancel` | CANCELLED | Operator | G-ROLE; G-IDEM. Tidak ada pesan pembatalan karena belum pernah terkirim. |
| T7 | DISPATCHED | `cancel` | CANCELLED | Operator | G-ROLE; G-IDEM. Membentuk pesan pembatalan simulasi (`msgType=Cancel`, `references` ke pesan awal), tetap Test/Private. Tidak diblokir stale, supaya pembatalan selalu bisa dilakukan. |
| T8 | DRAFT, APPROVED, DISPATCHED | (waktu) | EXPIRED | Sistem | `now >= expiresAt`. Dievaluasi malas saat dibaca dan sebelum tiap aksi. Setelah itu tidak bisa disetujui, dikirim, atau dibatalkan. |
| T9 | DISPATCHED | `revise` | DRAFT baru (`revisionOf` = id lama) | Operator | G-ROLE; G-IDEM. Rekaman lama tidak berubah. Pesan lama tetap DISPATCHED sampai dibatalkan atau kedaluwarsa. |
| T10 | APPROVED | `revise` | DRAFT baru (`revisionOf`) | Operator | Sama dengan T9. APPROVED tidak bisa diedit, karena digest yang disetujui harus tetap. |

Aksi lain pada status yang tidak terdaftar mengembalikan `INVALID_TRANSITION`.

Asumsi yang harus dikonfirmasi pemilik (FSD tidak tegas):
- T8 untuk DISPATCHED: FSD hanya menyebut "expired records become EXPIRED and cannot dispatch". Plan ini memperlakukan pesan terkirim yang melewati masa berlaku sebagai EXPIRED. Alternatif: tetap DISPATCHED dengan penanda "masa berlaku habis". Pilih satu sebelum menulis tes T8.
- Nilai kedaluwarsa bawaan 60 menit adalah usulan, bukan angka dari PRD/FSD. Simpan sebagai konstanta `draftTtlMin` dan tampilkan nilainya di UI.

### 4.2 Guard

| Kode | Arti |
| :-- | :-- |
| G-ROLE | `actor.role === 'operator'`. Publik gagal dengan `FORBIDDEN`. Di tahap A ini pemeriksaan di mesin, bukan hanya di UI. |
| G-REPORT | laporan Merapi ada dan `rekomendasi` tidak kosong; bila tidak, `REPORT_MISSING`. |
| G-GEOM | zona sasaran ada dan pilihan BTS tidak kosong; bila tidak, `GEOMETRY_MISSING`. Geometri tidak dikarang. |
| G-MSG | `validMessage(text)` dari `cap.ts` untuk bahasa aktif; bila tidak, `INVALID_MESSAGE`. |
| G-CAND | minimal satu kandidat hasil irisan; bila tidak, `NO_CANDIDATE`. |
| G-NOTEXP | `now < expiresAt`; bila tidak, rekaman menjadi EXPIRED dan aksi mengembalikan `EXPIRED`. |
| G-FRESH | bukti tidak stale menurut `isStale(data, staleDemo)` pada saat aksi; bila tidak, `STALE_EVIDENCE`. Dievaluasi ulang pada tiap aksi, bukan hanya saat draf dibuat. |
| G-SAMEREPORT | `reportVersion` data saat ini sama dengan milik draf; bila tidak, `EVIDENCE_CHANGED` dan operator diminta membuat revisi. |
| G-DIGEST | digest yang dihitung ulang dari isi draf sama dengan digest tersimpan; bila tidak, `DIGEST_MISMATCH`. |
| G-IDEM | kunci idempotensi wajib. Kunci yang sudah dipakai untuk aksi dan rekaman yang sama mengembalikan hasil lama tanpa efek samping. Kunci yang sama untuk rekaman atau aksi berbeda ditolak `IDEMPOTENCY_CONFLICT`. |
| G-ONLINE | minimal satu kandidat `online`; bila tidak, T5 (FAILED). |

Aturan independensi (tujuan 6): mesin tidak mengimpor `analysis`, `readiness`, `useTargets.reached`, atau apa pun dari GeoShield. Estimasi (`estimate`) adalah field opsional yang diisi pemanggil dan tidak dibaca guard mana pun.

Pemisahan peran, dua tingkat:
1. **Wajib (FSD):** Publik tidak bisa menulis; setujui dan kirim adalah dua tindakan, dua dialog, dua catatan audit terpisah.
2. **Usulan, bisa dipotong:** `approvedBy` harus berbeda dari `createdBy`. Di demo tanpa login nyata, ini berarti pilihan identitas demo "Operator A/B" di samping toggle peran. FSD tidak mensyaratkannya, jadi jangan dinyatakan sebagai kewajiban. Bila dipotong, kolom `createdBy`/`approvedBy` tetap diisi dengan identitas demo untuk jejak audit.

## 5. Model data (TypeScript)

Berkas `apps/web/src/lib/alert/types.ts`. Tanpa DOM, `localStorage`, atau `fetch`, supaya mesin yang sama dapat diimpor backend (pola `apps/api/src/types.ts:1`).

```ts
export type AlertStatus = 'DRAFT' | 'APPROVED' | 'DISPATCHED' | 'FAILED' | 'CANCELLED' | 'EXPIRED'
export type Role = 'operator' | 'publik'
export type Actor = { role: Role; id: string } // id demo, bukan akun nyata
export type Lang = 'id-ID' | 'en-US'

export type Footprint = { center: [number, number]; radiusKm: number } // default center = pos
export type CellInput = { id: string; pos: [number, number]; footprint: Footprint; online: boolean; people?: number }
export type TargetZone = { center: [number, number]; radiusKm: number; version: string } // sintetis

export type Candidate = {
  cellId: string
  relation: 'dalam_zona' | 'menjangkau_zona' // dihitung, bukan label tetap
  online: boolean
}
export type CellResult = { cellId: string; outcome: 'simulated_sent' | 'offline_not_sent' }

export type Evidence = {
  origin: 'synthetic' | 'recorded' | 'live'
  sourceLabel: string      // sourceName[origin]
  fetchedAt: string
  updatedAt: string
  freshness?: string
  noticenumber?: string
  tanggal?: string
  level: number
  levelLabel: string
  rekomendasi: string      // salinan teks asli, tidak diterjemahkan
}

export type AlertRecord = {
  id: string
  revision: number               // naik pada edit DRAFT
  revisionOf?: string
  status: AlertStatus
  mode: 'sandbox'                // tetap; tidak ada mode lain
  cap: { status: 'Test'; scope: 'Private' }
  texts: Record<Lang, string>
  digest: string                 // sha-256 hex atas isi kanonik
  reportVersion: string          // noticenumber|tanggal|hash rekomendasi
  geometryVersion: string        // TargetZone.version + id BTS terpilih
  evidence: Evidence
  candidates: Candidate[]
  estimate: { reached: number; blind: number; label: string } | null // opsional, tidak pernah guard
  createdAt: string; createdBy: string
  expiresAt: string
  approvedAt?: string; approvedBy?: string
  dispatchKey?: string; dispatchedAt?: string; results?: CellResult[]
  failReason?: string
  cancelKey?: string; cancelledAt?: string; cancelCap?: { msgType: 'Cancel'; references: string }
}

export type AlertEvent = { // jejak audit mutasi (FR-10)
  at: string; actor: string; action: 'create'|'edit'|'approve'|'dispatch'|'cancel'|'revise'|'expire'
  alertId: string; from: AlertStatus | null; to: AlertStatus; key?: string; code?: string
}

export type AlertState = { v: 1; items: AlertRecord[]; keys: Record<string, string>; events: AlertEvent[] }
// keys: `${alertId}:${action}:${key}` -> hasil serial; dipakai G-IDEM

export type ErrorCode =
  | 'FORBIDDEN' | 'REPORT_MISSING' | 'GEOMETRY_MISSING' | 'INVALID_MESSAGE' | 'NO_CANDIDATE'
  | 'EXPIRED' | 'STALE_EVIDENCE' | 'EVIDENCE_CHANGED' | 'DIGEST_MISMATCH'
  | 'IDEMPOTENCY_CONFLICT' | 'INVALID_TRANSITION' | 'NOT_FOUND'
export type Result<T> = { ok: true; value: T; replayed: boolean } | { ok: false; code: ErrorCode; message: string }
```

Catatan desain:
- Mesin murni: `apply(state, command, ctx) => { state, result }` dengan `ctx = { now, actor, staleNow, currentReportVersion, digestOf }`. Waktu, kestaleness, dan digest masuk sebagai argumen, jadi tes tidak butuh jam atau jaringan.
- Digest memakai `crypto.subtle.digest('SHA-256')` (async, tersedia di Bun dan di browser pada HTTPS/localhost). Dihitung di luar mesin lalu dioper lewat `ctx`. Risikonya ada di bagian 9.
- `reportVersion` = `noticenumber|tanggal|` + 12 karakter pertama hash `rekomendasi`. Snapshot tidak punya id laporan lain, sesuai `types.ts` (`Report`).

## 6. Pekerjaan

### Tahap A: frontend saja, `localStorage` (60 sampai 90 menit)

Tidak menyentuh `apps/api`. Berlaku untuk mode `mock` dan `api` (analisis tetap sintetis di kedua mode, lihat komentar `client.ts:8`).

| # | Pekerjaan | Berkas | Menit |
| :-- | :-- | :-- | :-- |
| A1 | Tipe dan mesin murni: tabel transisi 4.1, guard 4.2, kode galat, idempotensi, audit. | **baru** `apps/web/src/lib/alert/types.ts`, `apps/web/src/lib/alert/engine.ts` | 25 |
| A2 | Irisan footprint dan zona (jarak haversine, `jarak < r1 + r2 - eps`, sentuhan batas dikecualikan), `candidatesOf(cells, zone)`. Tambah `online` dan `footprint` opsional di `Tower`, tambah `zoneVersion = 'sintetis-1'`. Pembantu `reportVersion()` dan `digestOf()`. | **baru** `apps/web/src/lib/alert/geo.ts`, `apps/web/src/lib/alert/digest.ts`; ubah `apps/web/src/lib/api/mock/towers.ts` | 15 |
| A3 | Penyimpan eksternal `useSyncExternalStore` ke `localStorage['gr-alerts-v1']` (maks 20 rekaman, 200 event, validasi saat baca, JSON rusak diabaikan, event `storage` untuk antar tab). Status outage menara disimpan di `gr-cells-off`. | **baru** `apps/web/src/lib/alert/store.ts` | 10 |
| A4 | CAP: parameter `msgType` (`Alert`/`Cancel`) dan `references` opsional; default tidak berubah. Tetap `Test`/`Private`. | ubah `apps/web/src/lib/cap.ts` | 5 |
| A5 | UI langkah 3 menjadi draf berstatus: badge status, tombol per status, daftar pesan, audit. Pemakaian `useTargets` dan `isStale` tetap. Hapus `gr-sims`. | ubah `apps/web/src/pages/Messages.tsx` | 25 |
| A6 | Tes dan skrip: `test:alert` dan penyertaan di CI. Jalankan `lint`, `typecheck`, `test:cap`. | **baru** `apps/web/scripts/alert.test.ts`; ubah `apps/web/package.json`, `.github/workflows/*.yml` (satu langkah, izin 05) | 10 |

Total sekitar 90 menit bila tidak ada kejutan. Garis potong ada di bagian 12.

Aturan implementasi tahap A:
- Mesin tidak membaca `localStorage`, `Date.now()`, atau `fetch`. Hanya `store.ts` dan `Messages.tsx` yang menyentuh lingkungan.
- Tombol aksi dikunci (`disabled`) selama aksi berjalan, dan kunci idempotensi dibuat sekali per aksi per rekaman (`crypto.randomUUID()` saat pembuatan APPROVED untuk `dispatchKey`, saat klik pertama untuk `cancelKey`). Klik ganda atau muat ulang tidak membuat pengiriman kedua.
- Kedaluwarsa dievaluasi saat render dan pada interval 30 detik (`setInterval` di komponen), bukan lewat timer yang hilang saat tab ditutup.
- Hitungan `estimate` dibungkus agar bila gagal menjadi `null`; transisi tetap jalan.
- Komentar kode sedikit, huruf kecil.

### Tahap B: migrasi ke API backend

Prasyarat: plan 10 mendefinisikan auth, peran, dan penyimpanan. Plan ini **tidak** mendefinisikan ulang auth. Bagian ini hanya memakai apa yang dijanjikan 10 dan menandai yang belum diketahui.

Usulan permukaan API (sesuaikan nama dan bentuk ke 10; semua di bawah `/api/alerts`, semua tulis butuh operator terautentikasi, baca daftar juga):

| Metode dan path | Fungsi |
| :-- | :-- |
| `POST /api/alerts` | T1, header `Idempotency-Key` wajib |
| `PATCH /api/alerts/:id` | T2 |
| `POST /api/alerts/:id/approve` | T3 |
| `POST /api/alerts/:id/dispatch` | T4/T5, `Idempotency-Key` wajib |
| `POST /api/alerts/:id/cancel` | T6/T7, `Idempotency-Key` wajib |
| `POST /api/alerts/:id/revise` | T9/T10 |
| `GET /api/alerts`, `GET /api/alerts/:id` | baca; EXPIRED dihitung di server saat dibaca |
| `GET /api/alerts/:id/events` | jejak audit |

| # | Pekerjaan | Berkas | Jam |
| :-- | :-- | :-- | :-- |
| B1 | Pindahkan mesin murni ke impor bersama. Server menjadi satu-satunya pihak yang menentukan `now`, kestaleness (dari `source.status()` dan `freshness` sumber), dan `reportVersion` dari snapshot server. Klien tidak lagi dipercaya soal stale. | ubah `apps/api/src/types.ts` (re-ekspor), **baru** `apps/api/src/alerts/engine.ts` (pembungkus tipis atas `apps/web/src/lib/alert/engine.ts`) | 0,5 |
| B2 | Penyimpanan sesuai 10 (01 bagian 6 butir 2 menyebut audit SQLite). Antarmuka `AlertRepo` dengan implementasi memori untuk tes dan implementasi persisten dari 10. Satu transaksi per transisi, kunci idempotensi unik per `(alertId, action, key)`. | **baru** `apps/api/src/alerts/repo.ts` | 1 |
| B3 | Rute dan validasi zod (panjang teks, bahasa, kunci). Kode galat stabil dan `requestId` pada tubuh galat, sesuai FSD bagian 5. Middleware auth dari 10. | **baru** `apps/api/src/routes/alerts.ts`; ubah `apps/api/src/app.ts` | 1 |
| B4 | CORS mengizinkan `POST`/`PATCH` dan header `Idempotency-Key`, `Authorization` sesuai 10; bila frontend satu origin lewat proksi, tidak perlu. Rate limit lebih ketat pada rute tulis. Jangan melonggarkan CSP. | ubah `apps/api/src/middleware/security.ts` | 0,25 |
| B5 | Frontend: antarmuka `AlertStore` dengan dua implementasi (`localStorage` dan `fetch`). Pakai `proxy()` dari `client.ts`. Sukses hanya ditampilkan setelah respons server. Mode `mock` tetap memakai `localStorage`. | **baru** `apps/web/src/lib/alert/remoteStore.ts`; ubah `apps/web/src/lib/alert/store.ts`, `apps/web/src/lib/api/client.ts` | 1 |
| B6 | Tes API (`bun test`): seluruh skenario AC-03 lewat HTTP, termasuk 401/403 dan idempotensi ulang. Pemindai "tidak ada transport keluar" pada `apps/api/src/alerts`. | **baru** `apps/api/test/alerts.test.ts` | 0,75 |
| B7 | Kontrak: tambah tipe respons ke `apps/web/src/lib/api/types.ts` hanya sebagai field/tipe baru (aturan 01). Dokumentasi endpoint dan koleksi Bruno. | ubah `apps/web/src/lib/api/types.ts`; `bruno/**`; `README.md`/`docs/**` (izin 06) | 0,5 |

Total sekitar 5 jam, jangan dijanjikan kurang dari itu sebelum 10 selesai. Pertanyaan terbuka untuk 10:
1. Bagaimana klien menyatakan "demo stale" ke server? Usul: header `X-Demo-Stale: 1` hanya diterima bila `DATA_MODE != live`. Tanpa ini, tombol demo stale (FSD demo langkah 8) tidak bisa menguji penolakan server.
2. Apakah ada dua identitas operator yang berbeda (untuk usulan `approvedBy != createdBy`)?
3. Format peran pada token (klaim), dan apakah `GET /api/alerts` terbuka untuk Publik (FR-09 "public alert panel" hanya memakai konten sumber, bukan draf).
4. Lokasi penyimpanan persisten dan pembatasan umur data (privasi: pesan sandbox tidak memuat data pribadi).

## 7. Perilaku UI per status

Pola komponen yang ada saja: `Heading`, `DataCard`, `Button`, `AlertDialog`, `Badge`, `Grid`, `Tabs`, `SimulationBadge`. Tidak ada warna atau komponen baru. Peran Publik tetap melihat `Empty` ("Pesan CAP hanya aktif untuk peran Operator demo.") dan tidak ada kontrol tulis.

Tiga langkah di `Messages.tsx` tetap (Sumber, Sasaran, Pratinjau & Simulasi). Langkah 3 diganti isinya. Tab "Pesan" dan "CAP XML" tetap. `Badge` status ditampilkan di judul kartu "Draf simulasi".

| Status | Badge | Isi dan kontrol | Teks yang tampil |
| :-- | :-- | :-- | :-- |
| (belum ada draf) | tidak ada | Tombol **Simpan draf**. Pesan kesalahan bila guard G-REPORT/G-GEOM/G-MSG/G-CAND gagal. | "Belum ada draf. Simpan draf untuk memulai siklus." |
| DRAFT | "Draf" | Teks bisa diedit. Tombol **Setujui draf** (dialog), **Batalkan draf**. Pratinjau: sel kandidat, sasaran, estimasi atau "Estimasi tidak tersedia", sumber dan waktu, teks sumber asli, mode "Sandbox · Test · Private", waktu kedaluwarsa. | Dialog: "Setujui draf ini? Persetujuan belum mengirim apa pun. Pengiriman simulasi dikonfirmasi terpisah." |
| APPROVED | "Disetujui" | Teks terkunci, tampil `approvedBy` dan waktu. Tombol **Konfirmasi simulasi pengiriman** (dialog), **Buat revisi**, **Batalkan**. | Dialog: "Jalankan simulasi pengiriman? Tidak ada pesan yang dikirim ke operator atau ponsel." (kalimat yang sudah ada di `Messages.tsx:310-311`). Ditambah atribusi dan disclaimer (`Attribution`, `OfficialDisclaimer`) seperti sekarang. |
| DISPATCHED | "Terkirim (simulasi)" | Pratinjau ponsel menampilkan pesan dengan stempel "GEOREACH · TEST". Tabel hasil per sel: `simulated_sent` ditulis "Terkirim (simulasi)", `offline_not_sent` ditulis "Sel offline, tidak terkirim". Tombol **Batalkan (pesan pembatalan simulasi)**, **Buat revisi**. | "Tidak ada jaminan penerimaan di ponsel. Ini simulasi lokal." Estimasi jangkauan memakai kalimat yang sudah ada di `Messages.tsx:382-383`. |
| FAILED | "Gagal" | Alasan (`failReason`), tabel hasil bila ada. Hanya baca, tombol **Buat revisi**. | "Simulasi gagal: semua sel kandidat offline." atau alasan adapter. |
| CANCELLED | "Dibatalkan" | Hanya baca. Bila dari DISPATCHED, ponsel menampilkan "Pesan pembatalan (simulasi)" dan tombol unduh XML `Cancel`. | "Pesan dibatalkan pada [wib]. Pembatalan ini simulasi." |
| EXPIRED | "Kedaluwarsa" | Hanya baca; tombol kirim dan setujui tidak ada. Tombol **Buat revisi** membuat draf baru. | "Masa berlaku habis pada [wib]. Pesan tidak dapat disetujui atau dikirim." |

Penolakan dan galat (selalu `role="alert"`, pola `Messages.tsx:334-339`):

| Kode | Teks |
| :-- | :-- |
| `STALE_EVIDENCE` | "Ditolak: data sumber kedaluwarsa. Perbarui data sebelum menyetujui atau mengirim." (menggantikan teks `Messages.tsx:336-337`) |
| `EVIDENCE_CHANGED` | "Ditolak: laporan sumber berubah sejak draf dibuat. Buat revisi dari laporan terbaru." |
| `DIGEST_MISMATCH` | "Ditolak: isi draf tidak sama dengan yang disetujui. Buat revisi." |
| `GEOMETRY_MISSING` | "Sasaran tidak tersedia. Pilih BTS pada halaman sasaran." |
| `NO_CANDIDATE` | "Tidak ada BTS yang menjangkau zona sasaran." |
| `FORBIDDEN` | "Hanya peran Operator demo yang dapat mengubah pesan." |
| `EXPIRED` | "Pesan kedaluwarsa dan tidak dapat diproses." |
| `IDEMPOTENCY_CONFLICT`, `INVALID_TRANSITION` | "Aksi ini tidak berlaku untuk status [status] saat ini." |

Bagian tambahan di langkah 2 (Sasaran): daftar BTS dengan kolom "Hubungan dengan zona" (hasil hitung) dan tombol "Simulasikan padam" per BTS (`aria-pressed`). Ringkasan: "[n] kandidat, [m] offline". Pilihan BTS dari halaman Sasaran tetap menjadi filter operator; BTS yang tidak beririsan ditampilkan "Tidak menjangkau zona" dan tidak ikut kandidat. `Targets.tsx` tidak diubah di tahap A.

"Riwayat simulasi lokal" diganti "Daftar pesan dan jejak": satu `Grid` berisi waktu, ID, status, jumlah kandidat dan tombol "Buka" (memuat rekaman ke langkah 3). Di bawahnya tampil event audit terakhir. Tombol demo "buat data kedaluwarsa" tetap.

## 8. Tes

Berkas `apps/web/scripts/alert.test.ts` (Bun, pola `cap.test.ts`), skrip `test:alert`. Mesin murni, jam disuntik, tanpa jaringan.

### 8.1 Unit mesin status

| Kasus | Yang diperiksa |
| :-- | :-- |
| Jalur normal | create → approve → dispatch → cancel menghasilkan DRAFT, APPROVED, DISPATCHED, CANCELLED, dan empat event audit. |
| Transisi ilegal (tabel) | untuk tiap pasangan (status, aksi) yang tidak ada di 4.1, hasil `INVALID_TRANSITION` dan state tidak berubah. |
| Loncatan | DRAFT → dispatch langsung ditolak. |
| Edit | edit di DRAFT mengubah digest dan `revision`; edit di APPROVED ditolak; `revise` membuat DRAFT baru dengan `revisionOf`, rekaman lama utuh. |
| Digest | ubah teks langsung di penyimpanan lalu approve: `DIGEST_MISMATCH`. |
| Laporan berubah | `currentReportVersion` berbeda saat approve atau dispatch: `EVIDENCE_CHANGED`. |
| Kedaluwarsa | `now >= expiresAt`: status menjadi EXPIRED, aksi lanjut ditolak `EXPIRED`; tepat satu event `expire`. |
| FAILED | semua kandidat offline: dispatch berakhir FAILED dengan alasan, bukan galat guard. |
| Pesan pembatalan | cancel dari DISPATCHED menyimpan `cancelCap.msgType = 'Cancel'` dan referensi ke id awal; cancel dari DRAFT tidak membuatnya. |
| Independensi analitik | `estimate: null` tidak mengubah hasil approve dan dispatch; mesin tidak mengimpor modul analitik (tes membaca teks sumber `engine.ts` dan menolak `analysis`, `readiness`, `useTargets`). |
| Atomik | transisi gagal tidak menambah event dan tidak mengubah `keys`. |

### 8.2 Skenario AC-03, satu per satu

| # | Kalimat AC-03 | Tes |
| :-- | :-- | :-- |
| 1 | menara luar zona dengan footprint beririsan terpilih | fixture MR-04: pusat 5,21 km dari pusat zona (di luar radius 5), footprint 2 km, `candidatesOf` memuat MR-04 dengan `relation = 'menjangkau_zona'`. |
| 2 | menara di dalam zona dengan footprint tidak beririsan tidak terpilih | menara uji yang `pos`-nya di dalam zona dan `footprint.center` bergeser 9 km dengan radius 2 km: tidak ada di kandidat. Juga uji sentuhan tepat di batas (jarak = r1 + r2) dikecualikan, dan titik menara di dalam zona saja tidak cukup. |
| 3 | outage tetap sasaran tetapi tidak disimulasikan terkirim | satu kandidat `online: false`: tetap ada di `candidates`; setelah dispatch, hasilnya `offline_not_sent`, yang online `simulated_sent`; estimasi jangkauan tidak menghitung sel offline. |
| 4 | geometri atau bukti stale/hilang diblokir | `ids` kosong atau zona `null`: `GEOMETRY_MISSING`. `staleNow = true` pada approve dan pada dispatch: `STALE_EVIDENCE`, status tidak berubah. Laporan kosong: `REPORT_MISSING`. Cancel tetap diizinkan saat stale. |
| 5 | tulis tanpa otorisasi gagal | `actor.role = 'publik'` pada create, edit, approve, dispatch, cancel, revise: semua `FORBIDDEN`, state dan audit tidak berubah. |
| 6 | update dan cancel idempoten | dispatch dua kali dengan kunci sama: satu event, hasil identik (`replayed = true`), hasil sel tidak digandakan. Kunci berbeda pada rekaman DISPATCHED: `INVALID_TRANSITION`. Cancel dua kali: satu event. `revise` dua kali dengan kunci sama: satu draf baru. Kunci sama untuk rekaman lain: `IDEMPOTENCY_CONFLICT`. |
| 7 | tidak ada transport nyata | tes statis: `apps/web/src/lib/alert/*` dan (tahap B) `apps/api/src/alerts/*` tidak memuat `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `net`, `dgram` (kecuali `remoteStore.ts` pada tahap B, yang hanya memanggil API GEOREACH sendiri dan dikecualikan lewat daftar eksplisit). Tes CAP yang sudah ada memastikan `Test` dan `Private`; tambahkan kasus `msgType=Cancel` tetap `Test`/`Private`. |

### 8.3 Tambahan

- Validasi XSD CAP untuk `Cancel` memakai `scripts/validate-cap.sh` yang sudah dipakai `cap.test.ts`.
- Tes penyimpan (A3): JSON rusak di `localStorage` diabaikan tanpa melempar; batas 20 rekaman; migrasi `v` tidak dikenal diabaikan.
- Pemeriksaan manual (bagian 10) untuk UI. Tidak ada tes komponen, karena repo belum punya harness.

## 9. Risiko

| Risiko | Dampak | Mitigasi |
| :-- | :-- | :-- |
| Tahap A hanya meniru pemisahan peran. Siapa pun bisa mengubah `sessionStorage` dan `localStorage` di peramban. | Klaim "otorisasi" berlebihan. | Tulis jujur di UI dan README: "peran demo, bukan autentikasi" (teks sudah ada di `Messages.tsx:103`). Penegakan nyata hanya di tahap B. |
| `isStale()` tidak pernah true untuk data `recorded` dan `synthetic` (`client.ts:74-80`). | AC-03 stale hanya teruji lewat tombol demo. | Biarkan (keputusan sengaja agar demo jalan). Tes mesin memakai `staleNow` langsung. Jangan mengubah `isStale` di plan ini. |
| Footprint melingkar dan jarak haversine adalah aproksimasi; irisan poligon sebenarnya tidak ada. | Kandidat berbeda dari seleksi operator nyata. | FSD sudah menyebutnya aproksimasi. Cantumkan di UI: "Cakupan perkiraan BTS sintetis". Poligon di luar cakupan. |
| `coverage()` menjumlahkan tanpa dedup tumpang tindih. | Estimasi bisa terlalu tinggi, bertentangan dengan FSD FR-04. | Di luar cakupan 09 (milik GeoPopulation). Draf menyimpan estimasi dengan label "estimasi". Catat di README atau plan penduduk. |
| `crypto.subtle` hanya ada di konteks aman. | Digest gagal di HTTP non-localhost. | Coolify memakai HTTPS (01). Bila tidak tersedia, buat draf tidak bisa disetujui dan tampilkan galat, jangan ganti diam-diam dengan hash lemah. |
| `localStorage` penuh atau dinonaktifkan. | Status hilang. | `store.ts` menangkap galat dan menampilkan `toast.error` (pola `Messages.tsx:158-160`), state tetap di memori sesi. |
| Dua tab membuka rekaman yang sama (tahap A). | Aksi ganda. | Mesin memeriksa status pada state terbaru sebelum menerapkan; event `storage` menyegarkan tampilan. |
| `Messages.tsx` juga disentuh 04 dan 08. | Konflik gabung. | Kerjakan 09 setelah keduanya digabung; 09 hanya mengubah `Messages.tsx` dan berkas baru di `lib/alert`. |
| Aturan lint melarang `alert(` dan `confirm(`. | `check.sh` gagal. | Beri nama fungsi `createDraft`, `approveDraft`, dst. Tidak ada fungsi bernama `alert`. |
| Tahap B bergantung pada 10 yang belum ada. | Nama dan bentuk endpoint bisa berubah. | Mesin dan tes A dipertahankan; hanya `remoteStore.ts` dan rute yang menyesuaikan. |
| Klaim berlebihan. | Juri membaca sebagai sistem peringatan. | Pertahankan stempel TEST, disclaimer di footer, `status=Test`, `scope=Private`. Tidak menambah teks yang menjanjikan penerimaan. |

## 10. Kriteria selesai (dapat diuji)

Tahap A:
1. `bun run test:alert` hijau dan memuat seluruh kasus bagian 8.1 dan 8.2 (tujuh skenario AC-03). `bun run test:cap`, `typecheck`, dan `lint` tetap hijau; CI menjalankan `test:alert`.
2. Tanpa draf, tombol kirim tidak ada. Alur manual: Simpan draf (DRAFT) → Setujui (APPROVED) → Konfirmasi simulasi (DISPATCHED, ponsel menampilkan pesan bertanda TEST) → Batalkan (CANCELLED, ponsel menampilkan pesan pembatalan). Muat ulang halaman: status dan teks bertahan.
3. Klik dua kali "Konfirmasi simulasi pengiriman" atau muat ulang di tengah aksi tidak menghasilkan dua baris pengiriman.
4. Tekan "Demo: buat data kedaluwarsa" pada draf berstatus DRAFT atau APPROVED: Setujui dan Konfirmasi menampilkan teks `STALE_EVIDENCE`, status tidak berubah. Batalkan tetap bisa.
5. Matikan satu BTS ("Simulasikan padam"): BTS itu tetap tercantum, bertanda offline, dan hasil kirimnya "Sel offline, tidak terkirim". Estimasi jangkauan tidak menghitungnya.
6. Draf yang tidak diproses melewati `expiresAt` menjadi "Kedaluwarsa" dan tidak punya tombol setujui atau kirim.
7. Peran Publik tidak melihat kontrol tulis; pemanggilan mesin dengan peran Publik mengembalikan `FORBIDDEN`.
8. Estimasi penduduk dinonaktifkan secara paksa (`estimate = null`): approve dan dispatch tetap berhasil.
9. Semua XML tetap `Test`/`Private`; tidak ada pemanggilan jaringan baru dari `lib/alert` (tes statis hijau).

Tahap B (tambahan):
10. `bun test` di `apps/api` hijau dengan skenario AC-03 lewat HTTP: tanpa kredensial 401/403 pada semua rute tulis; `Idempotency-Key` yang sama mengembalikan tubuh dan status yang sama.
11. Server menolak persetujuan dan pengiriman bila freshness sumber stale, tanpa mempercayai klaim klien.
12. Setelah muat ulang atau mulai ulang server, status rekaman bertahan sesuai penyimpanan 10; mutasi tercatat di audit.
13. Tidak ada kode jalur keluar di `apps/api/src/alerts` (tes pemindai hijau); CORS tidak memakai wildcard.

## 11. Estimasi

| Bagian | Jam |
| :-- | :-- |
| Tahap A (A1 sampai A6) | 1,0 sampai 1,5 (rencana 90 menit; 60 menit bila pemisahan peran usulan dan antarmuka audit dipotong) |
| Tahap B (B1 sampai B7), setelah 10 | sekitar 5 (3,5 bila penyimpanan persisten dan auth sudah siap dari 10 dan B7 dipotong) |

Angka tahap B adalah perkiraan saya, bukan hasil ukur, dan sangat bergantung pada bentuk auth dan penyimpanan di 10.

## 12. Garis potong

Potong dari bawah:
1. Usulan `approvedBy != createdBy` dan pilihan identitas "Operator A/B" (A tetap mengisi satu identitas demo).
2. Daftar audit di UI (event tetap tersimpan; tampilan ditunda).
3. Tombol "Simulasikan padam" (outage lewat konstanta uji saja; AC-03 butir 3 tetap lulus di tes mesin tetapi tidak bisa diperagakan; demo langkah 4 mengandalkan GeoRelay, bukan 09).
4. Revisi (T9, T10) dan pesan pembatalan XML.
5. Edit di DRAFT (cukup buat ulang).

Tidak boleh dipotong: tabel transisi dengan guard peran, stale, kedaluwarsa, digest, idempotensi; tes mesin dan tujuh skenario AC-03; pemisahan dua tindakan setujui dan kirim; label Test/Private/simulasi; tidak ada jalur jaringan baru.

Bila A tidak selesai dalam 90 menit, hentikan di sana, gabungkan yang hijau saja, dan tulis sisanya sebagai peta jalan di README (konsisten dengan 01 bagian 6).

## 13. Dependensi plan lain

| Plan | Hubungan |
| :-- | :-- |
| 01 | memotong siklus penuh dari malam tenggat; aturan bersama berlaku (komentar, atribusi, kontrak hanya bertambah). |
| 04 | menyentuh `Messages.tsx` dan label mode. Mulai 09 setelah 04 digabung. |
| 08 | tidak ada ketergantungan fungsional; DRS tidak boleh memengaruhi guard. Hindari konflik di `Shell.tsx`, `Dashboard.tsx`. |
| 03 | tahap B menambah rute di `apps/api` yang dimiliki 03; ubah hanya setelah 03 selesai dan dengan persetujuan pemilik jalur. |
| 05 | langkah CI `test:alert` memerlukan izin jalur `.github/workflows` (05). |
| 06 | dokumentasi endpoint dan catatan peta jalan di README. |
| 10 | **belum ada.** Sumber auth, peran, penyimpanan, dan nama endpoint untuk tahap B. 09 tidak mendefinisikan ulang auth. |
