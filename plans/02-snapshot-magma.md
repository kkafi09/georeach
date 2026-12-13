# 02 — Snapshot respons MAGMA (bahan mode replay)

Status: Selesai 13 Des 2026 (12 panggilan, satu login, tanpa rahasia di berkas). Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: agen utama. Jendela: 20.50–21.20 WIB. Menggantikan plan lama 019 untuk lokasi dan format.

## Tujuan

Menyimpan respons asli MAGMA sekali jalan (satu login) sebagai berkas di `apps/api/data/snapshots/` agar mode `replay` tidak perlu memanggil MAGMA lagi. Kredensial mati 14 Des 07.00 WIB, jadi ini pekerjaan paling sensitif waktu.

## Prasyarat

- Pemilik mengirim App ID dan Secret Key lewat kartu aman (`delivery: file`). Tidak lewat chat. Pasangan harus milik tim sendiri (aturan §3.5).
- Tanpa kredensial: lompat ke bagian "Cadangan sintetis".

## Langkah

1. Skrip `scripts/snapshot/fetch.ts` (folder ini masuk `.gitignore`, tidak dikumpulkan). Membaca kredensial dari berkas sementara yang dibuat kartu aman. Tidak mencetak token.
2. Satu login `POST /api/login/stakeholder`. Simpan token hanya di memori selama skrip berjalan.
3. Panggil endpoint berikut berurutan, jeda ≥ 3 detik, tanpa loop dan tanpa retry otomatis:

   | Endpoint | Berkas |
   | :-- | :-- |
   | `/api/v2/volcano/list` | `volcano-list.json` |
   | `/api/v2/volcano/list/status` | `volcano-status.json` |
   | `/api/v2/geohazard-dashboard/gunung-api` | `dashboard-gunung-api.json` |
   | `/api/v2/geohazard-dashboard/rektek` | `dashboard-rektek.json` |
   | `/api/v2/geohazard-dashboard/statistics` | `dashboard-statistics.json` |
   | `/api/v2/volcano/var` dan `/var/MER` | `var.json`, `var-MER.json` |
   | `/api/v2/volcano/vona/latest`, `/ven/latest` | `vona-latest.json`, `ven-latest.json` |
   | `/api/public/cap/feed` (tanpa token) | `cap-feed.xml` |
   | `/api/public/geohazard/my-location` (titik sampel Merapi) | `my-location-MER.json` |

   Gempa dan gerakan tanah tidak diambil.
4. Tulis `manifest.json`: `{fetchedAt, source: "MAGMA Indonesia, PVMBG", calls, entries:[{endpoint, params, file, status, fetchedAt}]}`.
5. Sanitasi sebelum menyimpan: tolak penulisan bila isi memuat pola `secret`, `app_id`, `bearer`, atau `token`. Periksa ukuran total (target < 2 MB).
6. Hentikan seluruhnya pada 429 atau 403 dan catat `Retry-After`. Jangan mengulang.
7. Verifikasi: `git grep -iE "secret|bearer|app[_-]?id"` pada `apps/api/data/snapshots` tidak boleh menemukan nilai kredensial.

## Cadangan sintetis (K7)

Bila kredensial tidak tersedia atau pengambilan gagal: ekspor fixture dari `apps/web/src/lib/api/mock` ke bentuk berkas yang sama, dengan `manifest.source = "GEOREACH — data simulasi"`. Berkas tidak boleh berlabel MAGMA. README harus menyebut bahwa replay berisi data sintetis.

## Kriteria selesai

- Folder `apps/api/data/snapshots/` berisi berkas di atas dan `manifest.json`, atau hasil cadangan sintetis yang berlabel jujur.
- Tidak ada token, App ID, atau Secret di berkas, log terminal, atau riwayat git.
- Jumlah panggilan ke MAGMA ≤ 12 dan satu login.
