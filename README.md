# GEOREACH

Petakan siapa yang terpapar, jangkau mereka tanpa internet.

Prototipe untuk MAGMA API Hackathon 2026: sistem pendukung keputusan dan simulasi penyampaian informasi gunung api untuk BPBD dan relawan, dengan skenario Merapi. Alurnya: membaca status dan laporan aktivitas gunung api, memeriksa perkiraan penduduk dan fasilitas di sekitar gunung, memilih menara seluler (BTS), menyusun pesan CAP 1.2, lalu mencobanya pada simulasi ponsel.

> Aplikasi ini bukan kanal peringatan resmi PVMBG dan tidak berafiliasi dengan PVMBG. Informasi resmi: [magma.esdm.go.id](https://magma.esdm.go.id). Tidak ada pesan yang dikirim ke operator seluler atau ponsel. Data penduduk, fasilitas, BTS, zona sasaran, dan checklist kesiapan adalah data sintetis.

- Demo publik: <https://georeach.kafi.gg>
- Tutorial interaktif: <https://georeach.kafi.gg/?demo=1>
- Repositori: <https://github.com/kkafi09/georeach>

## Cakupan

**Tersedia:**

- Daftar, status, dan laporan terakhir gunung api dari data MAGMA Indonesia, PVMBG; peta dan peta publik.
- Analisis keterpaparan Merapi (sintetis) dengan rentang penduduk dan prioritas inspeksi (IPS).
- Pilihan BTS, perkiraan jangkauan dan blind spot, serta saran kanal alternatif.
- Pesan CAP 1.2 `Test`/`Private`: status DRAFT, APPROVED, DISPATCHED, CANCELLED, dan EXPIRED dengan persetujuan dua langkah, disimpan di browser; pengiriman ditolak bila data kedaluwarsa. Simulasi ponsel.
- Cek fakta status gunung, kesiapan desa (`/kesiapan`), dan edukasi.

**Batasan:**

- Peran Publik dan Operator hanya pilihan demo di browser, bukan autentikasi. Belum ada penyimpanan atau audit di server.
- Layer zona WMS MAGMA bersifat opsional dan belum terbukti tampil dari semua jaringan.
- Riwayat level gunung api belum ada, jadi hasil cek fakta "usang" belum muncul.
- Mode `live` diuji dengan klien tiruan, belum terhadap layanan MAGMA asli.

**Peta jalan:** login operator dan audit di server, GeoShield dan GeoRelay lengkap, data lapangan penduduk, fasilitas, dan BTS, dashboard publik, serta pengiriman nyata ke operator. Rencana rinci ada di [plans/](plans/README.md).

## Menjalankan

Kebutuhan: Bun 1.4.5 dan Node.js 24.

```sh
bun install
cd apps/web && bun run dev    # mode mock, tanpa backend
```

Mode `replay` dan `live` serta cara Docker ada di [docs/operasional.md](docs/operasional.md).

## Dokumen

| Bahan | Lokasi |
| :-- | :-- |
| Dokumentasi singkat | [docs/dokumentasi.pdf](docs/dokumentasi.pdf) ([sumber](docs/dokumentasi.md)) |
| Operasional, mode data, kepatuhan MAGMA | [docs/operasional.md](docs/operasional.md) |
| Penggunaan AI | [docs/penggunaan-ai.md](docs/penggunaan-ai.md) |
| Komponen dan lisensi | [docs/komponen-dan-lisensi.md](docs/komponen-dan-lisensi.md), halaman `/tentang` |
| Audit dependensi | [docs/audit-dependensi.txt](docs/audit-dependensi.txt) |
| Backend | [apps/api/README.md](apps/api/README.md) |
| Lisensi proyek | [LICENSE](LICENSE) |

## Lisensi dan atribusi

Kode proyek berlisensi [MIT](LICENSE), pemegang hak Tim GEOREACH. Bila bertentangan dengan klausa pengalihan hak ekonomi panitia, ketentuan lomba yang diikuti.

Peta dasar © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data ODbL. Layer zona dari WMS publik MAGMA Indonesia, PVMBG. [WorldPop](https://api.worldpop.org/v3/media) dan [OpenCelliD](https://docs.opencellid.org/docs/attribution) hanya rujukan metode; datasetnya tidak disalin.
