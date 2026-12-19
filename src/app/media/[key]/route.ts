import { readBlob } from '@/lib/blobs';

export const dynamic = 'force-dynamic';

// Photos uploaded from the admin panel. Each upload gets a new name, so they can be cached for good.
export async function GET(_req: Request, { params }: { params: { key: string } }) {
  if (!/^[a-z0-9]+-[a-f0-9]{12}\.(jpg|png|webp)$/.test(params.key)) return new Response('Not found', { status: 404 });
  const file = await readBlob('media', params.key).catch(() => null);
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
