---
description: Guardrails database SQLite/PostgreSQL, autentikasi anti-redirect-loop, dan UX tombol bantu tes login untuk NusaCAT.
---

# Aturan Proyek NusaCAT

1. **Database Ganda (Lokal SQLite + Siap Serverless PostgreSQL)**:
   - Pertahankan SQLite (`prisma/schema.prisma`, `DATABASE_URL="file:./dev.db"`) sebagai default lokal yang langsung jalan tanpa server DB.
   - Jangan gunakan opsi query khusus PostgreSQL seperti `mode: "insensitive"` atau `skipDuplicates` pada `createMany` saat datasource aktif adalah SQLite.
   - Setiap perubahan model di `prisma/schema.prisma` wajib disinkronkan juga ke `prisma/schema.postgresql.prisma`.

2. **Tombol Bantu Login Tes (Form-Fill Only)**:
   - Pada halaman `/login`, tombol bantu akun tes (`Saputra`, `Leoni`, `Admin`) **HANYA boleh mengisi input email & password** dan menampilkan pesan konfirmasi — **JANGAN pernah langsung melakukan auto-submit/auto-login**.

3. **Auth Middleware Anti Redirect-Loop**:
   - Jangan melakukan auto-redirect keluar dari `/login` atau `/register` di dalam Edge `middleware.ts` hanya berdasarkan validitas tanda tangan JWT (karena jika database di-reset/berpindah, cookie lama yang user-nya sudah tidak ada di DB akan menyebabkan `ERR_TOO_MANY_REDIRECTS`).

4. **UI/UX Mobile Ringkas (Minimalis Teks)**:
   - Gunakan copy UI yang sangat singkat (maks 1 kalimat pendek; tombol cukup 1–2 kata seperti `Simpan`, `Masuk`, `Daftar`, `Mulai`, `Latih`, `Keluar`).
   - Wajib pakai `whitespace-nowrap` pada tombol header & logo agar tidak pernah pecah menjadi 2 baris di layar HP 360px.
