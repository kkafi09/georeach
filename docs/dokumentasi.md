# GEOREACH: Dokumentasi Singkat

Petakan siapa yang terpapar, jangkau mereka tanpa internet.

MAGMA API Hackathon 2026. Repositori: <https://github.com/kkafi09/georeach>. Demo publik: <https://georeach.kafi.gg>. Tutorial interaktif: <https://georeach.kafi.gg/?demo=1>.

> Aplikasi ini bukan kanal peringatan resmi PVMBG. Informasi resmi: magma.esdm.go.id.

## 1. Tujuan

Saat akses internet terganggu, BPBD dan relawan perlu mengetahui siapa yang mungkin belum terjangkau informasi. GEOREACH adalah prototipe sistem pendukung keputusan dan simulasi penyampaian informasi gunung api. Aplikasi menghubungkan status dan laporan aktivitas dengan perkiraan penduduk, fasilitas, dan menara seluler, lalu memperagakan pesan Cell Broadcast. Skenario demo adalah Gunung Merapi.

Tidak ada pesan yang benar-benar dikirim. Aplikasi tidak memprediksi kejadian.

## 2. Fitur yang tersedia

| Fitur | Halaman | Isi | Data |
| :-- | :-- | :-- | :-- |
| Pantauan gunung api | `/`, `/gunung-api` | Jumlah per level, daftar, laporan aktivitas dan rekomendasi | Sesuai mode data |
| Peta | `/peta`, `/publik` | Penanda gunung api, filter, gunung terdekat, layer WMS opsional | Sesuai mode data |
| Analisis keterpaparan | `/analisis/MER` | Penduduk dengan rentang r_min/r_base/r_max, fasilitas, jalan, urutan prioritas inspeksi (IPS), unduh CSV | Sintetis |
| Zona dan BTS | `/sasaran/MER` | Pilih BTS, perkiraan jangkauan dan blind spot, saran kanal alternatif (sirene, radio komunitas, relawan) | Sintetis |
| Pesan CAP | `/pesan` | Draf Indonesia atau Inggris, XML CAP 1.2 `Test`/`Private`, siklus DRAFT, APPROVED, DISPATCHED, CANCELLED, EXPIRED dengan persetujuan dua langkah, simulasi ponsel, jejak di perangkat | Simulasi |
| Cek fakta | `/cek-fakta` | Membandingkan klaim status satu gunung dengan laporan terakhir; klaim prediksi tidak dinilai | Sesuai mode data |
| Kesiapan desa | `/kesiapan` | Skor DRS lima dimensi untuk empat desa, peta, ubah checklist | Sintetis |
| Edukasi | `/edukasi` | Panduan kesiapsiagaan, tas siaga, glosarium | Teks rujukan |

IPS dan DRS adalah hitungan simulasi untuk peragaan, bukan penilaian kerusakan, keselamatan, atau peringkat resmi. DRS keseluruhan tidak diterbitkan bila ada butir yang belum diketahui atau kedaluwarsa (lebih dari 30 hari).

## 3. Arsitektur

```
Browser
  |-- aplikasi React (disajikan nginx) -- /api --> backend Bun + Hono
  |                                                  |-- replay: berkas rekaman
  |                                                  `-- live: API MAGMA (login, token, cache, kuota)
  |-- tile OpenStreetMap
  `-- WMS publik MAGMA (opsional, langsung dari browser)
```

Backend menyediakan `GET /api/snapshot` dengan bentuk data yang sama untuk semua mode, `GET /api/status`, dan `GET /api/health`.

| Mode | Sumber | Memanggil API MAGMA |
| :-- | :-- | :-- |
| `mock` | Fixture sintetis, berlabel data simulasi | Tidak |
| `replay` (bawaan) | Rekaman respons API MAGMA, diambil 13 Des 2026 | Tidak |
| `live` | API MAGMA; bila gagal memakai cache lalu rekaman | Ya |

Mode `live` mengambil tiga endpoint: daftar gunung api, status, dan laporan aktivitas (VAR). Data penduduk, fasilitas, BTS, dan zona sasaran sintetis pada semua mode.

## 4. Alur demo Merapi

Buka alamat aplikasi dengan `/?demo=1` atau tekan tombol **Demo**. Tutorial lima langkah selalu memakai data simulasi.

1. **Beranda.** Baca ringkasan, lalu tekan Berikutnya.
2. **Peta.** Buka penanda Merapi dan baca laporan aktivitas contoh.
3. **Keterpaparan.** Bandingkan perkiraan penduduk dan fasilitas di empat desa simulasi.
4. **Zona dan BTS.** Lepas satu BTS dan amati perubahan blind spot. Sisakan minimal satu BTS.
5. **Pesan CAP.** Pilih peran "Operator demo", tinjau sasaran, susun pesan, lihat tab CAP XML, setujui, lalu kirim simulasi dengan konfirmasi kedua. Notifikasi muncul di ponsel tiruan. Pesan terkirim dapat dibatalkan.

Langkah tambahan di luar tutorial:

- Di Pesan CAP, tekan "Demo: buat data kedaluwarsa". Persetujuan dan pengiriman simulasi ditolak.
- Di Cek Fakta, tekan "Isi contoh" lalu "Bandingkan".
- Di Kesiapan (peran Operator demo), ubah satu jawaban menjadi "Tidak diketahui". DRS desa tersebut berubah menjadi "Tidak tersedia".

Untuk melihat data rekaman MAGMA, buka aplikasi ter-deploy **tanpa** `?demo=1`. Sumber tampil di halaman dan di footer.

## 5. Kepatuhan

- Data dari MAGMA diberi sumber "MAGMA Indonesia, PVMBG" dan waktu. Data sintetis berlabel simulasi.
- Level dan rekomendasi ditampilkan seperti yang diterima.
- Disclaimer "Aplikasi ini bukan kanal peringatan resmi PVMBG" tampil di aplikasi.
- CAP berstatus `Test` dengan `scope` `Private`.
- WMS publik dipanggil langsung oleh browser, hanya layer gunung api `ga_rek` dan `KRB_GA_2023_KSP`, URL-nya diatur saat build dan aktif secara bawaan pada image frontend.
- Kredensial hanya di server. Login berhasil paling banyak sekali per jam, percobaan gagal ditunda 7 menit, berhenti pada 429/403 sesuai `Retry-After`.
- Kuota 60 permintaan per menit dan 5.000 per hari, jeda minimal 3 detik, cache server bawaan 600 detik.
- Server memakai header keamanan, daftar origin CORS tanpa wildcard, dan pembatasan permintaan per IP.
- Tidak ada logo PVMBG, Badan Geologi, atau ESDM yang dipakai sebagai identitas aplikasi.

## 6. Keterbatasan

- Penduduk, fasilitas, BTS, zona, dan checklist adalah data sintetis, bukan kondisi lapangan.
- Jangkauan BTS adalah perkiraan sederhana (satu ponsel per jiwa); cakupan radio tidak diukur dan penerimaan pesan tidak dijamin.
- Data rekaman menggambarkan saat pengambilan, bukan kondisi terkini, dan tidak ditandai kedaluwarsa agar alur simulasi tetap dapat diperagakan.
- Layer WMS MAGMA belum terbukti tampil dari semua jaringan.
- Riwayat level gunung api belum ada, jadi hasil cek fakta "usang" belum muncul.
- Mode `live` diuji dengan klien tiruan; belum ada catatan pengujian terhadap layanan asli.
- Peran Publik dan Operator demo bukan autentikasi.
- Daftar pesan, jejak, dan perubahan checklist tersimpan hanya di browser; belum ada audit di server.
- Belum dibuat (peta jalan): login operator dan audit di server, GeoShield dan GeoRelay lengkap, dashboard publik lanjutan, data lapangan dan analisis spasial, pengiriman nyata ke operator.

## 7. Cara menjalankan

Kebutuhan: Bun 1.4.5, Node.js 24, dan Docker untuk mode dengan backend.

Mode `mock`:

```
bun install
cd apps/web
bun run dev
```

Mode `replay`, dari akar proyek:

```
docker build -f apps/api/Dockerfile -t georeach-api .
docker build -f apps/web/Dockerfile -t georeach-web .
docker network create georeach
docker run -d --name georeach-api --network georeach georeach-api
docker run --rm --network georeach -e BACKEND_HOST=georeach-api -p 8080:80 georeach-web
```

Buka `http://localhost:8080`. Cara menjalankan mode `live` dan pemeriksaan ada di `docs/operasional.md`.

## Komponen dan lisensi

Kode proyek berlisensi MIT (Tim GEOREACH, 2026), disetujui pemilik tim. Ketentuan pengalihan hak ekonomi lomba tetap berlaku. Komponen pihak ketiga: `docs/komponen-dan-lisensi.md`. Penggunaan AI: `docs/penggunaan-ai.md`. Audit dependensi: `docs/audit-dependensi.txt`.
