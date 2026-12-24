import mysql from 'mysql2/promise';

const globalForDb = globalThis;

export function getPool() {
  if (!globalForDb.__simbakuPool) {
    const port = Number(process.env.DB_PORT || 3306);
    const useSsl = process.env.DB_SSL === 'true' || port === 4000;

    globalForDb.__simbakuPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'simbaku_jjsteak',
      ...(useSsl ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {}),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      decimalNumbers: true
    });
  }
  return globalForDb.__simbakuPool;
}
