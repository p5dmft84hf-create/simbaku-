import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(req) {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const url = new URL(req.url);
  const warningDays = Math.max(1, Number(url.searchParams.get('days') || process.env.DEFAULT_WARNING_DAYS || 7));

  const [expired] = await getPool().query(`
    SELECT b.id_batch, b.no_batch, b.tanggal_kedaluwarsa, b.sisa_stok, m.nama_bahan, m.satuan
    FROM batch b JOIN bahan_baku m ON m.id_bahan = b.id_bahan
    WHERE b.sisa_stok > 0 AND b.tanggal_kedaluwarsa < CURRENT_DATE
    ORDER BY b.tanggal_kedaluwarsa ASC
  `);

  const [nearExpiry] = await getPool().query(`
    SELECT b.id_batch, b.no_batch, b.tanggal_kedaluwarsa, b.sisa_stok, m.nama_bahan, m.satuan,
           DATEDIFF(b.tanggal_kedaluwarsa, CURRENT_DATE) AS sisa_hari
    FROM batch b JOIN bahan_baku m ON m.id_bahan = b.id_bahan
    WHERE b.sisa_stok > 0 AND b.status = 'tersedia'
      AND b.tanggal_kedaluwarsa >= CURRENT_DATE
      AND DATEDIFF(b.tanggal_kedaluwarsa, CURRENT_DATE) <= ?
    ORDER BY b.tanggal_kedaluwarsa ASC
  `, [warningDays]);

  const [lowStock] = await getPool().query(`
    SELECT m.id_bahan, m.kode_bahan, m.nama_bahan, m.satuan, m.stok_minimum,
           COALESCE(SUM(CASE WHEN b.status = 'tersedia' AND b.tanggal_kedaluwarsa >= CURRENT_DATE THEN b.sisa_stok ELSE 0 END), 0) AS total_layak
    FROM bahan_baku m
    LEFT JOIN batch b ON b.id_bahan = m.id_bahan
    GROUP BY m.id_bahan, m.kode_bahan, m.nama_bahan, m.satuan, m.stok_minimum
    HAVING total_layak <= m.stok_minimum
  `);

  return NextResponse.json({ warningDays, expired, nearExpiry, lowStock });
}
