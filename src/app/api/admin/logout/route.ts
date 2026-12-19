import { NextResponse } from 'next/server';
import { COOKIE, sameOrigin } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Pedido inválido' }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: COOKIE, value: '', path: '/', maxAge: 0 });
  return res;
}
