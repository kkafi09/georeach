# Komponen dan lisensi

Disusun 13 Desember 2026. Daftar lengkap frontend (157 entri, termasuk dependensi turunan) ada di [licenses.json](../apps/web/src/licenses.json) dan teks pemberitahuannya di [THIRD-PARTY-NOTICES.txt](../apps/web/public/THIRD-PARTY-NOTICES.txt). Sumber tiap paket npm: `https://www.npmjs.com/package/<nama>/v/<versi>`.

## Frontend (runtime)

| Komponen | Versi | Lisensi |
| :-- | :-- | :-- |
| react, react-dom | 19.3.1 | MIT |
| react-router-dom | 7.18.7 | MIT |
| @tanstack/react-query | 5.108.7 | MIT |
| leaflet | 1.9.4 | BSD-2-Clause |
| leaflet.markercluster | 1.5.3 | MIT |
| react-leaflet | 2.8.0 | MIT |
| recharts | 3.11.3 | MIT |
| motion | 15.0.2 | MIT |
| radix-ui | 1.8.4 | MIT |
| shadcn/ui | New York v4 | MIT |
| cmdk | 1.1.1 | MIT |
| sonner | 2.0.8 | MIT |
| react-day-picker | 9.14.0 | MIT |
| date-fns | 4.4.0 | MIT |
| lucide-react | 1.91.0 | ISC |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| clsx | 2.1.1 | MIT |
| tailwind-merge | 3.7.3 | MIT |
| tw-animate-css | 1.4.0 | MIT |
| @fontsource-variable/plus-jakarta-sans | 5.3.1 | OFL-1.1 |

## Alat pengembangan utama

| Komponen | Versi | Lisensi |
| :-- | :-- | :-- |
| vite | 8.4.2 | MIT |
| @vitejs/plugin-react | 6.3.1 | MIT |
| typescript | 7.0.2 | Apache-2.0 |
| tailwindcss, @tailwindcss/vite | 4.3.5 | MIT |
| prettier | 3.10.2 | MIT |

## Backend

Dependensi backend belum masuk `licenses.json`. Versi dan lisensi berikut dibaca dari `package.json` paket yang terpasang.

| Komponen | Versi | Lisensi | Sumber |
| :-- | :-- | :-- | :-- |
| hono | 4.13.26 | MIT | <https://www.npmjs.com/package/hono/v/4.13.26> |
| zod | 4.6.7 | MIT | <https://www.npmjs.com/package/zod/v/4.6.7> |
| @types/bun (pengembangan) | 1.4.5 | MIT | <https://www.npmjs.com/package/@types/bun/v/1.4.5> |

## Lingkungan jalan

Lisensi berikut mengikuti keterangan proyek hulu dan tidak tercatat di `licenses.json`. Paket di dalam image dasar tidak diinventarisasi satu per satu.

| Komponen | Versi | Lisensi | Sumber |
| :-- | :-- | :-- | :-- |
| Bun (image `oven/bun`) | 1.4.5 | MIT (memuat komponen berlisensi lain, termasuk LGPL) | <https://github.com/oven-sh/bun> |
| nginx (image `nginx:1.29-alpine-slim`) | 1.29 | BSD-2-Clause | <https://nginx.org> |

## Pernyataan

Tidak ada komponen proprietary; data runtime: OpenStreetMap (basemap, atribusi) dan WMS publik MAGMA.

Keterangan:

- Basemap: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data ODbL 1.0, tile standar `tile.openstreetmap.org`.
- Data gunung api pada mode `replay` dan `live` berasal dari API MAGMA Indonesia, PVMBG, yang disediakan untuk lomba.
- WorldPop dan OpenCelliD hanya rujukan metode; datasetnya tidak disalin.

## Layanan di luar aplikasi

Pernyataan di atas berlaku untuk komponen aplikasi. Proses pengembangan dan penyebaran memakai layanan proprietary berikut, yang tidak diperlukan untuk menjalankan aplikasi.

| Layanan | Alasan dipakai | Alternatif open source |
| :-- | :-- | :-- |
| GitHub dan GitHub Actions | Repositori daring dan CI | Forgejo atau Gitea dengan runner Actions |
| Docker Hub | Menyimpan image untuk deployment | Registry mandiri (CNCF Distribution) |
| Claude (Anthropic) | Bantuan pengembangan, lihat [penggunaan-ai.md](penggunaan-ai.md) | Model berbobot terbuka yang dijalankan sendiri; kualitas bantuan dapat berbeda |
