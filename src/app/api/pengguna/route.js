import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

const userSchema = z.object({
  nama_pengguna: z.string().min(1).max(100),
  username: z.string().min(3).max(50),
  password: z.string().min(6),
  peran: z.enum(['Admin', 'Owner'])
});

export async function GET() {
  const auth = await requireAuth(['Admin']);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const [rows] = await getPool().query(
      'SELECT id_pengguna, nama_pengguna, username, peran, created_at FROM pengguna ORDER BY id_pengguna ASC'
    );
    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error('[PENGGUNA GET]', err);
    return NextResponse.json({ error: 'Gagal memuat daftar pengguna.' }, { status: 500 });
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

  const parsed = userSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Input pengguna tidak valid (password min. 6 karakter).' }, { status: 400 });

  try {
    const hash = await bcrypt.hash(parsed.data.password, 10);
    const [res] = await getPool().query(
      'INSERT INTO pengguna (nama_pengguna, username, password, peran) VALUES (?, ?, ?, ?)',
      [parsed.data.nama_pengguna.trim(), parsed.data.username.trim(), hash, parsed.data.peran]
    );
    return NextResponse.json({ id_pengguna: res.insertId }, { status: 201 });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Username sudah terdaftar.' }, { status: 409 });
    }
    console.error('[PENGGUNA POST]', err);
    return NextResponse.json({ error: 'Gagal menambahkan pengguna.' }, { status: 500 });
  }
}
