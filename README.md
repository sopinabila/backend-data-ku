# Absensi Siswa

Aplikasi lokal React/Vite + Express untuk Sistem Informasi Absensi Siswa Tahfizh Plus Khoiru Ummah Tingkat TK Bogor Utara. Penyimpanan memakai MySQL 8+ melalui `mysql2/promise`, tanpa ORM. Gunakan data sintetis di `database/demoData.sql`; jangan masukkan catatan siswa nyata ke prototipe.

## Menjalankan

Gunakan Node.js 24.15 atau lebih baru. Database `absensi_siswa` harus sudah dibuat dan di-seed dari `database/demoData.sql`. Salin `.env.example` menjadi `.env`, isi kredensial lokal MySQL, lalu:

```powershell
cd backend
npm install
npm run db:check
npm run dev
```

UI tersedia di `http://127.0.0.1:5173/`, API di `http://127.0.0.1:3000/api/v1`. `db:check` hanya memeriksa koneksi dan tabel; tidak menjalankan ulang seed. `npm start` menjalankan API saja. Untuk konsistensi sesi antar-restart, isi `AUTH_TOKEN_SECRET` dengan secret acak lokal.

## Endpoint

- `GET /health`: liveness dan readiness MySQL.
- `GET /auth/setup-status`, `POST /auth/setup`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`: sesi Bearer; tidak ada akun bawaan.
- `GET /dashboard/summary`, `GET /metadata`.
- `GET /students`, `POST /students`; `GET /teachers`, `POST /teachers`; `GET /groups`, `POST /groups`.
- `GET /academic-years`, `POST /academic-years`: membuat tahun ajaran dan periode Ganjil serta Genap secara atomik.
- `GET /academic-periods`, `GET /academic-periods/active`, `PUT /academic-periods/:periodId/activate`: hanya satu periode aktif.
- `GET /attendance/daily?date=YYYY-MM-DD&groupId=...` untuk roster pencatatan; `PUT /attendance/daily` dengan `{date, periodId, entries:[{studentId, attendanceStatus}]}`.
- `GET /attendance?date=...&status=...&groupId=...&page=1&pageSize=20` untuk catatan tersimpan.
- `GET /attendance/:attendanceId`, `DELETE /attendance/:attendanceId` (Admin), histori `/students/:studentId/attendance-history`, dan rekap `/attendance/recap?periodId=...&view=student|group`.
- `GET /reports/attendance?periodId=...&groupId=...` dan `/reports/attendance/students/:studentId?periodId=...`.
- `GET /narratives?studentId=...`, `POST /narratives` dengan `{studentId, noteDate, narrativeText}`.
- `GET /users`, `POST /users` (Admin).
- Endpoint daftar master menerima `page` (default 1) dan `pageSize` (default 20, maksimum 100); siswa, kelompok, guru, dan akun juga menerima `search`/`status`, serta daftar periode menerima `academicYearId`. Respons daftar memakai `meta` berisi total dan jumlah halaman.
- `GET /dashboard/activity?page=1&pageSize=20` menampilkan audit metadata; Admin/Pimpinan melihat seluruh aktivitas dan Guru hanya aktivitas miliknya.

Semua respons memakai `{success,message,data,meta}`. Role dan cakupan kelas diperiksa di server. Master siswa/guru/kelompok mendukung `PATCH` dan `DELETE` lunak (ubah status menjadi Nonaktif); akun juga mendukung `PATCH`/`DELETE`. UI memberi aksi tambah, ubah nama, dan nonaktifkan pada tabel master.

## Pemeriksaan

```powershell
npm run db:check
npm run build
```

`database/schema.sql` hanya berisi DDL MySQL; `database/demoData.sql` berisi DDL dan seed ilustrasi. Keduanya tidak menghapus database. Jangan mengimpor ulang file demo ke database berisi data karena bagian INSERT seed dapat bentrok.

Audit menyimpan aktor, aksi, jenis/ID entitas, dan waktu tanpa menyimpan isi narasi atau kredensial. `db:check` menghapus audit yang lebih lama dari 365 hari dan sesi kedaluwarsa/dicabut yang lebih lama dari 90 hari.

## Verifikasi API terautentikasi

Siapkan Admin pertama dari layar setup UI atau biarkan skrip verifikasi memanggil `/auth/setup`. Untuk setup otomatis, isi variabel lingkungan `ADMIN_NAME`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` (12–128 karakter); jika Admin sudah ada, isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` untuk login. Jalankan `npm run verify:api` saat API dan MySQL `absensi_siswa` tersedia. Skrip menguji pagination, cakupan Guru, absensi, histori, rekap, laporan, narasi dan audit menggunakan fixture acak; semua fixture dan jejak auditnya dibersihkan dalam cleanup. Admin awal yang dibuat dipertahankan sebagai akun awal aplikasi.
