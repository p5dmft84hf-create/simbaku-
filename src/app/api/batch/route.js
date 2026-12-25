import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { todayWIB } from '@/lib/date';

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const hariIni = todayWIB();
    const [rows] = await getPool().query(
      `SELECT
        b.id_batch, b.id_bahan, b.no_batch,
        DATE_FORMAT(b.tanggal_masuk, '%Y-%m-%d') AS tanggal_masuk,
        DATE_FORMAT(b.tanggal_kedaluwarsa, '%Y-%m-%d') AS tanggal_kedaluwarsa,
        b.jumlah_awal, b.sisa_stok,
        CASE
          WHEN b.sisa_stok <= 0 THEN 'habis'
          WHEN b.status = 'kedaluwarsa' OR b.tanggal_kedaluwarsa < ? THEN 'kedaluwarsa'
          ELSE b.status
        END AS status,
        m.kode_bahan, m.nama_bahan, m.kategori, m.satuan
      FROM batch b
      JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      ORDER BY b.tanggal_kedaluwarsa ASC, b.tanggal_masuk ASC, b.id_batch ASC`,
      [hariIni]
    );
    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error('[BATCH GET]', err);
    return NextResponse.json({ error: 'Gagal memuat data batch.' }, { status: 500 });
  }
}
