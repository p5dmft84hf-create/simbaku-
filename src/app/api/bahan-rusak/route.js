import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { round2 } from '@/lib/date';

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

  try {
    const [rows] = await getPool().query(`
      SELECT br.id_rusak,
             DATE_FORMAT(br.tanggal, '%Y-%m-%d') AS tanggal,
             br.jumlah, br.jenis, br.keterangan,
             b.no_batch, m.nama_bahan, m.satuan
      FROM bahan_rusak br
      JOIN batch b ON b.id_batch = br.id_batch
      JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      ORDER BY br.id_rusak DESC
    `);
    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error('[BAHAN RUSAK GET]', err);
    return NextResponse.json({ error: 'Gagal memuat riwayat bahan rusak.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  let raw;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = rusakSchema.safeParse({
    ...raw,
    id_batch: Number(raw.id_batch),
    jumlah: Number(raw.jumlah)
  });
  if (!parsed.success) return NextResponse.json({ error: 'Input bahan rusak tidak valid.' }, { status: 400 });

  const { id_batch, tanggal, jumlah, jenis, keterangan } = parsed.data;
  const qty = round2(jumlah);
  if (!Number.isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: 'Jumlah bahan rusak harus lebih dari 0.' }, { status: 400 });
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [batches] = await conn.query('SELECT sisa_stok FROM batch WHERE id_batch = ? FOR UPDATE', [id_batch]);
    if (!batches.length) {
      await conn.rollback();
      return NextResponse.json({ error: 'Batch tidak ditemukan.' }, { status: 404 });
    }
    const sisa = Number(batches[0].sisa_stok);
    if (qty > sisa) {
      await conn.rollback();
      return NextResponse.json({ error: `Jumlah melebihi sisa stok batch (${sisa}).` }, { status: 422 });
    }
    const sisaBaru = round2(sisa - qty);
    await conn.query(
      `UPDATE batch SET sisa_stok = ?, status = IF(? = 0, 'habis', status) WHERE id_batch = ?`,
      [sisaBaru, sisaBaru, id_batch]
    );
    await conn.query(
      'INSERT INTO bahan_rusak (id_batch, id_pengguna, tanggal, jumlah, jenis, keterangan) VALUES (?, ?, ?, ?, ?, ?)',
      [id_batch, auth.user.id_pengguna, tanggal, qty, jenis, keterangan]
    );
    await conn.commit();
    return NextResponse.json({ ok: true, sisa_baru: sisaBaru }, { status: 201 });
  } catch (err) {
    await conn.rollback();
    console.error('[BAHAN RUSAK POST]', err);
    return NextResponse.json({ error: 'Gagal menyimpan laporan bahan rusak.' }, { status: 500 });
  } finally {
    conn.release();
  }
}
