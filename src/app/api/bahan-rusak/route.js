import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

const rusakSchema = z.object({
  id_batch: z.number().int().positive(),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  jumlah: z.number().positive(),
  jenis: z.enum(['rusak', 'kedaluwarsa', 'terbuang']),
  keterangan: z.string().optional().default('')
});

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [rows] = await getPool().query(`
    SELECT br.id_rusak, br.tanggal, br.jumlah, br.jenis, br.keterangan,
           b.no_batch, m.nama_bahan, m.satuan
    FROM bahan_rusak br
    JOIN batch b ON b.id_batch = br.id_batch
    JOIN bahan_baku m ON m.id_bahan = b.id_bahan
    ORDER BY br.id_rusak DESC
  `);
  return NextResponse.json({ data: rows });
}

export async function POST(req) {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const raw = await req.json();
  const parsed = rusakSchema.safeParse({
    ...raw,
    id_batch: Number(raw.id_batch),
    jumlah: Number(raw.jumlah)
  });
  if (!parsed.success) return NextResponse.json({ error: 'Input bahan rusak tidak valid.' }, { status: 400 });

  const { id_batch, tanggal, jumlah, jenis, keterangan } = parsed.data;
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [batches] = await conn.query('SELECT sisa_stok FROM batch WHERE id_batch = ? FOR UPDATE', [id_batch]);
    if (!batches.length) {
      await conn.rollback();
      return NextResponse.json({ error: 'Batch tidak ditemukan.' }, { status: 404 });
    }
    const sisa = Number(batches[0].sisa_stok);
    if (jumlah > sisa) {
      await conn.rollback();
      return NextResponse.json({ error: `Jumlah melebihi sisa stok batch (${sisa}).` }, { status: 422 });
    }
    const sisaBaru = Math.round((sisa - jumlah) * 100) / 100;
    await conn.query(
      'UPDATE batch SET sisa_stok = ?, status = IF(? = 0, "habis", status) WHERE id_batch = ?',
      [sisaBaru, sisaBaru, id_batch]
    );
    await conn.query(
      'INSERT INTO bahan_rusak (id_batch, id_pengguna, tanggal, jumlah, jenis, keterangan) VALUES (?, ?, ?, ?, ?, ?)',
      [id_batch, auth.user.id_pengguna, tanggal, jumlah, jenis, keterangan]
    );
    await conn.commit();
    return NextResponse.json({ ok: true, sisa_baru: sisaBaru }, { status: 201 });
  } catch (err) {
    await conn.rollback();
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    conn.release();
  }
}
