import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getPool } from '@/lib/db';
import { createSessionToken, setSessionCookie } from '@/lib/auth';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export async function POST(req) {
  try {
    const parsed = loginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Username dan password wajib diisi.' }, { status: 400 });
    }
    const { username, password } = parsed.data;
    const [rows] = await getPool().query(
      'SELECT id_pengguna, nama_pengguna, username, password, peran FROM pengguna WHERE username = ? LIMIT 1',
      [username.trim()]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json({ error: 'Username atau kata sandi salah.' }, { status: 401 });
    }
    const token = await createSessionToken(user);
    const res = NextResponse.json({
      user: {
        id_pengguna: user.id_pengguna,
        nama_pengguna: user.nama_pengguna,
        username: user.username,
        peran: user.peran
      }
    });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
    }
    console.error('[LOGIN]', err);
    return NextResponse.json({ error: 'Terjadi kesalahan server saat login.' }, { status: 500 });
  }
}
