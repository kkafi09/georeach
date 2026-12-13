# 04 — Frontend: penyesuaian akhir MVP

Status: Selesai 13 Des 2026. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: subagent B. Jendela: 20.50–22.10 WIB. Menggantikan plan lama 020 dan 022 untuk sisa pekerjaan.

## Tujuan

Menyambungkan UI ke backend tiga mode, memenuhi syarat kepatuhan minimal, membersihkan sisa fokus lama, dan menyelesaikan P0 yang paling murah. Bila waktu habis, potong dari butir paling bawah.

## Daftar kerja (berurutan)

### 1. Label dan disclaimer (K8)
- Footer satu baris di mode `mock` dengan teks pada plan 01 bagian 3.
- Badge kecil "Simulasi" di judul halaman Pantauan dan Pesan CAP. Banner besar tetap tersembunyi (kebutuhan rekaman).
- Footer tetap tampil di ponsel (sekarang hanya lengket di layar `lg`).
- Mode `replay`/`api`: sumber "MAGMA Indonesia, PVMBG" dan waktu pembaruan wajib tampil di setiap panel data (komponen `Attribution` sudah mendukung).

### 2. Sambungan data
- `client.ts` membaca header `X-Data-Source` dan `X-Data-Freshness`. Label kesegaran jujur: replay tampil "Data rekaman, diambil [waktu]".
- Ganti pemakaian konstanta `mock` di delapan berkas (`Dashboard`, `Targets`, `Messages`, `Exposure`, `Data`, `ZoneMap`, `PopulationChart`, `GeoMap`) dengan pembacaan sumber dari respons, supaya label mengikuti mode sebenarnya.
- `wms` tetap langsung dari browser (K6) dan dimuat hanya bila online.

### 3. Pembersihan sisa fokus lama
- `main.tsx`: hapus redirect `gempa`, `tsunami`, `gerakan-tanah`.
- `events.ts`: hapus field `tsunami`. `types.ts`: hapus `berpotensi_tsunami`. `mock/index.ts`: hapus mock kajian gempa. Perubahan `types.ts` hanya penghapusan field yang tidak dipakai atau dibuat opsional.
- `content/siaga.md`: ganti paragraf gempa dan tsunami dengan konten gunung api.
- Hapus komponen mati (`components/Map.tsx` bila hanya re-export). Tidak boleh ada `console.log`, TODO, atau kode mati.

### 4. Salinan UI yang menyesatkan
- Tombol "Teruskan ke pihak berwenang" menjadi "Unduh XML Test".
- Kalimat "Asumsi satu ponsel per jiwa" diberi keterangan bahwa itu estimasi jangkauan, bukan kepastian penerimaan.
- Nama "Prioritas inspeksi" di Keterpaparan diganti sampai ada metode IPS (lihat butir 7).

### 5. Mode operator demo
- Toggle peran "Operator demo / Publik". Halaman Pesan CAP hanya aktif untuk operator. Berlabel jelas sebagai sandbox.

### 6. Mode stale yang bisa diperagakan
- Tombol/parameter demo yang membuat data tampil kedaluwarsa. Saat bukti stale, tombol "Simulasikan siaran" ditolak dengan alasan (demo langkah 8).

### 7. P0 murah-sedang (bila ada waktu)
- Rentang populasi `r_min / r_base / r_max` dengan keterangan jendela waktu.
- IPS GeoShield sederhana: skor berbasis jarak dan kritikalitas fasilitas, dengan alasan yang ditampilkan dan status "belum dinilai" bila data tidak ada.
- Kanal alternatif GeoRelay untuk blind spot (daftar kanal, tanpa kirim).

### Dipotong malam ini
GeoReadiness (dikerjakan di [plan 08](08-geo-readiness.md)), siklus pesan DRAFT→EXPIRED dengan persetujuan dua langkah, dashboard publik lanjutan. Dicatat sebagai peta jalan di README.

## Berkas Docker dan env
- `apps/web/Dockerfile`: ganti `VITE_USE_MOCK=true` menjadi `VITE_DATA_MODE=api`, hapus `VITE_WMS_URL=/api/wms`.
- `apps/web/.env.example`: sinkron dengan variabel di atas.

## Pemeriksaan wajib setiap butir
- `bun run lint`, `npx tsc --noEmit`, `bun run test:cap`.
- Screenshot halaman yang berubah (Beranda, Gunung Api, Pesan CAP, Cek Fakta) dan periksa visual.
- Tidak ada perubahan visual selain yang ada di daftar. Tidak ada polesan baru (pelajaran dari revisi "slop" sebelumnya).

## Kriteria selesai
- UI memakai backend di mode `api` dan menampilkan label sumber sesuai respons.
- Tidak ada rujukan gempa/tsunami di kode atau konten.
- Butir 1–6 selesai. Butir 7 hanya bila waktu ada.
