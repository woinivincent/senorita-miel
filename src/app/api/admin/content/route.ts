import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { checkContent } from '@/lib/content';
import { getContent, saveContent } from '@/lib/content-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: 'Sesión vencida: volvé a entrar' }, { status: 401 });
  return NextResponse.json(await getContent(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'Sesión vencida: volvé a entrar' }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Pedido inválido' }, { status: 403 });
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Pedido inválido' }, { status: 400 });
  }
  const r = checkContent(raw);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  try {
    await saveContent(r.content);
  } catch (e) {
    console.error('No se pudo guardar el contenido', e);
    return NextResponse.json({ error: 'No se pudo guardar. Probá de nuevo en un rato.' }, { status: 502 });
  }
  return NextResponse.json(r.content);
}
