# SIMBAKU — Backend Next.js + MySQL (Restoran JJ Steak)

Paket ini berisi implementasi **backend produksi** sesuai rancangan **Bab IV Skripsi** (Tabel 4.19–4.27):
- **7 tabel MySQL** dengan *foreign key*, *unique constraint*, *check constraint*, dan indeks FEFO.
- **Autentikasi aman** menggunakan `bcryptjs` + JWT cookie `HttpOnly` (`jose`).
- **Kontrol akses berbasis peran** (`Admin` dan `Owner`).
- **Algoritma alokasi FEFO atomik** dengan transaksi SQL & `SELECT ... FOR UPDATE` (`src/lib/fefo.js`).
- **Validasi server-side** memakai `zod`.

## Cara Menjalankan di Laptop (Gratis)

1. Ekstrak folder ini lalu jalankan:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` dan sesuaikan kredensial MySQL lokal Anda (XAMPP / Laragon / MySQL Server).
3. Impor file database ke MySQL / phpMyAdmin:
   - `database/schema.sql`
   - `database/seed.sql`
4. Buat akun awal (`admin` / `admin123` dan `owner` / `owner123`) dengan hash bcrypt asli:
   ```bash
   node scripts/seed-users.mjs
   ```
5. Jalankan server:
   ```bash
   npm run dev
   ```

## Deploy Gratis ke Internet
- **Hosting Next.js:** Vercel (Hobby Free Plan)
- **Database MySQL gratis:** TiDB Cloud Serverless atau Aiven Free MySQL
- Masukkan variabel lingkungan dari `.env.example` ke dashboard Vercel.
- 
