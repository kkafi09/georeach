# GEOREACH: Operasional dan kepatuhan

Rincian teknis yang dipindah dari README. Ringkasan proyek ada di [README](../README.md).

## Tiga mode data

| Mode | Sumber data gunung api | Perlu backend | Memanggil API MAGMA | Label sumber |
| :-- | :-- | :-- | :-- | :-- |
| `mock` | Fixture sintetis di aplikasi | Tidak | Tidak | GEOREACH (data simulasi) |
| `replay` (bawaan backend) | Rekaman respons API MAGMA di `apps/api/data/snapshots/` (diambil 13 Des 2026) | Ya | Tidak | MAGMA Indonesia, PVMBG |
| `live` | API MAGMA melalui backend, dengan cadangan cache lalu rekaman | Ya | Ya | MAGMA Indonesia, PVMBG |

Catatan:

- Analisis keterpaparan, fasilitas, BTS, dan zona sasaran sintetis di **semua** mode.
- Tutorial `/?demo=1` selalu memakai mode `mock`, juga pada deployment `replay`.
- Bila berkas rekaman tidak lengkap, `replay` memakai fixture sintetis dengan label simulasi, tidak pernah berlabel MAGMA.
- `live` tanpa `MAGMA_APP_ID`, `MAGMA_APP_SECRET`, atau `TOKEN_STORE_PATH` berjalan sebagai `replay`.

## Kepatuhan data MAGMA

- **Atribusi.** Data dari rekaman atau API diberi sumber "MAGMA Indonesia, PVMBG" (waktu pembaruan hanya untuk mode live). Data sintetis diberi label simulasi dan tidak diatribusikan ke MAGMA.
- **Tanpa prediksi.** Level aktivitas dan teks rekomendasi ditampilkan seperti yang diterima. Skor IPS dan DRS adalah hitungan simulasi GEOREACH, bukan penilaian resmi.
- **Disclaimer.** "Aplikasi ini bukan kanal peringatan resmi PVMBG."
- **CAP.** Pesan dibuat dengan `status` `Test` dan `scope` `Private`, hanya untuk dilihat, disalin, atau diunduh di perangkat.
- **WMS.** Layer `pmbgi:ga_rek` dan `pmbgi:KRB_GA_2023_KSP` dimuat langsung oleh browser dari endpoint publik, tanpa token dan tanpa proxy. URL-nya diatur lewat `VITE_WMS_URL` saat build; image frontend sudah berisi URL publik sebagai bawaan, sedangkan dev server Vite perlu diisi sendiri.
- **Kredensial.** Hanya ada di server (environment variable). Tidak ada di browser atau repositori. Log disensor dari token dan kredensial.
- **Login.** Login yang berhasil paling banyak sekali per jam, termasuk setelah restart (waktu login disimpan bersama token, berkas mode 600). Percobaan gagal ditunda 7 menit. Respons 429 atau 403 menghentikan permintaan sampai `Retry-After`.
- **Kuota.** Penahan 60 permintaan per menit dan 5.000 per hari, jeda minimal 3 detik antarpermintaan, permintaan bersamaan digabung.
- **Cache.** Data live disimpan di server (`CACHE_TTL_SEC`, bawaan 600 detik). Bila MAGMA tidak tersedia, backend memakai cache lalu rekaman.
- **Keamanan server.** Header keamanan, CORS dengan daftar origin tanpa wildcard, pembatasan permintaan per IP, galat tanpa rincian internal.

## Menjalankan secara lokal

Kebutuhan: Bun 1.4.5 dan Node.js 24. Untuk mode `replay` dan `live` di browser juga diperlukan Docker.

```sh
bun install
```

### Mode `mock` (tanpa backend)

```sh
cd apps/web
bun run dev
```

Buka URL yang dicetak Vite. Peta dasar memerlukan internet. Untuk mengaktifkan layer WMS, salin `.env.example` menjadi `.env` dan isi `VITE_WMS_URL=https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms`.

### Mode `replay` (frontend dan backend)

Dev server Vite tidak meneruskan `/api`, jadi gunakan kedua image. Dari akar proyek:

```sh
docker build -f apps/api/Dockerfile -t georeach-api .
docker build -f apps/web/Dockerfile -t georeach-web .
docker network create georeach
docker run -d --name georeach-api --network georeach georeach-api
docker run --rm --network georeach -e BACKEND_HOST=georeach-api -p 8080:80 georeach-web
```

Buka <http://localhost:8080>. Layer WMS sudah aktif di image frontend; gunakan `--build-arg VITE_WMS_URL=` untuk menonaktifkannya.

Backend saja, tanpa Docker:

```sh
bun run --cwd apps/api dev     # DATA_MODE=replay, port 3000
curl http://localhost:3000/api/status
```

### Mode `live`

Hanya untuk pemegang kredensial tim yang masih berlaku (akses peserta berakhir 14 Des 2026 07.00 WIB, kecuali finalis). Simpan variabel di berkas di luar repositori:

```
DATA_MODE=live
MAGMA_APP_ID=...
MAGMA_APP_SECRET=...
TOKEN_STORE_PATH=/data/magma-token.json
```

Ganti perintah backend di atas dengan:

```sh
docker run -d --name georeach-api --network georeach \
  --env-file /path/di/luar/repo/live.env -v georeach-data:/data georeach-api
```

Mode `live` diuji otomatis dengan klien tiruan. Belum ada catatan pengujian mode ini terhadap layanan MAGMA asli.

## Pemeriksaan

```sh
cd apps/web
bun run lint
bun run typecheck
bun run test:cap          # perlu internet, curl, sha256sum, uv, Python
bun run test:readiness
bun run test:alert
bun run test:facts
bun run build             # juga membuat ulang inventaris lisensi
cd ../api
bun run typecheck
bun test
```

