# Penggunaan AI pada GEOREACH

**Disetujui pemilik tim, 13 Des 2026.**

Tanggal penyusunan: 13 Desember 2026.

## Alat yang dipakai

Asisten pengkodean berbasis model bahasa Claude (Anthropic), dijalankan lewat antarmuka baris perintah (CLI). Sebagian pekerjaan dibagi ke beberapa sesi asisten yang berjalan paralel.

Aplikasi GEOREACH sendiri tidak memanggil model AI saat dijalankan.

## Bagian yang dibantu

| Bagian | Bentuk bantuan |
| :-- | :-- |
| Perencanaan | Menyusun rencana kerja, urutan, dan kriteria selesai |
| Antarmuka (`apps/web`) | Menulis dan meninjau kode |
| Backend (`apps/api`) | Menulis dan meninjau kode |
| Pengujian | Menulis tes dan menjalankan pemeriksaan |
| CI dan deployment | Menulis workflow, Dockerfile, dan skrip |
| Data simulasi | Menyusun fixture sintetis (penduduk, fasilitas, BTS, checklist kesiapan, dan contoh data gunung api untuk mode `mock`) |
| Dokumen | Menyusun README, dokumentasi, dan draf dokumen ini |

## Tanggung jawab manusia

Pemilik tim menentukan keputusan produk, meninjau hasil, dan bertanggung jawab atas kode, lisensi, serta isi yang dikumpulkan. Kredensial MAGMA diberikan oleh pemilik dan tidak disimpan di repositori.

## Data kebencanaan

- Data kebencanaan yang diatribusikan ke MAGMA Indonesia, PVMBG, tidak dibuat atau ditafsirkan oleh AI. Data itu berasal dari respons API MAGMA. Backend hanya memilih field dan mengubah bentuknya lewat kode; status, level, dan teks rekomendasi tidak ditulis ulang.
- Data sintetis disusun dengan bantuan AI, diberi label simulasi, dan tidak diatribusikan ke MAGMA.
- Aplikasi tidak membuat prakiraan atau prediksi kejadian.

## Verifikasi

| Pemeriksaan | Perintah | Yang diperiksa |
| :-- | :-- | :-- |
| Lint aturan proyek | `bun run lint` (`apps/web`) | Pola terlarang, termasuk rahasia berawalan `VITE_` dan panggilan langsung ke API ber-token |
| Typecheck | `bun run typecheck` (`apps/web`, `apps/api`) | Tipe TypeScript |
| CAP XSD | `bun run test:cap` (`apps/web`) | XML terhadap XSD CAP 1.2 OASIS, validasi teks, kombinasi BTS |
| Kesiapan desa | `bun run test:readiness` (`apps/web`) | Aturan hitung DRS |
| Backend | `bun test` (`apps/api`) | Mode data, normalisasi, klien MAGMA tiruan, header dan pembatasan |
| Audit dependensi | `bun audit` | Hasil tersimpan di `docs/audit-dependensi.txt` |

Pemeriksaan selain audit dijalankan oleh workflow GitHub Actions (`.github/workflows/deploy.yml`) pada push ke `dev` atau `main`; audit ikut dijalankan sebagai laporan. Status lulus mengacu pada hasil workflow untuk commit yang dikumpulkan.

Keterbatasan: tes otomatis tidak menggantikan peninjauan manual, dan mode `live` diuji dengan klien tiruan.
