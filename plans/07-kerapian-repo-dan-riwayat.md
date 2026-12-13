# 07 — Kerapian repo dan riwayat commit

Status: Bagian B selesai. Bagian C (tulis ulang riwayat) disetujui pemilik, dijalankan setelah semua pekerjaan selesai, belum dijalankan. Induk: [01](01-mvp-final-replay-dan-kerapian.md). Pelaksana: agen utama. Jendela: 22.45–23.20 WIB, hanya bila plan 05 sudah hijau.

## Temuan audit

- Tidak ada rahasia di riwayat. Tidak ada biner besar (terbesar `THIRD-PARTY-NOTICES.txt`, 311 KB).
- 12 commit. Bising: dua commit "restore monitoring list page removed by mistake" (`d6700e1`, `fd8a346`), commit CI yang menyelipkan penghapusan `MonitoringListPage.tsx` dan plan lama 006 (`2be28b4`, `34d689f`), tiga commit kecil CI/fix, dan commit pertama `ab0fd17` yang terlalu besar.
- `plans/` berisi 25 berkas, 14 aktif, banyak menyebut gempa/tsunami/gerakan tanah dan berstatus "UI saja" yang sudah usang.
- `bruno/` memuat folder Gempa Bumi dan Gerakan Tanah. Sah sebagai referensi API, boleh dipertahankan dengan satu kalimat di README.

## Bagian A — tanpa risiko (selalu dikerjakan)

1. Hapus rujukan gempa/tsunami yang tersisa di kode dan konten (plan 04 butir 3).
2. Tulis ulang README, tambah LICENSE, simpan dokumen (plan 06).
3. Satu commit pembersihan di atas riwayat sekarang, pesan bermakna.

## Bagian B — `plans/` (diputuskan: pilihan b, sudah dijalankan)

- **(a)** Keluarkan `plans/` dari pelacakan (`git rm -r --cached plans`) dan masukkan `/plans/` ke `.gitignore`. Salinan lokal tetap ada. Paling rapi untuk juri.
- **(b)** Simpan hanya `plans/README.md` dan plan 01–07, hapus sisanya. Plan usang dibuang.

## Bagian C — tulis ulang riwayat (DISETUJUI pemilik 13 Des 2026, belum dijalankan)

Pemilik sudah menyetujui penulisan ulang. Dijalankan **paling akhir**, setelah kode berhenti berubah dan CI/deploy hijau, karena force-push ke `dev` memicu deploy ulang.

### Status persiapan
- Backup sudah ada: branch `backup/dev-pra-rapi` (titik `2e47210`) sudah didorong ke `origin`.
- Subagent backend dan frontend harus sudah selesai dan tidak ada perubahan yang belum terkumpul.

### Prasyarat (semua harus benar sebelum langkah 1)
1. Pohon kerja lengkap: `apps/api`, perubahan `apps/web`, README, LICENSE, `docs/`, plan 01–07 sudah final.
2. `bun run lint`, `tsc --noEmit`, `bun run test:cap`, dan `bun test` di `apps/api` hijau secara lokal.
3. Tidak ada rahasia: `git grep -iE "secret_key|bearer |app[_-]?id"` tidak menemukan nilai kredensial, `scripts/snapshot/.token` tidak ter-track.
4. Pemilik memberi aba-aba akhir ("push") karena force-push memicu deploy.

### Langkah
1. Snapshot pohon akhir: `git stash -u` tidak dipakai. Cukup `git add -A` pada branch kerja lalu catat hash pohon: `git write-tree` (disebut `T_AKHIR`).
2. Buat branch yatim baru: `git checkout --orphan dev-rapi`, lalu `git rm -rf --cached .` agar indeks kosong. Berkas di disk tidak dihapus.
3. Bangun delapan commit dengan `git add <path>` bertahap, urut:

   | # | Pesan commit | Isi |
   | :-- | :-- | :-- |
   | 1 | `chore: kerangka proyek, lisensi, dan konfigurasi dasar` | `.gitignore`, `LICENSE`, `package.json`, `bun.lock`, `.env.example`, `.dockerignore` |
   | 2 | `feat(web): fondasi aplikasi, komponen UI, dan peta Leaflet` | `apps/web` kerangka, `components/ui`, `GeoMap`, `Shell`, `style.css`, aset |
   | 3 | `feat(web): data gunung api, label sumber, dan disclaimer` | `lib/api`, `Data.tsx`, `Dashboard`, `Volcanoes`, `Atlas`, mock |
   | 4 | `feat(web): analisis keterpaparan, sasaran BTS, dan simulasi CAP 1.2` | `Exposure`, `Targets`, `Messages`, `cap.ts`, `scripts/cap.test.ts` |
   | 5 | `feat(web): cek fakta, edukasi, tutorial demo, dan halaman tentang` | `Facts`, `compare.ts`, `Education`, `About`, `Tour`, `content/` |
   | 6 | `feat(api): backend dengan mode mock, replay, dan live` | `apps/api/**` termasuk `data/snapshots` |
   | 7 | `ci: Docker, workflow deploy, dan provisioning Coolify` | `.github/workflows`, `apps/*/Dockerfile`, `deploy/`, `scripts/coolify` |
   | 8 | `docs: README, dokumen AI, dokumentasi, audit, dan rencana kerja` | `README.md`, `docs/`, `plans/`, `bruno/`, `THIRD-PARTY-NOTICES.txt`, `licenses.json` |

   Pembagian berkas bisa berbeda sedikit sesuai isi akhir. Aturannya: setiap berkas masuk tepat satu commit, tidak ada commit yang menambah lalu menghapus hal yang sama, dan tiap commit sebisa mungkin dapat dibangun (`tsc` hijau) bila berurutan. Bila pemisahan bertahap membuat commit antara tidak dapat dibangun, gabungkan commit 2–5 menjadi satu `feat(web)`.
4. Identitas: `git -c user.name=kafi -c user.email=kafi.dev27@gmail.com commit --date="<tanggal 13 Des 2026>"`. Tanpa trailer `Co-authored-by` dan tanpa atribusi AI.
5. Verifikasi pohon: `git diff --stat backup/dev-pra-rapi dev-rapi` harus hanya menunjukkan perubahan yang disengaja (berkas yang dibuang plan lama dan penambahan baru). Bandingkan dengan `T_AKHIR`: `git rev-parse dev-rapi^{tree}` harus sama dengan `T_AKHIR`. Bila tidak sama, berhenti dan perbaiki.
6. Uji bersih: `git stash` tidak perlu. Klon sementara dari `dev-rapi` ke folder baru lalu jalankan `bun install --frozen-lockfile`, `lint`, `tsc`, `test:cap`, `bun test` (apps/api).
7. Pemilik memberi aba-aba akhir, lalu: `git branch -M dev-rapi dev` (setelah memindahkan `dev` lama menjadi cadangan lokal) dan `git push --force-with-lease origin dev`.
8. Pantau CI dan smoke test. Bila merah dan waktu sempit: `git push --force origin backup/dev-pra-rapi:dev` untuk memulihkan.

### Risiko dan mitigasi
| Risiko | Mitigasi |
| :-- | :-- |
| Pohon hasil berbeda dari sebelumnya | Perbandingan hash pohon di langkah 5 |
| Commit antara tidak dapat dibangun | Gabungkan commit `feat(web)` bila perlu |
| Force-push memicu deploy bermasalah | Backup branch di remote dan perintah pemulihan di langkah 8 |
| Orang lain menarik branch | Hanya pemilik yang bekerja di repo ini; tanyakan sebelum langkah 7 |
| Kehabisan waktu | Lewati Bagian C seluruhnya. Cukup satu commit pembersihan di atas riwayat sekarang |

## Kriteria selesai

- Bagian A dan B selesai, CI hijau.
- Bagian C hanya dengan persetujuan, dengan backup yang sudah didorong dan diff pohon kosong.
- `git log --oneline` terbaca bermakna dan tidak ada rahasia di riwayat (`git log -p -G "secret|token|app.?id"` tidak menemukan nilai).
