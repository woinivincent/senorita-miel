import { NextResponse } from 'next/server';
import { adminEnabled, checkPassword, newSession, sameOrigin } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!adminEnabled()) return NextResponse.json({ error: 'El panel no está configurado (falta ADMIN_PASSWORD)' }, { status: 501 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Pedido inválido' }, { status: 403 });
  let password = '';
  try {
    const body = (await req.json()) as { password?: unknown };
    if (typeof body?.password === 'string') password = body.password;
  } catch {
    /* empty or not JSON: wrong password */
  }
  if (!checkPassword(password)) {
    // Slow down guessing
    await new Promise((r) => setTimeout(r, 900));
    return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(newSession());
  return res;
}
