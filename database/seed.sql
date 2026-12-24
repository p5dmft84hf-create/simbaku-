-- SIMBAKU — Data Awal & Data Uji Skripsi (Tabel 4.7 + Laporan Stok Opname 10 Mei 2026)
USE simbaku_jjsteak;

-- Catatan: Ganti password hash di bawah dengan hasil `npm run hash-password -- passwordbaru`
-- Contoh hash bcrypt default di bawah adalah placeholder; jalankan script `scripts/seed-users.mjs`
-- untuk membuat akun admin (admin123) dan owner (owner123) dengan bcrypt asli.

INSERT IGNORE INTO bahan_baku (id_bahan, kode_bahan, nama_bahan, kategori, satuan, stok_minimum) VALUES
(1, 'BAR-001', 'Susu Cair Full Cream', 'Bar', 'liter', 8.00),
(2, 'BAR-002', 'Buah Semangka Segar', 'Bar', 'gram', 1500.00),
(3, 'BAR-003', 'Sirup Vanilla', 'Bar', 'ml', 750.00),
(4, 'BAR-004', 'Biji Kopi Espresso', 'Bar', 'gram', 1000.00),
(5, 'KTC-001', 'Daging Sapi Sirloin', 'Kitchen', 'gram', 4000.00),
(6, 'KTC-002', 'Daging Ayam Fillet', 'Kitchen', 'gram', 3500.00),
(7, 'KTC-003', 'Saus Lada Hitam', 'Kitchen', 'ml', 1200.00),
(8, 'KTC-004', 'Tepung Terigu Protein', 'Kitchen', 'gram', 2500.00);

-- Data uji persis Tabel 4.7 Skripsi (Susu Cair, acuan 12 Mei 2026)
INSERT IGNORE INTO batch (id_batch, id_bahan, no_batch, tanggal_masuk, tanggal_kedaluwarsa, jumlah_awal, sisa_stok, status) VALUES
(101, 1, 'BCH-101', '2026-05-02', '2026-05-20', 6.00, 6.00, 'tersedia'),
(102, 1, 'BCH-102', '2026-05-05', '2026-05-15', 4.00, 4.00, 'tersedia'),
(103, 1, 'BCH-103', '2026-05-08', '2026-05-30', 10.00, 10.00, 'tersedia'),
(104, 1, 'BCH-104', '2026-05-01', '2026-05-10', 3.00, 3.00, 'kedaluwarsa'),
(201, 2, 'SMK-0501', '2026-05-07', '2026-05-14', 2000.00, 1548.00, 'tersedia'),
(202, 2, 'SMK-0502', '2026-05-11', '2026-05-19', 2500.00, 2500.00, 'tersedia'),
(301, 3, 'SRP-2603', '2026-04-20', '2026-08-18', 1000.00, 620.00, 'tersedia'),
(401, 4, 'KPI-0412', '2026-04-28', '2026-07-30', 1500.00, 1180.00, 'tersedia'),
(501, 5, 'SRL-0504', '2026-05-04', '2026-05-16', 3000.00, 2150.00, 'tersedia'),
(502, 5, 'SRL-0510', '2026-05-10', '2026-05-24', 4500.00, 4500.00, 'tersedia'),
(601, 6, 'AYM-0506', '2026-05-06', '2026-05-17', 3800.00, 2940.00, 'tersedia'),
(701, 7, 'SLH-0418', '2026-04-18', '2026-06-15', 2000.00, 1460.00, 'tersedia'),
(801, 8, 'TPG-0325', '2026-03-25', '2026-09-20', 5000.00, 3850.00, 'tersedia');
