# Rencana kerja — GEOREACH

> Petakan siapa yang terpapar, jangkau mereka tanpa internet.

Fokus produk: **gunung api** (skenario Merapi). Rencana lama (fondasi UI, kepatuhan, jalur A/B/C) sudah selesai atau digantikan dan dihapus dari repo agar tidak membingungkan. Yang berlaku adalah plan 01–16 di bawah. Status per 13 Des 2026 malam.

Tenggat pengumpulan: **13 Des 2026 pukul 23:59 WIB**. Kredensial MAGMA berlaku sampai **14 Des 2026 pukul 07.00 WIB**.

| # | Plan | Status |
| :-- | :-- | :-- |
| 01 | [Rencana induk: MVP, tiga mode data, kerapian repo](01-mvp-final-replay-dan-kerapian.md) | Selesai |
| 02 | [Snapshot respons MAGMA](02-snapshot-magma.md) | Selesai |
| 03 | [Backend apps/api: tiga mode data](03-backend-api-tiga-mode.md) | Selesai |
| 04 | [Frontend: penyesuaian akhir MVP](04-frontend-mvp-final.md) | Selesai |
| 05 | [CI, Docker, deploy Coolify (default replay)](05-deploy-coolify-replay.md) | Selesai |
| 06 | [Dokumen dan bahan pengumpulan](06-dokumen-dan-pengumpulan.md) | Selesai, kecuali PDF dibuat ulang |
| 07 | [Kerapian repo dan riwayat commit](07-kerapian-repo-dan-riwayat.md) | Bagian B selesai; bagian C (tulis ulang riwayat) disetujui, dijalankan paling akhir |
| 08 | [GeoReadiness: skor DRS desa](08-geo-readiness.md) | Selesai |
| 09 | [GeoAlert: siklus pesan](09-geoalert-siklus-pesan.md) | Tahap A selesai (20 tes lulus); tahap B butuh backend, belum |
| 10 | [Backend operator dan audit](10-backend-operator-audit.md) | Peta jalan, belum dikerjakan |
| 11 | [GeoShield dan GeoRelay penuh](11-geoshield-georelay-penuh.md) | Peta jalan, belum dikerjakan |
| 12 | [Populasi dan GeoTwin](12-populasi-dan-geotwin.md) | Peta jalan, belum dikerjakan (WMS belum terbukti, WAF 403) |
| 13 | [GeoSense dan GeoVerify](13-geosense-geoverify.md) | Paket A0 selesai sebagian; riwayat Merapi dan umur laporan belum |
| 14 | [Dashboard publik](14-dashboard-publik.md) | Peta jalan, belum dikerjakan |
| 15 | [Platform trust dan QA](15-platform-trust-dan-qa.md) | Selesai sebagian (header, HSTS, tes di CI, gerbang audit); WMS belum terbukti |
| 16 | [Peta jalan menuju PRD/FSD](16-peta-jalan-menuju-prd-fsd.md) | Induk 09–15, dijalankan sebagian (hasil di bagian 9) |

## Tiga mode data

| Mode | Sumber | Memanggil MAGMA |
| :-- | :-- | :-- |
| `mock` | fixture sintetis | tidak |
| `replay` (default Coolify) | snapshot respons MAGMA di `apps/api/data/snapshots/` | tidak |
| `live` | backend login ke MAGMA, cache, kuota | ya, hanya bila diminta |

Detail aturan API dan kepatuhan ada di plan 01 (bagian aturan bersama) dan plan 03.
