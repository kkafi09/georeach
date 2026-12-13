# 08 — GeoReadiness: skor kesiapsiagaan desa (DRS)

Status: Selesai 13 Des 2026. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Rujukan: FSD FR-07 dan AC-07, PRD PR-07, keputusan D8 (UI berbasis fixture berlabel simulasi). Dikerjakan **setelah** plan 04 selesai, karena menyentuh `Shell.tsx`, `Dashboard.tsx`, dan rute yang sama.

## Tujuan

Menampilkan skor kesiapsiagaan desa (DRS) dari checklist demo untuk empat desa simulasi Merapi: skor per dimensi, kelengkapan data, peta berwarna, dan penjelasan. Skor bukan penilaian keselamatan atau indeks resmi, dan tidak pernah memengaruhi jalur peringatan.

## Aturan perhitungan (dari FSD, tidak boleh diubah diam-diam)

| Dimensi | Bobot |
| :-- | :-- |
| Komunikasi | 25% |
| Kesiapan infrastruktur | 25% |
| Perencanaan evakuasi | 20% |
| Kesiapan masyarakat | 15% |
| Sumber daya darurat | 15% |

- Tiap butir checklist bernilai `yes`, `no`, `unknown`, atau `not_applicable`, dengan catatan bukti, sumber, dan `checked_at`. `not_applicable` wajib punya alasan.
- Skor dimensi = persentase `yes` di antara butir yang berlaku dan diketahui. Kelengkapan = butir berlaku yang diketahui / butir berlaku.
- DRS keseluruhan hanya terbit bila **semua** butir berlaku diketahui dan tidak kedaluwarsa, dan tiap dimensi punya ≥ 1 butir berlaku. Bila tidak, tampil **"Tidak tersedia"** (bukan 0) beserta skor parsial dan kelengkapan. Tidak ada normalisasi bobot diam-diam.
- Kelas peta: [0,40), [40,60), [60,80), [80,100]. Tidak diketahui berwarna abu-abu. Palet tidak boleh sama dengan warna level gunung api.
- Semua `yes` = 100. Semua `no` = 0. Unknown atau stale = tidak tersedia. IPS tidak mengubah DRS.

## Pekerjaan

### 1. Mesin hitung murni
- `apps/web/src/lib/readiness.ts`: fungsi `scoreVillage(checklist, now)` mengembalikan `{overall | null, dimensions[], completeness, weakest[], outstanding[], version, computedAt}`. Tanpa efek samping, tanpa akses jaringan.
- Konstanta bobot dan ambang kedaluwarsa (mis. data lebih tua dari 30 hari dianggap stale) di satu tempat, diberi nomor versi `drs-1`.
- Tes `apps/web/scripts/readiness.test.ts` (pola yang sama dengan `cap.test.ts`) untuk: semua yes = 100, semua no = 0, satu unknown = tidak tersedia, `not_applicable` tanpa alasan ditolak, dimensi tanpa butir berlaku = tidak tersedia, stale = tidak tersedia, urutan bobot benar. Skrip `test:readiness` dijalankan bersama `test:cap` di CI.

### 2. Fixture checklist
- `apps/web/src/lib/api/mock/readiness.ts`: empat desa yang sama dengan analisis keterpaparan (Utara, Barat, Timur, Selatan). Contoh butir per dimensi sesuai FSD: komunikasi cadangan diuji, mitigasi fasilitas kritis ditinjau, rencana evakuasi ditinjau, simulasi evakuasi tercatat, inventaris darurat diverifikasi.
- Variasi disengaja supaya peta informatif: satu desa tinggi, satu menengah, satu rendah, satu dengan butir unknown (hasil "Tidak tersedia").
- Seluruh data berlabel sintetis. Tidak memakai label MAGMA. Tidak mengklaim kondisi fasilitas nyata.

### 3. Halaman `/kesiapan`
- Masuk ke navigasi bagian Analisis ("Kesiapan"). Ikuti pola halaman yang ada (`Heading`, `DataCard`, `Grid`, `Metrics`); tidak ada polesan visual baru.
- Isi: ringkasan DRS per desa, rincian lima dimensi, kelengkapan, komponen terlemah, butir yang belum selesai, waktu dan versi perhitungan, serta catatan "DRS bukan penilaian keselamatan atau peringkat resmi".
- Peta koroplet kesiapan memakai poligon sintetis empat desa dari `ZoneMap` atau `GeoMap`, dengan legenda terpisah dari legenda level gunung api.
- Klik desa di peta dan di daftar menampilkan angka yang sama (AC-07: peta dan rincian konsisten).

### 4. Ubah checklist demo (mode operator)
- Hanya terlihat pada mode Operator demo (plan 04 butir 5). Operator mengganti jawaban satu butir, mengisi catatan, dan skor serta peta langsung diperbarui.
- Perubahan disimpan di `localStorage` dan tombol "Atur ulang skenario" mengembalikan fixture. Tidak ada pengiriman data keluar.
- Skenario demo FSD langkah 6: ubah satu jawaban menjadi `unknown` dan lihat skor keseluruhan berubah menjadi "Tidak tersedia", bukan nol.

### 5. Ringkasan di Beranda
- Satu kartu kecil di Beranda: jumlah desa dengan DRS tersedia dan tautan ke `/kesiapan`. Hanya tambahan kartu, tanpa mengubah tata letak lain.

## Di luar cakupan
Data nyata, impor checklist resmi, dan klaim kesiapan aktual. Skor peringatan, ambang bahaya, atau apa pun yang menghubungkan DRS dengan keputusan siaran.

## Berkas yang boleh diubah
`apps/web/src/lib/readiness.ts`, `apps/web/src/lib/api/mock/readiness.ts`, `apps/web/src/pages/Readiness.tsx` (baru), `Shell.tsx` (satu item navigasi), `main.tsx` (satu rute), `Dashboard.tsx` (satu kartu), `apps/web/scripts/readiness.test.ts`, `apps/web/package.json` (skrip tes). Tidak boleh menyentuh `apps/api`.

## Estimasi dan garis potong
Sekitar 60–75 menit setelah plan 04 selesai. Potong dari bawah: (5) kartu Beranda, lalu (4) ubah checklist, lalu peta koroplet. Yang tidak boleh dipotong: mesin hitung, tesnya, dan halaman rincian dengan perilaku "Tidak tersedia".

## Kriteria selesai
- `bun run test:readiness`, `test:cap`, `lint`, dan `tsc --noEmit` hijau.
- Empat desa tampil dengan skor, kelengkapan, dan komponen terlemah. Satu desa menampilkan "Tidak tersedia".
- Peta dan rincian menampilkan angka yang sama.
- Tidak ada kata yang menyiratkan penilaian keselamatan atau peringkat resmi.
