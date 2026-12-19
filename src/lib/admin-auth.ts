import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

// One shared password for the band, set as ADMIN_PASSWORD in Netlify's environment variables.
// Logging in sets a signed cookie for 7 days. The signature is keyed on the password,
// so changing ADMIN_PASSWORD logs everyone out.

export const COOKIE = 'sm_admin';
const MAX_AGE = 7 * 24 * 60 * 60;

const password = () => process.env.ADMIN_PASSWORD ?? '';
export const adminEnabled = () => password().length >= 8;

const key = () => createHash('sha256').update('senorita-miel-admin:' + password()).digest();
const sign = (exp: string) => createHmac('sha256', key()).update(exp).digest('base64url');

const same = (a: string, b: string) => {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
};

export const checkPassword = (given: string) => adminEnabled() && same(given, password());

export function newSession() {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  return {
    name: COOKIE,
    value: `${exp}.${sign(exp)}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: MAX_AGE,
  };
}

export function isAdmin() {
  if (!adminEnabled()) return false;
  const v = cookies().get(COOKIE)?.value ?? '';
  const [exp, sig] = v.split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return same(sig, sign(exp));
}

// Requests that change something must come from this same site (on top of the SameSite cookie).
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    return [new URL(req.url).host, req.headers.get('host'), req.headers.get('x-forwarded-host')].includes(host);
  } catch {
    return false;
  }
}
