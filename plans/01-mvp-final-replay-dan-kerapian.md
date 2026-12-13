# 01 — Rencana induk: MVP lengkap, tiga mode data, dan repo bersih

Status: Selesai 13 Des 2026 malam (MVP tiga mode data terpasang dan ter-deploy). Sisa yang belum: PDF dokumentasi dibuat ulang (plan 06) dan penulisan ulang riwayat commit (plan 07 bagian C). Dibuat 13 Des 2026 sekitar 20.30 WIB. Sisa waktu sampai tenggat 23:59 WIB hanya sekitar 3 jam 25 menit, jadi seluruh rencana memakai garis potong yang tegas. Plan 01–07 menggantikan urutan di plan lama 018–022 dan 025 (sudah dihapus) bila bertentangan.

## 1. Tujuan

1. Aplikasi berjalan end-to-end untuk skenario Merapi dan memenuhi P0 PRD/FSD yang paling bernilai.
2. Tiga mode data dengan satu kontrak `GET /api/snapshot`:
   - `mock`: fixture sintetis, tanpa backend.
   - `replay`: snapshot respons asli MAGMA disimpan sebagai berkas JSON lalu diputar ulang. **Tidak memanggil MAGMA.** Default untuk Coolify.
   - `live`: backend login ke MAGMA (maks 1x/jam), cache, kuota. Hanya bila pemilik meminta dan kredensial masih berlaku.
3. Repo rapi di mata juri: riwayat commit bermakna, tanpa sisa fokus lama (gempa/tsunami), README jujur.

## 2. Rincian plan

| Plan | Isi | Pelaksana | Jam (WIB) |
| :-- | :-- | :-- | :-- |
| [02](02-snapshot-magma.md) | Mengambil snapshot respons MAGMA (atau cadangan sintetis) | Utama | 20.50–21.20 |
| [03](03-backend-api-tiga-mode.md) | Backend `apps/api`: mock, replay, live, keamanan, uji | Subagent C | 20.50–22.20 |
| [04](04-frontend-mvp-final.md) | UI: label, mode, pembersihan, P0 yang dipilih | Subagent B | 20.50–22.10 |
| [05](05-deploy-coolify-replay.md) | CI, Docker, Coolify default replay, smoke test | Utama | 22.20–22.45 |
| [06](06-dokumen-dan-pengumpulan.md) | README, LICENSE, dokumen AI, PDF, formulir | Subagent D | 21.00–23.50 |
| [07](07-kerapian-repo-dan-riwayat.md) | Pembersihan plan, riwayat commit, backup | Utama (butuh persetujuan) | 22.45–23.20 |
| [08](08-geo-readiness.md) | GeoReadiness: skor DRS desa, peta, checklist demo | Subagent B (setelah 04) | 22.10–23.15 |

Urutan dan ketergantungan:

```
02 ─┐
     ├─► 05 ─► 07 ─► 06 (pengumpulan)
03 ─┤
04 ─┘   06 (dokumen) berjalan paralel sejak 21.00
```

Plan 02, 03, 04, dan bagian dokumen 06 berjalan paralel.

## 3. Keputusan arsitektur (berlaku untuk semua plan)

| # | Keputusan | Alasan |
| :-- | :-- | :-- |
| K1 | Backend tipis `apps/api` (Bun + Hono). Frontend tidak membaca snapshot langsung. | Integrasi API 20% dan keamanan 7% hanya bisa dibuktikan oleh server yang memegang kredensial, token, cache, kuota. |
| K2 | Mode dipilih di backend: `DATA_MODE=mock\|replay\|live`, default `replay`. Frontend tetap `VITE_DATA_MODE=mock\|api`. Mode `replay` di sisi frontend (plan lama 019) dipotong. | Satu kontrak, tanpa logika ganda. |
| K3 | `live` tanpa `MAGMA_APP_ID` dan `MAGMA_APP_SECRET` otomatis jatuh ke `replay` dengan peringatan di log. `MAGMA_MODE` diterima sebagai alias `DATA_MODE`. | Mencegah hit API asli tanpa sengaja. |
| K4 | Snapshot di `apps/api/data/snapshots/`: satu berkas mentah per endpoint plus `manifest.json`. `normalize.ts` membentuk `Snapshot`. | Dapat diaudit dan ikut image backend. |
| K5 | Metadata sumber lewat header `X-Data-Source`, `X-Data-Freshness`, `X-Data-Age`, ditambah field opsional `source`. Body lama tidak berubah. | Frontend dan fixture tidak patah. |
| K6 | WMS tetap langsung dari browser (plan lama 015), tidak diproksi. | WMS publik tanpa token. |
| K7 | Bila snapshot asli gagal: replay dari fixture sintetis dengan `source: "GEOREACH — data simulasi"`. **Tidak boleh** berlabel MAGMA. | Aturan: data sintetis tidak boleh berlabel MAGMA. |
| K8 | Label simulasi: satu baris footer tetap di mode `mock`, ditambah badge kecil "Simulasi" di judul Pantauan dan Pesan CAP. Banner besar tetap tersembunyi. | Memenuhi §8.6 tanpa mengganggu rekaman. |

Teks footer mode `mock`:

> Prototipe GEOREACH — data simulasi, bukan informasi resmi. Aplikasi ini bukan kanal peringatan resmi PVMBG. Informasi resmi: magma.esdm.go.id.

Untuk `replay`, kalimat pertama diganti "Data rekaman respons MAGMA Indonesia, PVMBG, diambil [waktu]." Sumber dan waktu wajib tampil.

## 4. Aturan bersama

- Kredensial hanya lewat kartu aman. Tidak pernah masuk repo, log, fixture, snapshot, teks tugas subagent, atau pesan commit.
- Satu login, jeda ≥ 3 detik antarrequest, hentikan pada 429/403, honor `Retry-After`, tanpa loop.
- Kredensial berlaku sampai **14 Des 07.00 WIB**. Setelah itu `live` tidak boleh dijalankan.
- Kontrak `apps/web/src/lib/api/types.ts` hanya boleh bertambah field opsional.
- Komentar kode sedikit, huruf kecil, pendek. Commit oleh `kafi`, tanpa atribusi AI.
- Tidak menulis ulang riwayat, force-push, atau mengaktifkan `live` tanpa persetujuan eksplisit.

## 5. Kepemilikan berkas

| Jalur | Boleh mengubah |
| :-- | :-- |
| 02 | `scripts/snapshot/**`, `apps/api/data/snapshots/**` |
| 03 | `apps/api/**`, `package.json` root, `bun.lock` |
| 04 | `apps/web/src/**`, `apps/web/Dockerfile`, `apps/web/.env.example` |
| 05 | `.github/workflows/**`, `scripts/coolify/**`, `apps/*/Dockerfile` (hanya bersama jalur pemilik) |
| 06 | `README.md`, `LICENSE`, `docs/**` |
| 07 | `plans/**`, `.gitignore`, riwayat git |

## 6. Garis potong global (potong dari atas bila waktu habis)

1. P0 yang dipotong malam ini: siklus pesan penuh DRAFT→EXPIRED dengan persetujuan dua langkah, dashboard publik lanjutan. Dicatat jujur di README sebagai peta jalan.
2. `/api/verify`, sandbox alerts dan auth, audit SQLite di backend.
3. `live` menjadi stub jujur "belum teruji".
4. Penulisan ulang riwayat (07) diganti satu commit pembersihan.
5. Tidak pernah dipotong: replay, header keamanan, Dockerfile, uji, label sumber dan disclaimer, README, bahan pengumpulan.

## 7. Keputusan pemilik (13 Des 2026)

1. Kredensial MAGMA tersedia. Snapshot sudah diambil (plan 02, 12 panggilan, satu login).
2. `plans/`: pilihan (b) dijalankan. Hanya README dan plan 01–07 yang tersisa.
3. Riwayat commit: disetujui, ditulis ulang setelah semua pekerjaan selesai (plan 07 bagian C), dengan backup branch.
4. Surat pengalihan hak ekonomi: tanda tangan semua anggota dan saluran pengiriman ditanyakan ke panitia.
5. Akun Claude kedua ("globox") dipakai untuk subagent backend dan frontend lewat `delegate_task`.

## 8. Kriteria selesai (seluruh MVP)

- `bun run lint`, `typecheck`, `test:cap`, dan `bun test` di `apps/api` hijau.
- `docker run` backend mode `replay` menjawab `/api/status` tanpa kredensial dan tanpa jaringan keluar.
- URL Coolify publik HTTPS menampilkan skenario Merapi memakai `replay`, dengan sumber dan waktu tampil.
- Tidak ada rahasia di repo maupun riwayat. Tidak ada rujukan gempa/tsunami tersisa.
- Bahan pengumpulan lengkap (plan 06).
