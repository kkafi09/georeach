# georeach-api

Backend tipis Bun + Hono. Satu kontrak `GET /api/snapshot` (bentuk `Snapshot` di `apps/web/src/lib/api/types.ts`) untuk tiga mode data.

| Mode | Sumber | Jaringan keluar |
| :-- | :-- | :-- |
| `mock` | fixture sintetis `apps/web/src/lib/api/mock`, label `GEOREACH — data simulasi` | tidak |
| `replay` (default) | berkas `data/snapshots/` (respons MAGMA yang direkam, lihat `manifest.json`). Bila berkas belum lengkap: fixture sintetis berlabel simulasi, tidak pernah berlabel MAGMA | tidak |
| `live` | MAGMA, login maks 1x/jam, token di `TOKEN_STORE_PATH`, cache, kuota, fallback `live → cache → replay` | ya |

`live` tanpa `MAGMA_APP_ID`, `MAGMA_APP_SECRET`, atau `TOKEN_STORE_PATH` otomatis berjalan sebagai `replay`.

## Endpoint

- `GET /api/snapshot`: header `X-Data-Source`, `X-Data-Freshness` (`mock|replay|live|cache|stale`), `X-Data-Age` (detik). Body ditambah field opsional `source`, `freshness`, dan `sources` (label per bagian; analisis keterpaparan, fasilitas, dan BTS selalu simulasi). `earthquakes` dan `movements` selalu kosong.
- `GET /api/status`: mode, kesegaran, umur cache, sisa kuota, `tokenState`, `tokenExpiresAt`, versi. Tanpa rahasia.
- `GET /api/health`: untuk `HEALTHCHECK`.

## Aturan MAGMA di mode live

- Login sukses paling banyak sekali per jam, termasuk setelah restart (waktu login disimpan bersama token, berkas mode 600).
- Token tersimpan yang masih berlaku dipakai ulang; `expired_at` berlaku sampai 00:00 UTC hari berikutnya.
- 429/403: berhenti sampai `Retry-After`, tanpa retry. 401 dari v2: token dibuang, login ulang paling cepat 1 jam kemudian.
- Jeda ≥ 3 detik antarrequest, ember kuota 60/menit dan 5000/hari, request bersamaan digabung.

## Keamanan

Header aman (CSP `default-src 'none'`, HSTS, nosniff, DENY), CORS hanya untuk `ALLOWED_ORIGINS` (wildcard ditolak), rate limit per IP, request ID, galat tanpa detail, log disensor dari token dan kredensial.

## Menjalankan

```bash
bun install
bun run --cwd apps/api dev          # DATA_MODE=replay
bun run --cwd apps/api test
bun run --cwd apps/api typecheck
docker build -f apps/api/Dockerfile -t georeach-api .
docker run --rm -p 3000:3000 georeach-api
```

Variabel lain ada di `.env.example`. Untuk `live`, pasang volume ke `/data` dan setel `TOKEN_STORE_PATH=/data/magma-token.json`.
