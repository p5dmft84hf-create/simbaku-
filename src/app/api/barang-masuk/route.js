import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { todayWIB, round2 } from '@/lib/date';

const masukSchema = z.object({
  id_bahan: z.number().int().positive(),
  no_batch: z.string().min(1).max(30),
  tanggal_masuk: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tanggal_kedaluwarsa: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  jumlah: z.number().positive(),
  keterangan: z.string().optional().default('')
});

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const [rows] = await getPool().query(`
      SELECT bm.id_masuk,
             DATE_FORMAT(bm.tanggal_masuk, '%Y-%m-%d') AS tanggal_masuk,
             bm.jumlah, bm.keterangan,
             b.no_batch, m.nama_bahan, m.satuan
      FROM barang_masuk bm
      JOIN batch b ON b.id_batch = bm.id_batch
      JOIN bahan_baku m ON m.id_bahan = b.id_bahan
      ORDER BY bm.id_masuk DESC
    `);
    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error('[BARANG MASUK GET]', err);
    return NextResponse.json({ error: 'Gagal memuat riwayat bahan masuk.' }, { status: 500 });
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

  const parsed = masukSchema.safeParse({
    ...raw,
    id_bahan: Number(raw.id_bahan),
    jumlah: Number(raw.jumlah)
  });
  if (!parsed.success) return NextResponse.json({ error: 'Input bahan masuk tidak valid.' }, { status: 400 });

  const { id_bahan, no_batch, tanggal_masuk, tanggal_kedaluwarsa, jumlah, keterangan } = parsed.data;
  const qty = round2(jumlah);
  if (!Number.isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: 'Jumlah bahan masuk harus lebih dari 0.' }, { status: 400 });
  }
  if (tanggal_kedaluwarsa < tanggal_masuk) {
    return NextResponse.json({ error: 'Tanggal kedaluwarsa tidak boleh lebih awal dari tanggal masuk.' }, { status: 400 });
  }
  if (tanggal_kedaluwarsa < todayWIB()) {
    return NextResponse.json({ error: 'Tanggal kedaluwarsa tidak boleh sudah lewat dari hari ini.' }, { status: 400 });
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [batchRes] = await conn.query(
      `INSERT INTO batch (id_bahan, no_batch, tanggal_masuk, tanggal_kedaluwarsa, jumlah_awal, sisa_stok, status)
       VALUES (?, ?, ?, ?, ?, ?, 'tersedia')`,
      [id_bahan, no_batch.trim().toUpperCase(), tanggal_masuk, tanggal_kedaluwarsa, qty, qty]
    );
    await conn.query(
      `INSERT INTO barang_masuk (id_batch, id_pengguna, tanggal_masuk, jumlah, keterangan)
       VALUES (?, ?, ?, ?, ?)`,
      [batchRes.insertId, auth.user.id_pengguna, tanggal_masuk, qty, keterangan]
    );
    await conn.commit();
    return NextResponse.json({ id_batch: batchRes.insertId, ok: true }, { status: 201 });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Nomor batch sudah dipakai pada bahan baku ini.' }, { status: 409 });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return NextResponse.json({ error: 'Bahan baku tidak ditemukan.' }, { status: 404 });
    }
    console.error('[BARANG MASUK POST]', err);
    return NextResponse.json({ error: 'Gagal menyimpan barang masuk.' }, { status: 500 });
  } finally {
    conn.release();
  }
}
