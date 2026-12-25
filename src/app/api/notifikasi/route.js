import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { todayWIB } from '@/lib/date';

export async function GET(req) {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const url = new URL(req.url);
  const rawDays = Number(url.searchParams.get('days') || process.env.DEFAULT_WARNING_DAYS || 7);
  const warningDays = Number.isFinite(rawDays)
    ? Math.min(90, Math.max(1, Math.floor(rawDays)))
    : 7;

  try {
    const hariIni = todayWIB();

    const [expired] = await getPool().query(`
      SELECT b.id_batch, b.no_batch,
             DATE_FORMAT(b.tanggal_kedaluwarsa, '%Y-%m-%d') AS tanggal_kedaluwarsa,
             b.sisa_stok, m.nama_bahan, m.satuan
      FROM batch b JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      WHERE b.sisa_stok > 0 AND b.tanggal_kedaluwarsa < ?
      ORDER BY b.tanggal_kedaluwarsa ASC
    `, [hariIni]);

    const [nearExpiry] = await getPool().query(`
      SELECT b.id_batch, b.no_batch,
             DATE_FORMAT(b.tanggal_kedaluwarsa, '%Y-%m-%d') AS tanggal_kedaluwarsa,
             b.sisa_stok, m.nama_bahan, m.satuan,
             DATEDIFF(b.tanggal_kedaluwarsa, ?) AS sisa_hari
      FROM batch b JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      WHERE b.sisa_stok > 0 AND b.status = 'tersedia'
        AND b.tanggal_kedaluwarsa >= ?
        AND DATEDIFF(b.tanggal_kedaluwarsa, ?) <= ?
      ORDER BY b.tanggal_kedaluwarsa ASC
    `, [hariIni, hariIni, hariIni, warningDays]);

    const [lowStock] = await getPool().query(`
      SELECT m.id_bahan, m.kode_bahan, m.nama_bahan, m.satuan, m.stok_minimum,
             COALESCE(SUM(CASE WHEN b.status = 'tersedia' AND b.tanggal_kedaluwarsa >= ? THEN b.sisa_stok ELSE 0 END), 0) AS total_layak
      FROM bahan_baku m
      LEFT JOIN batch b ON b.id_bahan = m.id_bahan
      GROUP BY m.id_bahan, m.kode_bahan, m.nama_bahan, m.satuan, m.stok_minimum
      HAVING total_layak <= m.stok_minimum
    `, [hariIni]);

    return NextResponse.json({ warningDays, expired, nearExpiry, lowStock });
  } catch (err) {
    console.error('[NOTIFIKASI GET]', err);
    return NextResponse.json({ error: 'Gagal memuat notifikasi.' }, { status: 500 });
  }
}
