# Koleksi Bruno — MAGMA Open API v2

Dikonversi dari dokumentasi Postman publik (44 request, 15 folder) ke format Bruno (`.bru`). Deskripsi endpoint ada di tab **Docs** tiap request.

## Cara pakai
1. Bruno → *Open Collection* → pilih folder `bruno/magma-api`.
2. Pilih environment **Local**, isi `app-id` dan `app-secret` (ditandai secret, **tidak** tersimpan di file/repo).
3. Jalankan `Authentication/Login` **sekali**. Token otomatis tersimpan ke variabel `token` dan dipakai request lain.
4. Endpoint `Geospatial API` dan `Common Alerting Protocol (CAP)` tidak butuh token.

## Batas penggunaan (dari dokumentasi)
- Login: 1 sukses/jam, 10 gagal/jam per `app_id`. Jangan login ulang sebelum perlu.
- `/api/v2/*`: 60 request/menit dan 5.000 request/hari (reset 00:00 UTC) per `app_id`. Lewat batas → 429 + `Retry-After`, jangan retry dalam loop.
- Aturan lomba: cache wajib, tanpa polling < 3 detik, hanya endpoint yang ada di dokumentasi ini.

## Masa berlaku
Kredensial hanya berlaku sampai **14 Des 2026 pukul 07.00 WIB** (finalis sampai penilaian akhir). Satu tim, satu pasang kredensial, jangan dibagikan ke luar tim.

## Catatan
- `url` di environment (`https://vsi.esdm.go.id/data`) terverifikasi: login dan panggilan baca berhasil pada 13 Des 2026.
- Contoh respons dari Postman tidak disalin. Parameter path (mis. `:code`) dibiarkan kosong, isi saat menjalankan.
- Jangan commit nilai `app-id`, `app-secret`, atau `token`.

## Layer WMS untuk tim (workspace `pmbgi`)
Pakai format `pmbgi:<nama_layer>` pada parameter `layers` di `Geospatial API/WMS Layer`. Contoh di dokumentasi memakai workspace lain (`stakeholder_pvmbg`), abaikan.

| Layer | Isi |
| :-- | :-- |
| `KRB_GA_2023_KSP` | KRB Gunungapi |
| `ga_rek` | Peta Zona Rekomendasi Gunungapi |
| `zkgt_indonesia` | Zona kerentanan gerakan tanah |
| `krb_gempa_bumi_indonesia` | KRB gempa bumi |
| `krb_tsunami_indonesia` | KRB tsunami |
| `peta_potensi_tsunami_indonesia` | Peta potensi tsunami |
| `prakiraan_{year}_{month}` | Prakiraan bulanan, mis. `prakiraan_2026_12` (bulan tanpa nol di depan) |

Kolom Isi untuk `zkgt_indonesia` adalah tebakan dari namanya, belum dikonfirmasi panitia. Daftar layer lainnya dari panitia.
