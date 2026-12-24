import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { allocateFefoWithLock } from '@/lib/fefo';

const keluarSchema = z.object({
  id_bahan: z.number().int().positive(),
  jumlah: z.number().positive(),
  tanggal_keluar: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bagian: z.enum(['kitchen', 'bar']),
  keterangan: z.string().optional().default('')
});

export async function GET() {
  const auth = await requireAuth(['Admin', 'Owner']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [rows] = await getPool().query(`
    SELECT bk.id_keluar, bk.tanggal_keluar, bk.jumlah, bk.bagian, bk.keterangan,
           b.no_batch, m.nama_bahan, m.satuan
    FROM barang_keluar bk
    JOIN batch b ON b.id_batch = bk.id_batch
    JOIN bahan_baku m ON m.id_bahan = b.id_bahan
    ORDER BY bk.id_keluar DESC
  `);
  return NextResponse.json({ data: rows });
}

export async function POST(req) {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const raw = await req.json();
  const parsed = keluarSchema.safeParse({
    ...raw,
    id_bahan: Number(raw.id_bahan),
    jumlah: Number(raw.jumlah)
  });
  if (!parsed.success) return NextResponse.json({ error: 'Input bahan keluar tidak valid.' }, { status: 400 });

  try {
    const result = await allocateFefoWithLock({
      idBahan: parsed.data.id_bahan,
      jumlahDiminta: parsed.data.jumlah,
      tanggalKeluar: parsed.data.tanggal_keluar,
      bagian: parsed.data.bagian,
      keterangan: parsed.data.keterangan,
      idPengguna: auth.user.id_pengguna
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode || 500 });
  }
}
