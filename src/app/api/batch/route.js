import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const [rows] = await getPool().query(`
      SELECT
        b.id_batch, b.id_bahan, b.no_batch,
        DATE_FORMAT(b.tanggal_masuk, '%Y-%m-%d') AS tanggal_masuk,
        DATE_FORMAT(b.tanggal_kedaluwarsa, '%Y-%m-%d') AS tanggal_kedaluwarsa,
        b.jumlah_awal, b.sisa_stok, b.status,
        m.kode_bahan, m.nama_bahan, m.kategori, m.satuan
      FROM batch b
      JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      ORDER BY b.tanggal_kedaluwarsa ASC, b.tanggal_masuk ASC, b.id_batch ASC
    `);
    return NextResponse.json({ data: rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
