import 'server-only';
import { cache } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { readBlob, writeBlob } from '@/lib/blobs';
import { defaultContent, withDefaults, type Content } from '@/lib/content';

const KEY = 'content.json';

// The content the site shows: the copy saved from /admin, or the defaults from site.ts.
// Read on every request (no build-time copy), so a save shows up on the next page view.
// If the storage can't be read, the site still renders with the defaults.
export const getContent = cache(async (): Promise<Content> => {
  noStore();
  try {
    const saved = await readBlob('content', KEY);
    return saved ? withDefaults(JSON.parse(saved.data.toString('utf8'))) : defaultContent;
  } catch (e) {
    console.error('No se pudo leer el contenido guardado, uso el de site.ts', e);
    return defaultContent;
  }
});

export async function saveContent(c: Content) {
  await writeBlob('content', KEY, Buffer.from(JSON.stringify(c)), 'application/json');
}
