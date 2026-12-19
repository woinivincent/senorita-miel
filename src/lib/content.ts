import { album, bio, links, liveSession, members, products, shows, storeOpen, type Product, type Show } from '@/data/site';
import type { TeeCut } from '@/lib/tee';

// Everything the admin panel can change. The values in src/data/site.ts are the starting point;
// once something is saved from /admin, the saved copy is what the site shows.
// This file has no server code, so the panel in the browser shares the same types and checks.

export type Video = { title: string; url: string };
export type Member = { name: string; role: string };

export type Content = {
  hero: { image: string; alt: string; intro: string };
  album: { title: string; meta: string };
  links: { album: string; spotify: string; instagram: string; youtube: string; email: string };
  live: { title: string; meta: string; cover: string; playlist: string; spotify: string; videos: Video[] };
  dates: { image: string; shows: Show[] };
  store: { open: boolean; products: Product[] };
  band: { bio: string; members: Member[]; photo: string; photoAlt: string; image: string };
  contact: { text: string; image: string };
};

export const TEE_CUTS: { value: TeeCut; label: string }[] = [
  { value: 'clasica', label: 'Remera clásica' },
  { value: 'boxy', label: 'Remera boxy (corta)' },
  { value: 'musculosa', label: 'Musculosa' },
  { value: 'sin-mangas', label: 'Sin mangas' },
];

export const defaultContent: Content = {
  hero: {
    image: '/img/portada-banda.jpg',
    alt: 'Las cinco integrantes de Señorita Miel muy cerca de la cámara, foto con lente ojo de pez',
    intro: 'Algo que se quiere\nmeter en mí\na la fuerza',
  },
  album: { title: album.title, meta: album.meta },
  links: { ...links },
  live: {
    title: liveSession.title,
    meta: liveSession.meta,
    cover: liveSession.cover,
    playlist: liveSession.playlist,
    spotify: liveSession.spotify,
    videos: liveSession.videos.map(({ title, url }) => ({ title, url })),
  },
  dates: { image: '/img/fechas-en-vivo.jpg', shows },
  store: { open: storeOpen, products },
  band: {
    bio,
    members,
    photo: '/img/live.jpg',
    photoAlt: 'Tapa de Live Session con el nombre de Señorita Miel dibujado a mano',
    image: '/img/banda-encendedores.jpg',
  },
  contact: { text: 'Shows, prensa, la tienda o lo que sea: escribinos y te respondemos.', image: '/img/contacto-publico.jpg' },
};

// The intro lines: the ones written in the panel, or the album title split in three by itself.
export function introLines(c: Content): string[] {
  const own = c.hero.intro.split('\n').map((l) => l.trim()).filter(Boolean);
  if (own.length) return own.slice(0, 3);
  const words = c.album.title.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return [c.album.title];
  // Pick the two breaks that make the longest line as short as possible.
  const len = (a: number, b: number) => words.slice(a, b).join(' ').length;
  let best = [1, 2];
  let score = Infinity;
  for (let i = 1; i < words.length - 1; i++)
    for (let j = i + 1; j < words.length; j++) {
      const s = Math.max(len(0, i), len(i, j), len(j, words.length) * 1.4); // the last line is bigger
      if (s < score) { score = s; best = [i, j]; }
    }
  return [words.slice(0, best[0]), words.slice(best[0], best[1]), words.slice(best[1])].map((w) => w.join(' '));
}

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'producto';

// ---------- Checking what the panel sends ----------
// Strict on shapes and lengths, so a bad save can never break the site.

class Bad extends Error {}

const obj = (v: unknown, where: string) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Bad(`${where}: falta`);
  return v as Record<string, unknown>;
};
const str = (v: unknown, where: string, max = 300, required = false) => {
  if (v == null) v = '';
  if (typeof v !== 'string') throw new Bad(`${where}: tiene que ser texto`);
  const s = v.trim();
  if (s.length > max) throw new Bad(`${where}: es demasiado largo (máximo ${max} caracteres)`);
  if (required && !s) throw new Bad(`${where}: no puede quedar vacío`);
  return s;
};
const list = <T,>(v: unknown, where: string, max: number, each: (x: unknown, i: number) => T) => {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new Bad(`${where}: tiene que ser una lista`);
  if (v.length > max) throw new Bad(`${where}: como máximo ${max}`);
  return v.map(each);
};
// A web link: empty, or http(s)://…
const url = (v: unknown, where: string) => {
  const s = str(v, where, 600);
  if (s && !/^https?:\/\/[^\s<>"]+$/i.test(s)) throw new Bad(`${where}: tiene que ser un link que empiece con https://`);
  return s;
};
// A picture: one of the site's own (/img/…) or one uploaded from the panel (/media/…).
const image = (v: unknown, where: string, required = false) => {
  const s = str(v, where, 200, required);
  if (s && !/^\/(img|media)\/[a-z0-9][a-z0-9._-]*$/i.test(s)) throw new Bad(`${where}: foto inválida`);
  return s;
};
const email = (v: unknown, where: string) => {
  const s = str(v, where, 120);
  if (s && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(s)) throw new Bad(`${where}: mail inválido`);
  return s;
};

export function checkContent(raw: unknown): { ok: true; content: Content } | { ok: false; error: string } {
  try {
    const c = obj(raw, 'Contenido');
    const hero = obj(c.hero, 'Portada');
    const alb = obj(c.album, 'Disco');
    const lk = obj(c.links, 'Links');
    const live = obj(c.live, 'Live Session');
    const dates = obj(c.dates, 'Fechas');
    const store = obj(c.store, 'Tienda');
    const band = obj(c.band, 'Banda');
    const contact = obj(c.contact, 'Contacto');

    const ids = new Set<string>();
    const content: Content = {
      hero: {
        image: image(hero.image, 'Portada · foto', true),
        alt: str(hero.alt, 'Portada · descripción de la foto', 300),
        intro: str(hero.intro, 'Portada · intro', 200),
      },
      album: { title: str(alb.title, 'Portada · título del disco', 120, true), meta: str(alb.meta, 'Disco · datos', 160) },
      links: {
        album: url(lk.album, 'Links · escuchar o comprar el disco'),
        spotify: url(lk.spotify, 'Links · Spotify'),
        instagram: url(lk.instagram, 'Links · Instagram'),
        youtube: url(lk.youtube, 'Links · YouTube'),
        email: email(lk.email, 'Links · mail'),
      },
      live: {
        title: str(live.title, 'Live Session · título', 80, true),
        meta: str(live.meta, 'Live Session · datos', 160),
        cover: image(live.cover, 'Live Session · tapa', true),
        playlist: url(live.playlist, 'Live Session · playlist'),
        spotify: url(live.spotify, 'Live Session · Spotify'),
        videos: list(live.videos, 'Live Session · videos', 40, (x, i) => {
          const v = obj(x, `Video ${i + 1}`);
          return { title: str(v.title, `Video ${i + 1} · título`, 120, true), url: url(v.url, `Video ${i + 1} · link`) };
        }),
      },
      dates: {
        image: image(dates.image, 'Fechas · foto de fondo'),
        shows: list(dates.shows, 'Fechas', 60, (x, i) => {
          const s = obj(x, `Fecha ${i + 1}`);
          const show: Show = {
            date: str(s.date, `Fecha ${i + 1} · día`, 40, true),
            city: str(s.city, `Fecha ${i + 1} · ciudad`, 80),
            venue: str(s.venue, `Fecha ${i + 1} · lugar`, 120),
          };
          const tickets = url(s.tickets, `Fecha ${i + 1} · entradas`);
          const info = url(s.info, `Fecha ${i + 1} · más info`);
          if (tickets) show.tickets = tickets;
          if (info) show.info = info;
          return show;
        }),
      },
      store: {
        open: store.open === true,
        products: list(store.products, 'Tienda · productos', 40, (x, i) => {
          const p = obj(x, `Producto ${i + 1}`);
          const where = `Producto ${i + 1}`;
          const id = str(p.id, `${where} · id`, 60, true);
          if (!/^[a-z0-9-]+$/.test(id) || ids.has(id)) throw new Bad(`${where}: id inválido o repetido`);
          ids.add(id);
          let price: number | null = null;
          if (p.price != null && p.price !== '') {
            const n = Number(p.price);
            if (!Number.isFinite(n) || n <= 0 || n > 10_000_000) throw new Bad(`${where} · precio: tiene que ser un número mayor a 0`);
            price = Math.round(n);
          }
          const sizes = list(p.sizes, `${where} · talles`, 12, (s) => str(s, `${where} · talle`, 12, true));
          const tee = p.tee == null || p.tee === '' ? undefined : String(p.tee);
          if (tee && !TEE_CUTS.some((t) => t.value === tee)) throw new Bad(`${where} · modelo 3D inválido`);
          const prod: Product = {
            id,
            name: str(p.name, `${where} · nombre`, 80, true),
            kind: str(p.kind, `${where} · tipo`, 40),
            price,
          };
          const img = image(p.image, `${where} · foto`);
          if (img) prod.image = img;
          if (tee) prod.tee = tee as TeeCut;
          if (sizes.length) prod.sizes = sizes;
          if (p.soldOut === true) prod.soldOut = true;
          return prod;
        }),
      },
      band: {
        bio: str(band.bio, 'Banda · bio', 1500),
        members: list(band.members, 'Banda · integrantes', 20, (x, i) => {
          const m = obj(x, `Integrante ${i + 1}`);
          return { name: str(m.name, `Integrante ${i + 1} · nombre`, 80, true), role: str(m.role, `Integrante ${i + 1} · rol`, 80) };
        }),
        photo: image(band.photo, 'Banda · foto', true),
        photoAlt: str(band.photoAlt, 'Banda · descripción de la foto', 300),
        image: image(band.image, 'Banda · foto de fondo'),
      },
      contact: { text: str(contact.text, 'Contacto · texto', 400), image: image(contact.image, 'Contacto · foto de fondo') },
    };
    return { ok: true, content };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, error: e.message };
    throw e;
  }
}

// A saved copy from an older version of the panel may lack newer fields: fill them from the defaults.
export function withDefaults(saved: unknown): Content {
  if (!saved || typeof saved !== 'object') return defaultContent;
  const s = saved as Record<string, Record<string, unknown>>;
  const merged = Object.fromEntries(
    Object.entries(defaultContent).map(([k, d]) => [k, { ...d, ...(s[k] && typeof s[k] === 'object' ? s[k] : {}) }]),
  );
  const r = checkContent(merged);
  return r.ok ? r.content : defaultContent;
}
