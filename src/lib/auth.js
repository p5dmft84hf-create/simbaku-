import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'simbaku_session';

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET wajib diset (minimal 32 karakter) di production.');
    }
    return new TextEncoder().encode('dev-only-secret-change-in-production-32chars');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user) {
  return new SignJWT({
    sub: String(user.id_pengguna),
    username: user.username,
    nama_pengguna: user.nama_pengguna,
    peran: user.peran
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(getSecret());
}

export async function getSessionUser() {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] });
    return {
      id_pengguna: Number(payload.sub),
      username: payload.username,
      nama_pengguna: payload.nama_pengguna,
      peran: payload.peran
    };
  } catch {
    return null;
  }
}

export async function requireAuth(allowedRoles = ['Admin', 'Owner']) {
  const user = await getSessionUser();
  if (!user) {
    return { error: 'Silakan login terlebih dahulu.', status: 401 };
  }
  if (!allowedRoles.includes(user.peran)) {
    return { error: 'Akses ditolak untuk peran Anda.', status: 403 };
  }
  return { user };
}

export function setSessionCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0
  });
}
