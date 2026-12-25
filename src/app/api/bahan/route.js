import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { todayWIB } from '@/lib/date';

const bahanSchema = z.object({
  kode_bahan: z
    .string()
    .trim()
    .min(2, 'Kode bahan minimal 2 karakter.')
    .max(20, 'Kode bahan maksimal 20 karakter.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Kode bahan hanya boleh huruf, angka, tanda hubung (-), atau garis bawah (_) tanpa spasi.'),
  nama_bahan: z.string().trim().min(1, 'Nama bahan wajib diisi.').max(100, 'Nama bahan maksimal 100 karakter.'),
  kategori: z.enum(['Kitchen', 'Bar']),
  satuan: z
    .string()
    .trim()
    .min(1, 'Satuan wajib diisi.')
    .max(20, 'Satuan maksimal 20 karakter.')
    .regex(/^[^\d]+$/, 'Satuan tidak boleh berisi angka (contoh: gram, liter, ml, ikat, pcs).'),
  stok_minimum: z.number().min(0, 'Stok minimum tidak boleh negatif.')
});

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const hariIni = todayWIB();
    const [rows] = await getPool().query(`
      SELECT
        m.id_bahan, m.kode_bahan, m.nama_bahan, m.kategori, m.satuan, m.stok_minimum,
        COALESCE(SUM(CASE WHEN b.status = 'tersedia' AND b.tanggal_kedaluwarsa >= ? THEN b.sisa_stok ELSE 0 END), 0) AS total_layak,
        COALESCE(SUM(CASE WHEN b.status = 'kedaluwarsa' OR (b.sisa_stok > 0 AND b.tanggal_kedaluwarsa < ?) THEN b.sisa_stok ELSE 0 END), 0) AS total_expired
      FROM bahan_baku m
      LEFT JOIN batch b ON b.id_bahan = m.id_bahan
      GROUP BY m.id_bahan, m.kode_bahan, m.nama_bahan, m.kategori, m.satuan, m.stok_minimum
      ORDER BY m.kode_bahan ASC
    `, [hariIni, hariIni]);
    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error('[BAHAN GET]', err);
    return NextResponse.json({ error: 'Gagal memuat data bahan baku.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await req.json();
    const parsed = bahanSchema.safeParse({ ...body, stok_minimum: Number(body.stok_minimum) });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Input bahan baku tidak valid.' },
        { status: 400 }
      );
    }

    const { kode_bahan, nama_bahan, kategori, satuan, stok_minimum } = parsed.data;
    const [result] = await getPool().query(
      'INSERT INTO bahan_baku (kode_bahan, nama_bahan, kategori, satuan, stok_minimum) VALUES (?, ?, ?, ?, ?)',
      [kode_bahan.trim().toUpperCase(), nama_bahan.trim(), kategori, satuan.trim(), stok_minimum]
    );
    return NextResponse.json({ id_bahan: result.insertId }, { status: 201 });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Kode bahan sudah terdaftar.' }, { status: 409 });
    }
    console.error('[BAHAN POST]', err);
    return NextResponse.json({ error: 'Gagal menyimpan bahan baku.' }, { status: 500 });
  }
}
