# 03 — Backend `apps/api`: tiga mode data

Status: Selesai 13 Des 2026. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: subagent C. Jendela: 20.50–22.20 WIB. Menggantikan plan lama 021 dan bagian backend di 025.

## Tujuan

Backend Bun + Hono yang menyajikan `GET /api/snapshot` dengan kontrak yang sama untuk `mock`, `replay`, dan `live`, aman sesuai aturan MAGMA, dan siap dideploy sebagai service terpisah.

## Struktur

```
apps/api/
  package.json  tsconfig.json  Dockerfile  .dockerignore  .env.example  README.md
  data/snapshots/                 # dari plan 02
  src/index.ts                    # Bun.serve(app)
  src/app.ts                      # Hono, middleware, rute
  src/config.ts                   # zod env, gagal cepat
  src/middleware/                 # secure-headers, cors, ratelimit, request-id, error
  src/sources/                    # types.ts (Source), mock.ts, replay.ts, live.ts
  src/magma/                      # client.ts, quota.ts, cache.ts, token-store.ts
  src/normalize.ts                # fungsi murni → Snapshot
  src/routes/                     # snapshot.ts, status.ts, health.ts
  test/*.test.ts
```

Antarmuka: `Source.getSnapshot()` mengembalikan `{snapshot, freshness, source, fetchedAt}`. Rute tidak peduli mode. Fallback `live → cache → replay` ada di satu fungsi.

## Env

| Variabel | Arti |
| :-- | :-- |
| `DATA_MODE` | `mock`, `replay` (default), `live`. `MAGMA_MODE` diterima sebagai alias. |
| `SNAPSHOT_DIR` | default `./data/snapshots` |
| `ALLOWED_ORIGINS` | daftar asal CORS, tanpa wildcard |
| `MAGMA_APP_ID`, `MAGMA_APP_SECRET` | hanya untuk `live`, hanya di panel Coolify. Bila kosong, `live` jatuh ke `replay`. |
| `TOKEN_STORE_PATH` | berkas token, mode 600 |
| `PORT` | default 3000 |

## Endpoint

- `GET /api/snapshot`: body tetap bentuk `Snapshot`. Header `X-Data-Source`, `X-Data-Freshness`, `X-Data-Age`. `earthquakes` dan `movements` berisi `{data: []}`.
- `GET /api/status`: `{ok, mode, freshness, cacheAgeSec, quota:{minuteLeft, dayLeft}, tokenState, version}`. Tanpa rahasia.
- `GET /api/health`: untuk `HEALTHCHECK`.
- Tidak ada proksi WMS (K6).

## Urutan kerja (dengan jam yang dialokasikan)

1. Scaffold workspace, `config`, Hono, `/api/health`, `/api/status`, sumber `mock` (impor fixture dari `apps/web/src/lib/api/mock`): 0:45.
2. `normalize.ts`, sumber `replay`, `/api/snapshot`, uji unit: 0:45.
3. Middleware keamanan: header aman, CORS dari `ALLOWED_ORIGINS`, rate limit per IP, error aman dengan request ID: 0:30.
4. `Dockerfile` (konteks root, `oven/bun:1.4.5`, `--production`, `USER bun`, `HEALTHCHECK`), `.dockerignore`, uji `docker run`: 0:30.
5. `live`: `client.ts` (login maks 1x/jam, token ke `TOKEN_STORE_PATH`, honor `Retry-After`), ember kuota 60/menit dan 5000/hari, cache TTL, coalescing, jeda ≥ 3 detik, stale-while-error: 1:15. Uji hanya dengan klien tiruan.
6. Cadangan: README `apps/api`, `.env.example`.

Garis potong (dari atas): `live` jadi stub yang melempar "belum teruji" dan tidak diklaim; sisanya (verify, auth, alerts, audit SQLite) tidak dikerjakan malam ini.

## Uji (`bun test`)

- Unit: `normalize` tidak mengubah level dan teks rekomendasi; penjaga login tidak login ulang < 1 jam; ember kuota; TTL cache; coalescing; stale-while-error.
- Integrasi: `app.request()` untuk `/api/snapshot` dan `/api/status` di `mock` dan `replay` tanpa jaringan; origin lain tidak mendapat header CORS.
- Rahasia: uji yang meng-grep log dan respons untuk `secret|bearer|app_id`.
- Kontrak: skema zod yang diturunkan dari `types.ts` memvalidasi respons.

## Perubahan di luar `apps/api` (minimal)

- `package.json` root: `workspaces: ["apps/web","apps/api"]`, perbarui `bun.lock`.
- `apps/web/Dockerfile`: tambah `COPY apps/api/package.json apps/api/` agar `--frozen-lockfile` cocok (dikerjakan bersama plan 05).

## Kriteria selesai

- `bun test` hijau, `bun run typecheck` hijau, `bun audit` tanpa temuan serius.
- `docker run` mode `replay` tanpa kredensial menjawab `/api/status` dan `/api/snapshot` tanpa jaringan keluar.
- Tidak ada rahasia di log atau respons.
