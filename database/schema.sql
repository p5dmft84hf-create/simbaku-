-- SIMBAKU — Skema Database MySQL (Sesuai Bab IV Tabel 4.19 s.d. 4.26)
CREATE DATABASE IF NOT EXISTS simbaku_jjsteak
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE simbaku_jjsteak;

-- Tabel 4.19: pengguna
CREATE TABLE IF NOT EXISTS pengguna (
  id_pengguna INT(11) NOT NULL AUTO_INCREMENT,
  nama_pengguna VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  peran ENUM('Admin', 'Owner') NOT NULL DEFAULT 'Owner',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pengguna),
  UNIQUE KEY uq_pengguna_username (username)
) ENGINE=InnoDB;

-- Tabel 4.20: bahan_baku
CREATE TABLE IF NOT EXISTS bahan_baku (
  id_bahan INT(11) NOT NULL AUTO_INCREMENT,
  kode_bahan VARCHAR(20) NOT NULL,
  nama_bahan VARCHAR(100) NOT NULL,
  kategori ENUM('Kitchen', 'Bar') NOT NULL,
  satuan VARCHAR(20) NOT NULL,
  stok_minimum DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id_bahan),
  UNIQUE KEY uq_bahan_kode (kode_bahan),
  CHECK (stok_minimum >= 0)
) ENGINE=InnoDB;

-- Tabel 4.21: batch
CREATE TABLE IF NOT EXISTS batch (
  id_batch INT(11) NOT NULL AUTO_INCREMENT,
  id_bahan INT(11) NOT NULL,
  no_batch VARCHAR(30) NOT NULL,
  tanggal_masuk DATE NOT NULL,
  tanggal_kedaluwarsa DATE NOT NULL,
  jumlah_awal DECIMAL(10,2) NOT NULL,
  sisa_stok DECIMAL(10,2) NOT NULL,
  status ENUM('tersedia', 'habis', 'kedaluwarsa') NOT NULL DEFAULT 'tersedia',
  PRIMARY KEY (id_batch),
  UNIQUE KEY uq_batch_bahan_nomor (id_bahan, no_batch),
  KEY idx_batch_fefo (id_bahan, tanggal_kedaluwarsa, tanggal_masuk),
  CONSTRAINT fk_batch_bahan FOREIGN KEY (id_bahan)
    REFERENCES bahan_baku (id_bahan) ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK (jumlah_awal > 0),
  CHECK (sisa_stok >= 0 AND sisa_stok <= jumlah_awal),
  CHECK (tanggal_kedaluwarsa >= tanggal_masuk)
) ENGINE=InnoDB;

-- Tabel 4.22: barang_masuk
CREATE TABLE IF NOT EXISTS barang_masuk (
  id_masuk INT(11) NOT NULL AUTO_INCREMENT,
  id_batch INT(11) NOT NULL,
  id_pengguna INT(11) NOT NULL,
  tanggal_masuk DATE NOT NULL,
  jumlah DECIMAL(10,2) NOT NULL,
  keterangan TEXT NULL,
  PRIMARY KEY (id_masuk),
  CONSTRAINT fk_masuk_batch FOREIGN KEY (id_batch)
    REFERENCES batch (id_batch) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_masuk_pengguna FOREIGN KEY (id_pengguna)
    REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK (jumlah > 0)
) ENGINE=InnoDB;

-- Tabel 4.23: barang_keluar
CREATE TABLE IF NOT EXISTS barang_keluar (
  id_keluar INT(11) NOT NULL AUTO_INCREMENT,
  id_batch INT(11) NOT NULL,
  id_pengguna INT(11) NOT NULL,
  tanggal_keluar DATE NOT NULL,
  jumlah DECIMAL(10,2) NOT NULL,
  bagian ENUM('kitchen', 'bar') NOT NULL,
  keterangan TEXT NULL,
  PRIMARY KEY (id_keluar),
  CONSTRAINT fk_keluar_batch FOREIGN KEY (id_batch)
    REFERENCES batch (id_batch) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_keluar_pengguna FOREIGN KEY (id_pengguna)
    REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK (jumlah > 0)
) ENGINE=InnoDB;

-- Tabel 4.24: bahan_rusak
CREATE TABLE IF NOT EXISTS bahan_rusak (
  id_rusak INT(11) NOT NULL AUTO_INCREMENT,
  id_batch INT(11) NOT NULL,
  id_pengguna INT(11) NOT NULL,
  tanggal DATE NOT NULL,
  jumlah DECIMAL(10,2) NOT NULL,
  jenis ENUM('rusak', 'kedaluwarsa', 'terbuang') NOT NULL,
  keterangan TEXT NULL,
  PRIMARY KEY (id_rusak),
  CONSTRAINT fk_rusak_batch FOREIGN KEY (id_batch)
    REFERENCES batch (id_batch) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_rusak_pengguna FOREIGN KEY (id_pengguna)
    REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK (jumlah > 0)
) ENGINE=InnoDB;

-- Tabel 4.25: notifikasi
CREATE TABLE IF NOT EXISTS notifikasi (
  id_notifikasi INT(11) NOT NULL AUTO_INCREMENT,
  id_bahan INT(11) NOT NULL,
  id_batch INT(11) NULL,
  jenis ENUM('mendekati_kedaluwarsa', 'kedaluwarsa', 'stok_minimum') NOT NULL,
  pesan TEXT NOT NULL,
  tanggal DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('belum_dibaca', 'sudah_dibaca') NOT NULL DEFAULT 'belum_dibaca',
  PRIMARY KEY (id_notifikasi),
  KEY idx_notifikasi_status_tgl (status, tanggal),
  CONSTRAINT fk_notif_bahan FOREIGN KEY (id_bahan)
    REFERENCES bahan_baku (id_bahan) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notif_batch FOREIGN KEY (id_batch)
    REFERENCES batch (id_batch) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
