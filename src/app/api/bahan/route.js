import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

const bahanSchema = z.object({
  kode_bahan: z.string().min(1).max(20),
  nama_bahan: z.string().min(1).max(100),
  kategori: z.enum(['Kitchen', 'Bar']),
  satuan: z.string().min(1).max(20),
  stok_minimum: z.number().min(0)
});

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [rows] = await getPool().query(`
    SELECT
      m.id_bahan, m.kode_bahan, m.nama_bahan, m.kategori, m.satuan, m.stok_minimum,
      COALESCE(SUM(CASE WHEN b.status = 'tersedia' AND b.tanggal_kedaluwarsa >= CURRENT_DATE THEN b.sisa_stok ELSE 0 END), 0) AS total_layak,
      COALESCE(SUM(CASE WHEN b.status = 'kedaluwarsa' OR (b.sisa_stok > 0 AND b.tanggal_kedaluwarsa < CURRENT_DATE) THEN b.sisa_stok ELSE 0 END), 0) AS total_expired
    FROM bahan_baku m
    LEFT JOIN batch b ON b.id_bahan = m.id_bahan
    GROUP BY m.id_bahan, m.kode_bahan, m.nama_bahan, m.kategori, m.satuan, m.stok_minimum
    ORDER BY m.kode_bahan ASC
  `);
  return NextResponse.json({ data: rows });
}

export async function POST(req) {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json();
  const parsed = bahanSchema.safeParse({ ...body, stok_minimum: Number(body.stok_minimum) });
  if (!parsed.success) return NextResponse.json({ error: 'Input bahan baku tidak valid.' }, { status: 400 });

  try {
    const { kode_bahan, nama_bahan, kategori, satuan, stok_minimum } = parsed.data;
    const [result] = await getPool().query(
      'INSERT INTO bahan_baku (kode_bahan, nama_bahan, kategori, satuan, stok_minimum) VALUES (?, ?, ?, ?, ?)',
      [kode_bahan.trim().toUpperCase(), nama_bahan.trim(), kategori, satuan.trim(), stok_minimum]
    );
    return NextResponse.json({ id_bahan: result.insertId }, { status: 201 });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Kode bahan sudah terdaftar.' }, { status: 409 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
