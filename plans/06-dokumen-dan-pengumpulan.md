# 06 — Dokumen dan bahan pengumpulan

Status: Selesai 13 Des 2026, kecuali PDF dokumentasi yang perlu dibuat ulang. Tabel di bawah adalah keadaan saat plan ditulis. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: subagent D untuk dokumen, agen utama untuk formulir. Jendela: 21.00–23.50 WIB. Menggantikan plan lama 018.

## Daftar bahan wajib dan status

| Item | Status sekarang | Tindakan |
| :-- | :-- | :-- |
| Kode sumber dengan `.git` (commit ≥ 6 Des) | Ada, commit tanggal 13 Des | Pastikan riwayat bersih (plan 07). |
| `README.md` dengan peta bahan | Sebagian, kontradiktif | Tulis ulang (di bawah). |
| Dokumentasi singkat PDF/DOCX/ODT | Tidak ada | Susun dari README dan `docs/`, ekspor ke PDF. |
| Demonstrasi (video atau tutorial) | Tutorial interaktif `/?demo=1` ada | Dipakai sebagai demonstrasi. Pembuatan video di luar cakupan pekerjaan ini. |
| URL publik HTTPS | Belum tercatat | Dari plan 05. |
| Komponen, versi, sumber, lisensi | Ada (`licenses.json`, `THIRD-PARTY-NOTICES.txt`, `/tentang`) | Pertahankan. Tambah pernyataan "tidak ada komponen proprietary" (runtime hanya OSM dan WMS MAGMA). |
| Dokumen penggunaan AI | Tiga kalimat di `/tentang` | Buat `docs/penggunaan-ai.md`: alat, bagian yang dibantu, tanggung jawab manusia, verifikasi. |
| Audit dependensi | Klaim di README, berkas mentah tidak ada | Simpan keluaran `bun audit` ke `docs/audit-dependensi.txt`. |
| `LICENSE` proyek | Tidak ada | Tambah (MIT atau Apache-2.0). Pastikan tidak bentrok dengan klausa pengalihan hak ekonomi. |
| `.env.example` bebas rahasia | Ada | Sinkronkan dengan variabel baru (plan 03, 04). |
| Surat pengalihan hak ekonomi | Tidak ada | Tanda tangan semua anggota. Tanyakan saluran pengiriman ke panitia. |
| Formulir: URL demo dan kredensial | Belum | Isi setelah plan 05. Tidak ada login, jadi kredensial tidak relevan. |

## README baru (isi minimal)

1. Ringkasan dan tagline "Petakan siapa yang terpapar, jangkau mereka tanpa internet."
2. Arsitektur: frontend, backend, tiga mode data, diagram singkat.
3. Peta lokasi bahan pengumpulan (dokumentasi, dokumen AI, lisensi, audit, tutorial demo, URL).
4. Kepatuhan: sumber MAGMA, disclaimer, status CAP `Test`/`Private`, WMS langsung, kredensial server-side, login 1x/jam, kuota, cache.
5. Cara menjalankan: dev lokal, mode `mock`, `replay`, `live`.
6. Kejujuran cakupan: apa yang selesai dan apa yang peta jalan (siklus pesan penuh, dashboard publik lanjutan; GeoReadiness bila plan 08 selesai).
7. Tautan ke repositori daring (`github.com/kkafi09/georeach`). Hapus kalimat "tidak ada repositori daring".
8. Lisensi dan atribusi.

## `.gitignore`

Keluarkan `/docs/` dari `.gitignore` setelah mengisinya hanya dengan dokumen yang memang boleh dikumpulkan. `docs/aturan-dan-klarifikasi.md` dan `docs/penyesuaian-prd-fsd.md` adalah catatan kerja: pindahkan ke luar repo atau biarkan lokal (nama berkas baru di `docs/kerja/` yang tetap di-ignore).

## Pengumpulan (23.20–23.50)

1. Verifikasi URL publik dari jaringan lain dan ponsel.
2. Unggah dokumentasi PDF dan dokumen AI.
3. Kirim surat hak ekonomi sesuai saluran panitia.
4. Isi formulir. Simpan bukti kirim.

## Kriteria selesai

- Semua baris di tabel berstatus Ada, kecuali yang bergantung pada pihak lain (surat, saluran panitia), yang dicatat terpisah.
- README tidak memuat klaim yang tidak sesuai kondisi kode.
