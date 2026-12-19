import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/admin-auth';
import { writeBlob } from '@/lib/blobs';

export const dynamic = 'force-dynamic';

const MAX = 5 * 1024 * 1024; // the panel shrinks photos before sending, so they are well under this
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Checks the first bytes too, so only real JPEG, PNG or WebP files are stored.
function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'Sesión vencida: volvé a entrar' }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Pedido inválido' }, { status: 403 });
  let file: File | null = null;
  try {
    const f = (await req.formData()).get('file');
    if (f instanceof File) file = f;
  } catch {
    /* not a form */
  }
  if (!file) return NextResponse.json({ error: 'No llegó ninguna foto' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'La foto pesa demasiado (máximo 5 MB)' }, { status: 413 });
  const data = Buffer.from(await file.arrayBuffer());
  const type = sniff(data);
  if (!type) return NextResponse.json({ error: 'Tiene que ser una foto JPG, PNG o WebP' }, { status: 415 });
  const key = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${TYPES[type]}`;
  try {
    await writeBlob('media', key, data, type);
  } catch (e) {
    console.error('No se pudo guardar la foto', e);
    return NextResponse.json({ error: 'No se pudo guardar la foto. Probá de nuevo.' }, { status: 502 });
  }
  return NextResponse.json({ url: `/media/${key}` });
}
