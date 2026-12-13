# 05 — CI, Docker, dan deploy Coolify (default replay)

Status: Selesai 13 Des 2026. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: agen utama. Jendela: 22.20–22.45 WIB. Melengkapi plan lama 023–025.

## Tujuan

Mendeploy frontend dan backend ke Coolify dengan `DATA_MODE=replay`, memastikan URL publik HTTPS berfungsi, dan `live` tidak bisa menyala tanpa sengaja.

## Kondisi yang sudah ada

- `.github/workflows/deploy.yml`: job `test`, matrix `build` (frontend, backend), deploy lewat webhook, smoke test. Tahap backend otomatis dilewati bila `apps/api/Dockerfile` tidak ada.
- `apps/web/Dockerfile` (Bun → Nginx), `apps/web/deploy/nginx.conf.template` dengan proksi `/api/` ke `BACKEND_HOST:3000`, dan `scripts/coolify/provision.mjs`.

## Pekerjaan

1. Verifikasi `apps/api/Dockerfile` dari plan 03 terdeteksi oleh job `build` dan image terbit.
2. `deploy.yml`, job `test`: tambah langkah di `apps/api` untuk `typecheck`, `bun test`, dan `bun audit` (keluaran disimpan sebagai artefak).
3. Perbaiki smoke test: selain `/`, panggil `/api/status` lalu pastikan `mode=replay` dan `ok=true`. Gagal bila `mode=live`.
4. Env Coolify:

   | Service | Variabel |
   | :-- | :-- |
   | Backend | `DATA_MODE=replay`, `ALLOWED_ORIGINS=<url frontend>`, `PORT=3000`. Tidak ada `MAGMA_APP_ID` dan `MAGMA_APP_SECRET` kecuali pemilik meminta `live`. |
   | Frontend | build arg `VITE_DATA_MODE=api`, `BACKEND_HOST=georeach-backend-dev` |

5. Pastikan `replicas=1`, volume `/data` untuk `TOKEN_STORE_PATH` bila `live` kelak diaktifkan, dan nama service sesuai `BACKEND_HOST`.
6. Uji dari jaringan lain dan ponsel: buka URL, alur Merapi, `/api/status`. Catat URL publik untuk formulir.
7. Aktivasi `live` (hanya bila pemilik meminta dan sebelum 14 Des 07.00 WIB): isi `MAGMA_APP_ID` dan `MAGMA_APP_SECRET` di panel Coolify, ubah `DATA_MODE=live`, redeploy. Setelah 07.00 WIB kembalikan ke `replay`.

## Cadangan

Bila backend tidak siap sebelum 22.40: deploy frontend saja dengan `VITE_DATA_MODE=mock` (sesuai catatan plan lama 025). Smoke test disesuaikan agar tidak memeriksa `/api/status`.

## Kriteria selesai

- CI hijau untuk frontend dan backend.
- URL Coolify HTTPS menampilkan skenario Merapi, `/api/status` melaporkan `replay`, tanpa kredensial di service mana pun.
- URL publik tercatat untuk README dan formulir.
