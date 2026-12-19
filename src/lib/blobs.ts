import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getStore } from '@netlify/blobs';

// Storage for the admin panel: the edited content and the uploaded photos.
// On Netlify it uses Netlify Blobs (nothing to set up). Anywhere without a Blobs environment
// (`next dev`, `next start` on your machine) it falls back to files in `.data/`, so the panel
// can be tried locally. Any other Blobs error is thrown, never silently written to disk.

type Kind = 'content' | 'media';
export type Stored = { data: Buffer; contentType: string };

const LOCAL_DIR = path.join(process.cwd(), '.data');

function blobStore(kind: Kind) {
  try {
    // Strong consistency: a save is visible on the very next page view.
    return getStore({ name: `senorita-miel-${kind}`, consistency: 'strong' });
  } catch (e) {
    if (e instanceof Error && e.name === 'MissingBlobsEnvironmentError') return null;
    throw e;
  }
}

// Keys are made by this app (content.json or random media names): no slashes or dots to climb out.
const safeKey = (key: string) => {
  if (!/^[a-z0-9][a-z0-9._-]{0,120}$/i.test(key) || key.includes('..')) throw new Error('Bad key');
  return key;
};

const localPath = (kind: Kind, key: string) => path.join(LOCAL_DIR, kind, safeKey(key));

export async function readBlob(kind: Kind, key: string): Promise<Stored | null> {
  const store = blobStore(kind);
  if (store) {
    const r = await store.getWithMetadata(safeKey(key), { type: 'arrayBuffer' });
    if (!r) return null;
    const contentType = typeof r.metadata?.contentType === 'string' ? r.metadata.contentType : 'application/octet-stream';
    return { data: Buffer.from(r.data), contentType };
  }
  try {
    const [data, meta] = await Promise.all([
      fs.readFile(localPath(kind, key)),
      fs.readFile(localPath(kind, key) + '.type', 'utf8').catch(() => 'application/octet-stream'),
    ]);
    return { data, contentType: meta };
  } catch {
    return null;
  }
}

export async function writeBlob(kind: Kind, key: string, data: Buffer, contentType: string) {
  const store = blobStore(kind);
  if (store) {
    const body = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    await store.set(safeKey(key), body, { metadata: { contentType } });
    return;
  }
  const file = localPath(kind, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  await fs.writeFile(file + '.type', contentType);
}
