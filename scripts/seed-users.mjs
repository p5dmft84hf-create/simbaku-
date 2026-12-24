import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const port = Number(process.env.DB_PORT || 3306);
const useSsl = process.env.DB_SSL === 'true' || port === 4000;

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'simbaku_jjsteak',
  ...(useSsl ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {})
});

const adminHash = await bcrypt.hash('admin123', 10);
const ownerHash = await bcrypt.hash('owner123', 10);

await pool.query(
  `INSERT INTO pengguna (nama_pengguna, username, password, peran)
   VALUES (?, ?, ?, ?), (?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE password = VALUES(password)`,
  ['Agung Rizki Partogi', 'admin', adminHash, 'Admin', 'Owner JJ Steak', 'owner', ownerHash, 'Owner']
);

console.log('Akun admin & owner berhasil dibuat (bcrypt).');
await pool.end();
