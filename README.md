# NusaCAT — Platform Tryout, Latihan & Duet SKD CPNS 2026 (CAT BKN)

Platform full-stack simulasi **CAT BKN SKD CPNS 2026** (acuan **KepmenPANRB Nomor 674 Tahun 2026**) berbasis **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + PostgreSQL + Prisma ORM** dengan **1.100 bank soal open-source tervalidasi** (10 Paket × 110 Soal), mode **Duet / Battle Room** real-time, **Admin Panel** lengkap, desain **mobile-first responsif (360px–1280px+)**, dan sistem **Anti-Kecurangan** berlapis.

---

## Fitur Utama

### 1. Aturan Penilaian Resmi SKD CPNS 2026 (Server-Side)
- **TWK (30 Soal)**: Benar `+5`, Salah `0`, Kosong `0` · Maks `150` · **Passing Grade: 65**
- **TIU (35 Soal)**: Benar `+5`, Salah `0`, Kosong `0` · Maks `175` · **Passing Grade: 80** (mendukung soal figural `pre` monospace & URL gambar)
- **TKP (45 Soal)**: Skala bobot permutasi unik `1–5` di tiap opsi A–E, Kosong `0` · Maks `225` · **Passing Grade: 166**
- **Kelulusan PG**: Wajib lulus ketiga subtes sekaligus (`TWK ≥ 65 AND TIU ≥ 80 AND TKP ≥ 166`), durasi **100 menit (6.000 detik)**.

### 2. Sistem Keamanan & Anti-Kecurangan Berlapis
- **Zero-Leakage Exam API**: Saat ujian `IN_PROGRESS`, endpoint `GET /api/attempts/[id]` sama sekali tidak memilih atau mengirim kunci jawaban (`correctKey`), bobot TKP (`scoreA..E`), maupun pembahasan (`explanation`).
- **Timer Server Anti-Reset**: Hitung mundur disinkronkan terhadap `startedAt` + `expiresAt` di server (`serverNow` clock-offset compensation). Refresh halaman tidak mereset waktu; habis waktu langsung auto-submit di server.
- **Proctoring Aktif Ruang Ujian CAT**:
  - Pakta Integritas pra-ujian & penegakan mode **Layar Penuh (Fullscreen)**.
  - Deteksi **Pindah Tab (`visibilitychange`)**, kehilangan fokus jendela (`window.blur`), keluar Fullscreen, dan **Multi-Tab (`BroadcastChannel`)**.
  - Blokir seleksi teks, klik kanan, copy/cut/paste, serta shortcut DevTools/View Source/PrintScreen.
  - Watermark diagonal identitas peserta pada layar ujian.
  - Pencatatan pelanggaran persisten ke tabel `AttemptViolation` di PostgreSQL, kebijakan **Auto-Submit saat mencapai batas pelanggaran**, serta **Lencana Integritas** di Rapor Hasil, Papan Skor Duet, dan Admin Monitor.

### 3. Tiga Mode Peserta (`USER`)
- **Mode Latihan (`/latihan`) & Bookmark (`/bookmark`)**: Filter kategori, 22 sub-materi, jumlah soal (10/20/30/50), stopwatch opsional, jawaban + bobot TKP 1–5 + pembahasan seketika, dan bookmark soal sulit.
- **Mode Tryout CAT (`/tryout`, `/ujian/[attemptId]`, `/hasil/[attemptId]`)**: 10 Paket Terkurasi (Paket 01–10) + generator **Acak Pintar 110 Soal** (memprioritaskan soal yang belum pernah dikerjakan), autosave real-time, navigator 110 nomor (mobile bottom-sheet drawer), analisis akurasi 22 sub-materi, dan pembahasan lengkap.
- **Mode Duet / Battle Room (`/duet`, `/duet/buat`, `/duet/gabung`, `/duet/[roomCode]`, `/duet/[roomCode]/hasil`)**: Format 110 soal/100m atau Sprint 55 soal/50m, mode default **Soal Acak Berbeda per Peserta** (anti-contek, komposisi tetap 30/35/45) atau Set Sama Urutan & Opsi Diacak, kode undangan 6 karakter, countdown serentak 3-2-1, Live Progress Bar, dan papan skor tie-breaker resmi (PG → Total → TKP → TIU → TWK → Durasi tercepat).
- **Dashboard (`/dashboard`), Riwayat + Grafik Tren Skor (`/riwayat`), Profil (`/profil`)**.

### 4. Admin Panel Lengkap (`/admin`, Khusus Role `ADMIN`)
- **Dashboard Admin (`/admin`)**: KPI bank soal, kesehatan kuota 10 paket, sebaran 22 sub-materi, dan statistik pelanggaran anti-cheat.
- **Manajemen Bank Soal (`/admin/soal`, `/tambah`, `/[id]/edit`)**: Search, filter multi-dimensi, pagination 20/50, form figural monospace + validasi live permutasi TKP `1–5`.
- **Import Massal & Export (`/admin/soal/import`)**: Upload langsung `data/bank_soal_skd_cpns_1100_validated.json`, `paket-01..10.json`, atau CSV dengan Dry-Run Validation Preview + Backup Export JSON/CSV.
- **Manajemen Paket (`/admin/paket`)**, **Manajemen User (`/admin/users`)**, dan **Monitor Duet Room & Log Anti-Cheat (`/admin/duet`)**.

---

## Panduan Setup & Menjalankan Lokal (SQLite — Tanpa Install Server DB!)

### 1. Prasyarat
- Node.js 20+ (`npm`)
- Database default menggunakan **SQLite (`prisma/dev.db`)** sehingga langsung jalan tanpa install PostgreSQL. *(Jika ingin deploy ke PostgreSQL Neon/Supabase, salin `prisma/schema.postgresql.prisma` ke `prisma/schema.prisma`.)*

### 2. Konfigurasi `.env`
Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
ADMIN_EMAIL="admin@nusacat.id"
ADMIN_PASSWORD="AdminCPNS2026!"
USER1_EMAIL="saputra@nusacat.id"
USER1_PASSWORD="SaputraCPNS2026!"
USER2_EMAIL="leoni@nusacat.id"
USER2_PASSWORD="LeoniCPNS2026!"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Install, Push Schema SQLite & Seed 1.100 Soal

```bash
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 4. Jalankan Development Server

```bash
npm run dev
```

Buka `http://localhost:3000`.

### Akun Tes Bawaan (Hasil Seed SQLite)
Tersedia tombol bantu isi form otomatis di halaman `/login` (mengisi input tanpa langsung login):

| Nama / Role | Email | Password |
| :--- | :--- | :--- |
| **Saputra (`USER`)** | `saputra@nusacat.id` | `SaputraCPNS2026!` |
| **Leoni (`USER`)** | `leoni@nusacat.id` | `LeoniCPNS2026!` |
| **Admin NusaCAT (`ADMIN`)** | `admin@nusacat.id` | `AdminCPNS2026!` |

---

## Deploy ke Vercel + Neon / Supabase

1. Buat database PostgreSQL gratis di [Neon](https://neon.tech) atau [Supabase](https://supabase.com) dan salin `DATABASE_URL`.
2. Push repository ini ke GitHub lalu impor proyek ke [Vercel](https://vercel.com).
3. Tambahkan Environment Variables di Vercel (`DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_APP_URL`).
4. Jalankan push schema & seed satu kali dari lokal menuju database produksi:
   ```bash
   DATABASE_URL="<PROD_DATABASE_URL>" npx prisma db push
   DATABASE_URL="<PROD_DATABASE_URL>" npx prisma db seed
   ```
5. Build command default Vercel (`npm run build`) otomatis menjalankan `prisma generate && next build`.

---

## Atribusi Lisensi Bank Soal (MIT License)

Bank soal 1.100 butir tervalidasi berasal dari repositori open-source **JalurASN** ([github.com/RokiFauziErenJaegar/jalurasn](https://github.com/RokiFauziErenJaegar/jalurasn)) di bawah **MIT License** (`Copyright © 2026 Roki Fauzi`, lihat file `LICENSE_MIT_JalurASN.txt`). Platform ini menghormati prinsip pembuat bank soal untuk tidak menjual janji kelulusan dan menjaga akses belajar gratis bagi seluruh pejuang CPNS.
