# 16 — Peta jalan menuju PRD/FSD penuh (induk plan 09–15)

Status: Dijalankan sebagian 13 Des 2026 malam (lihat bagian 9). Dibuat 13 Des 2026 sekitar 21.10 WIB. Sisa waktu sampai tenggat 23:59 WIB sekitar 2 jam 50 menit, dan sebagian harus dipakai untuk deploy akhir, dokumen, dan kerapian riwayat. Plan ini memilih apa yang dikerjakan malam ini dan apa yang menjadi peta jalan.

## 1. Ringkasan plan 09–15

| Plan | Cakupan | Estimasi penuh | Inti yang layak | Skor sekarang → target |
| :-- | :-- | :-- | :-- | :-- |
| [09](09-geoalert-siklus-pesan.md) | Siklus pesan DRAFT→EXPIRED, dua langkah, idempotensi (PR-03) | ±5 jam (tahap A 90 menit, tahap B bergantung 10) | Tahap A frontend | 5 → 7 |
| [10](10-backend-operator-audit.md) | Login operator, API pesan, audit berantai hash, SQLite di `/data` | 4,75 jam | ±3 jam, tidak muat bersama yang lain | 6 → 7 (backend) |
| [11](11-geoshield-georelay-penuh.md) | IPS `ips-1`, cakupan gabungan, celah, kanal alternatif, cetak | 6,25 jam | ±2,5 jam | 4 → 6 |
| [12](12-populasi-dan-geotwin.md) | Rentang populasi penuh, GeoTwin gabungan, bukti WMS | ±10 jam | Verifikasi WMS dan CSP (±1 jam) | 5 → 6 |
| [13](13-geosense-geoverify.md) | Riwayat laporan, revisi, GeoVerify "usang" | 11,5 jam | Paket A0 (±1,5 jam): koreksi label | 6 → 7 |
| [14](14-dashboard-publik.md) | Dashboard publik 11 blok | 7,5 jam | ±4 jam | 5 → 6 |
| [15](15-platform-trust-dan-qa.md) | Kepercayaan, matriks uji, e2e, CI | 39 jam | Tingkat "Wajib" 5,5 jam; kemenangan cepat ±1 jam | 5 → 6 |

Total semua plan jauh melebihi waktu yang ada (sekitar 80 jam). Karena itu perlu pemilahan, bukan pengerjaan berurutan.

## 2. Temuan lintas plan yang mengubah prioritas

Temuan ini bukan sekadar fitur kurang, melainkan hal yang membuat aplikasi tidak jujur atau tidak terbukti. Dikerjakan lebih dulu.

| # | Temuan | Sumber | Dampak |
| :-- | :-- | :-- | :-- |
| T1 | Label "Berlaku sejak" menyesatkan: `since.date` sama dengan tanggal laporan terakhir untuk 69 dari 69 gunung. Premis `compare.ts` ("usang" dari riwayat level) tidak berlaku di replay nyata. | 13 | Informasi salah di halaman resmi dan hasil GeoVerify. Melanggar prinsip jujur tentang data MAGMA. |
| T2 | `facts.test.ts` tidak pernah dijalankan dan rusak. Audit di CI memakai `\|\| true`. | 13, 15 | Tes yang tampak ada tapi tidak melindungi. |
| T3 | CSP `connect-src 'self'` memblokir `GetFeatureInfo` dan WMS belum pernah terbukti tampil. | 12, 15 | Klaim "WMS langsung" di README belum diverifikasi. |
| T4 | Header produksi ganda (CSP dan Referrer-Policy muncul dua kali di `/api/snapshot`) dan `/` tanpa HSTS. | 15 | Skor keamanan (7%). |
| T5 | Satu refetch gagal mengganti seluruh halaman dengan pesan galat (`Shell.tsx:231`). Peran default operator memunculkan editor di `/kesiapan`. | 14 | Rapuh di depan juri. Peran sebaiknya default Publik. |
| T6 | Stale hanya bisa diperagakan sebagai tombol lokal di UI, tanpa dukungan backend di `replay`. | 15, 09 | Demo langkah 8 tidak benar-benar end-to-end. |

## 3. Paket malam ini (tiga jalur paralel, tanpa konflik berkas)

Tiga agen bekerja paralel dengan kepemilikan berkas terpisah. Tiap agen mengirim laporan dan tidak melakukan commit sendiri. Saya menggabungkan, menjalankan pemeriksaan, dan push.

| Jalur | Isi | Berkas yang boleh diubah | Estimasi |
| :-- | :-- | :-- | :-- |
| **J1 — Kejujuran data** | Plan 13 paket A0: koreksi label "Berlaku sejak" (T1), perbaiki dan jalankan `facts.test.ts` (T2) lewat skrip `test:facts`, bila sempat riwayat laporan Merapi dari `var-MER.json` dan "usang" hanya bila bukti riwayat ada | `apps/web/src/pages/Volcanoes.tsx`, `Facts.tsx`, `apps/web/src/lib/compare.ts`, `apps/web/scripts/facts.test.ts`, `apps/api/src/normalize.ts` (hanya penambahan opsional), `apps/web/package.json` (skrip) | 1,5–2 jam |
| **J2 — Siklus pesan** | Plan 09 tahap A: mesin status murni, state di `localStorage`, UI per status, persetujuan dua langkah, kedaluwarsa, idempotensi, tolak kirim saat stale, tes AC-03. Peran default Publik (T5) | `apps/web/src/lib/alert.ts` (baru), `Messages.tsx`, `lib/cap.ts` (hanya bila perlu), `lib/useTargets.ts`, `apps/web/scripts/alert.test.ts`, `apps/web/package.json` (skrip) | 1,5 jam |
| **J3 — Bukti dan keamanan** | Plan 12 bagian bukti WMS dan perbaikan CSP (T3), plan 15 kemenangan cepat: header ganda dan HSTS (T4), jalankan `test:facts` dan `test:alert` di CI, hapus `\|\| true` pada audit | `apps/web/deploy/*`, `apps/api/src/middleware/*`, `.github/workflows/deploy.yml`, hanya bagian uji WMS di sisi frontend: `apps/web/src/components/GeoMap.tsx` bila perlu | 1–1,5 jam |

Aturan bersama untuk tiga jalur: tanpa polesan visual baru, data sintetis tetap berlabel simulasi, tidak ada kredensial di berkas, `tsc`, lint, dan semua tes web dan api hijau sebelum lapor, jangan git commit atau push.

Berkas `apps/web/package.json` disentuh dua jalur untuk skrip tes. Penggabungannya saya lakukan di akhir, jadi setiap agen cukup menyebut skrip yang ditambahkannya di laporan.

## 4. Urutan malam ini

| Jam (WIB) | Langkah |
| :-- | :-- |
| 21.10–21.20 | Persetujuan pemilik, lalu peluncuran J1–J3 |
| 21.20–23.00 | J1–J3 berjalan paralel |
| 23.00–23.20 | Penggabungan, pemeriksaan penuh, push, CI, deploy, QA di URL publik |
| 23.20–23.45 | Perbarui README bagian peta jalan dan PDF, kerapian riwayat bila ada waktu dan persetujuan |
| 23.45–23.59 | Cadangan waktu pengumpulan |

Garis potong bila waktu habis (potong dari bawah): riwayat laporan Merapi di J1, J3 bagian e2e dan perapian header, lalu J2 menjadi hanya "persetujuan dua langkah + stale ditolak". J1 butir koreksi label dan perbaikan tes tidak dipotong.

## 5. Peta jalan setelah tenggat (dicatat jujur di README)

Urutan usulan bila pengembangan berlanjut:

1. 10 backend operator dan audit, lalu 09 tahap B (frontend memakai API).
2. 11 GeoShield dan GeoRelay penuh.
3. 12 populasi penuh dan halaman GeoTwin gabungan.
4. 14 dashboard publik.
5. 13 paket B dan seterusnya (pencarian bukti, revisi), 15 sisa (e2e, anggaran performa, aksesibilitas).

Dependensi: 09B butuh 10. 14 sebaiknya setelah 11 agar ringkasan prioritas memakai `ips-1`. 13 paket B menyentuh kontrak `types.ts` (hanya field opsional). 15 e2e butuh peramban: hanya `chrome-headless-shell` yang berjalan di mesin ini.

## 6. Skor target setelah paket malam ini

| Fitur | Sekarang | Setelah paket malam ini |
| :-- | :-- | :-- |
| PR-01 GeoSense | 6 | 7 (label benar, riwayat sebagian) |
| PR-03 GeoAlert | 5 | 7 (siklus tahap A, tanpa backend) |
| PR-06 GeoVerify | 6 | 6 (tes diperbaiki, "usang" jujur tidak dipaksakan) |
| PR-10 Platform trust | 5 | 6 (header, tes di CI, WMS terbukti) |
| Lainnya | tidak berubah | tidak berubah |

Estimasi skor keseluruhan terhadap PRD/FSD naik dari sekitar 5,5 ke sekitar 6,3. Angka ini perkiraan, bukan hasil audit.

## 7. Risiko

| Risiko | Mitigasi |
| :-- | :-- |
| Tiga agen mengubah berkas bersama (`package.json`, `Messages.tsx`) | Kepemilikan berkas pada bagian 3. Penggabungan oleh saya. |
| Perubahan terlambat dan merusak situs publik | Semua pemeriksaan lokal dulu, push hanya setelah hijau, rollback lewat commit sebelumnya (`6662275`). |
| Waktu habis sebelum README sesuai | README bagian peta jalan diperbarui di jendela 23.20–23.45, dan cukup menyebut yang selesai. |
| Memaksakan "usang" tanpa data riwayat | Tidak dilakukan. Replay tidak punya riwayat level, jadi hasilnya tetap jujur. |

## 8. Keputusan pemilik

1. Setuju menjalankan paket malam ini (J1–J3)? **Dijawab: ya, paket malam dijalankan.**
2. Peran default diubah menjadi Publik (T5)? **Dijawab: ya, peran default Publik.**
3. Riwayat commit ditulis ulang setelah paket selesai, atau cukup satu commit pembersihan? **Dijawab: riwayat ditulis ulang setelah semua pekerjaan selesai (plan 07 bagian C).**

## 9. Hasil malam 13 Des 2026

Selesai:

- J1 (plan 13 paket A0), sebagian: label "Berlaku sejak" diganti "Laporan terakhir" (T1), `compare.ts` dibuat konservatif, `facts.test.ts` diperbaiki dan dijalankan lewat `test:facts` (5 tes lulus, T2).
- J2 (plan 09 tahap A): siklus pesan di browser dengan state `localStorage`, `alert.test.ts` 20 tes lulus. Peran default Publik (T5).
- J3 (plan 15 kemenangan cepat), sebagian: header ganda dirapikan dan HSTS ditambahkan (T4), `test:facts` dan `test:alert` berjalan di CI, gerbang audit tanpa `|| true`.

Tidak selesai:

- J1: riwayat laporan Merapi dan umur laporan belum dikerjakan.
- J3: WMS belum terbukti tampil (T3). Permintaan dari IP kami ditolak WAF (403), perlu dicek dari jaringan lain.
- Plan 09 tahap B, plan 10, 11, 12 (selain upaya bukti WMS), dan 14 tetap peta jalan (bagian 5).
- PDF dokumentasi belum dibuat ulang. Riwayat commit belum ditulis ulang.
- Skor pada bagian 6 tetap perkiraan, belum diaudit ulang.
