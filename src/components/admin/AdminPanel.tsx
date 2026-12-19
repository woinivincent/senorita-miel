'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Product, Show } from '@/data/site';
import { TEE_CUTS, introLines, type Content, type Member, type Video } from '@/lib/content';

// The admin panel: one tab per part of the site. Edits stay in the browser until "Guardar cambios",
// which sends everything at once; the server checks it and the site shows it on the next page view.

type Tab = 'portada' | 'fechas' | 'tienda' | 'live' | 'banda' | 'links';
const TABS: { id: Tab; label: string }[] = [
  { id: 'portada', label: 'Portada' },
  { id: 'fechas', label: 'Fechas' },
  { id: 'tienda', label: 'Tienda' },
  { id: 'live', label: 'Live Session' },
  { id: 'banda', label: 'Banda' },
  { id: 'links', label: 'Links y contacto' },
];

export default function AdminPanel({ initial }: { initial: Content }) {
  const [c, setC] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<Tab>('portada');
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(c) !== saved;

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Update one part of the content: set('dates', { ...c.dates, shows })
  const set = <K extends keyof Content>(k: K, v: Content[K]) => { setC((x) => ({ ...x, [k]: v })); setStatus(null); };

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setStatus({ kind: 'error', text: 'La sesión venció. Copiá lo que cambiaste, recargá la página y volvé a entrar.' });
      } else if (!res.ok) {
        setStatus({ kind: 'error', text: data.error || 'No se pudo guardar' });
      } else {
        setC(data);
        setSaved(JSON.stringify(data));
        setStatus({ kind: 'ok', text: 'Guardado. Ya se ve en la web.' });
      }
    } catch {
      setStatus({ kind: 'error', text: 'Sin conexión. Probá de nuevo.' });
    }
    setSaving(false);
  };

  const discard = () => {
    if (!confirm('¿Descartar los cambios sin guardar?')) return;
    setC(JSON.parse(saved));
    setStatus(null);
  };

  const logout = async () => {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Salir igual?')) return;
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    window.location.reload();
  };

  return (
    <div className="admin">
      <header className="admin-bar">
        <img src="/img/logo.svg" alt="Señorita Miel" height={34} />
        <span className="admin-title">Panel de admin</span>
        <span className="admin-spacer" />
        <a href="/" target="_blank" rel="noopener noreferrer">Ver la web ↗</a>
        <button type="button" className="admin-link" onClick={logout}>Salir</button>
      </header>

      <nav className="admin-tabs" role="tablist" aria-label="Secciones">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>

      <main className="admin-body" role="tabpanel">
        {tab === 'portada' && <Portada c={c} set={set} />}
        {tab === 'fechas' && <Fechas c={c} set={set} />}
        {tab === 'tienda' && <Tienda c={c} set={set} />}
        {tab === 'live' && <Live c={c} set={set} />}
        {tab === 'banda' && <Banda c={c} set={set} />}
        {tab === 'links' && <Links c={c} set={set} />}
      </main>

      <footer className={`admin-save${dirty ? ' dirty' : ''}`}>
        <span role="status" className={status?.kind === 'error' ? 'admin-error' : status ? 'admin-ok' : ''}>
          {status ? status.text : dirty ? 'Hay cambios sin guardar' : 'Todo guardado'}
        </span>
        <span className="admin-spacer" />
        {dirty && <button type="button" className="btn btn-sm" onClick={discard}>Descartar</button>}
        <button type="button" className="btn-solid" onClick={save} disabled={!dirty || saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button>
      </footer>
    </div>
  );
}

type SectionProps = { c: Content; set: <K extends keyof Content>(k: K, v: Content[K]) => void };

// ---------- Sections ----------

function Portada({ c, set }: SectionProps) {
  return (
    <>
      <Section title="Foto de portada" hint="La primera imagen de la web, a pantalla completa. Mejor horizontal.">
        <ImageField value={c.hero.image} onChange={(image) => set('hero', { ...c.hero, image })} />
        <Text label="Descripción de la foto (para lectores de pantalla)" value={c.hero.alt} onChange={(alt) => set('hero', { ...c.hero, alt })} />
      </Section>
      <Section title="Disco">
        <Text label="Título del disco" value={c.album.title} onChange={(title) => set('album', { ...c.album, title })} />
        <Text label="Datos (se ven en la sección Música)" value={c.album.meta} onChange={(meta) => set('album', { ...c.album, meta })} />
        <Text label="Link de “Escuchar disco”" value={c.links.album} onChange={(album) => set('links', { ...c.links, album })} type="url" />
      </Section>
      <Section title="Animación de entrada" hint="El título que aparece de a renglones al abrir la web. Un renglón por línea, hasta 3; el último va más grande. Vacío: se arma solo con el título del disco.">
        <Area label="Renglones" value={c.hero.intro} rows={3} onChange={(intro) => set('hero', { ...c.hero, intro })} />
        <p className="admin-hint">Así queda: {introLines(c).map((l, i) => <b key={i}> {l.toUpperCase()} /</b>)}</p>
      </Section>
    </>
  );
}

function Fechas({ c, set }: SectionProps) {
  const shows = c.dates.shows;
  const put = (s: Show[]) => set('dates', { ...c.dates, shows: s });
  return (
    <>
      <Section title="Próximas fechas" hint="Se muestran en este orden. Sin link de entradas aparece “Entradas pronto”. Si no hay ninguna, la web dice “Pronto anunciamos fechas”.">
        <List<Show>
          items={shows}
          onChange={put}
          make={() => ({ date: '', city: '', venue: '' })}
          addLabel="Agregar fecha"
          title={(s, i) => s.date || s.venue ? `${s.date} · ${s.venue}` : `Fecha ${i + 1}`}
          render={(s, up) => (
            <div className="admin-grid">
              <Text label="Día (ej. 12.04.26)" value={s.date} onChange={(date) => up({ ...s, date })} />
              <Text label="Ciudad" value={s.city} onChange={(city) => up({ ...s, city })} />
              <Text label="Lugar" value={s.venue} onChange={(venue) => up({ ...s, venue })} />
              <Text label="Link de entradas" value={s.tickets ?? ''} onChange={(tickets) => up({ ...s, tickets })} type="url" />
              <Text label="Link de más info (flyer, evento)" value={s.info ?? ''} onChange={(info) => up({ ...s, info })} type="url" />
            </div>
          )}
        />
      </Section>
      <Section title="Foto de fondo de Fechas">
        <ImageField value={c.dates.image} onChange={(image) => set('dates', { ...c.dates, image })} optional />
      </Section>
    </>
  );
}

function Tienda({ c, set }: SectionProps) {
  const put = (products: Product[]) => set('store', { ...c.store, products });
  return (
    <>
      <Section title="Estado de la tienda">
        <label className="admin-switch">
          <input type="checkbox" checked={c.store.open} onChange={(e) => set('store', { ...c.store, open: e.target.checked })} />
          <span>{c.store.open ? 'Abierta: se puede comprar' : 'Cerrada: se ve con la franja “Próximamente” y no se puede comprar'}</span>
        </label>
        {c.store.open && c.store.products.some((p) => p.price == null) && (
          <p className="admin-warn">Hay productos sin precio: se ven como “$ [precio]” y no se pueden pagar.</p>
        )}
      </Section>
      <Section title="Productos" hint="El orden es el de la tienda y el carrusel. Si elegís un modelo 3D se muestra la remera girando con la estampa; si no, la foto.">
        <List<Product>
          items={c.store.products}
          onChange={put}
          make={() => ({ id: `producto-${Date.now().toString(36)}`, name: '', kind: '', price: null, sizes: ['S', 'M', 'L', 'XL'] })}
          addLabel="Agregar producto"
          title={(p, i) => p.name || `Producto ${i + 1}`}
          render={(p, up) => (
            <div className="admin-grid">
              <Text label="Nombre" value={p.name} onChange={(name) => up({ ...p, name })} />
              <Text label="Tipo (ej. Remera, Musculosa)" value={p.kind} onChange={(kind) => up({ ...p, kind })} />
              <label className="admin-field">
                Precio en pesos
                <input type="number" min={1} step={1} inputMode="numeric" value={p.price ?? ''} placeholder="Sin precio"
                  onChange={(e) => up({ ...p, price: e.target.value === '' ? null : Number(e.target.value) })} />
              </label>
              <SizesField value={p.sizes ?? []} onChange={(sizes) => up({ ...p, sizes })} />
              <label className="admin-field">
                Modelo 3D
                <select value={p.tee ?? ''} onChange={(e) => up({ ...p, tee: (e.target.value || undefined) as Product['tee'] })}>
                  <option value="">Ninguno (usar foto)</option>
                  {TEE_CUTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </label>
              <label className="admin-check">
                <input type="checkbox" checked={!!p.soldOut} onChange={(e) => up({ ...p, soldOut: e.target.checked || undefined })} />
                Agotado
              </label>
              <div className="admin-wide">
                <ImageField label="Foto (se usa si no hay modelo 3D)" value={p.image ?? ''} onChange={(image) => up({ ...p, image: image || undefined })} optional />
              </div>
            </div>
          )}
        />
      </Section>
    </>
  );
}

function Live({ c, set }: SectionProps) {
  const l = c.live;
  const put = (v: Partial<Content['live']>) => set('live', { ...l, ...v });
  return (
    <>
      <Section title="Live Session">
        <div className="admin-grid">
          <Text label="Título" value={l.title} onChange={(title) => put({ title })} />
          <Text label="Datos (ej. EP en vivo · 2023 · 4 temas)" value={l.meta} onChange={(meta) => put({ meta })} />
          <Text label="Link a la playlist de YouTube" value={l.playlist} onChange={(playlist) => put({ playlist })} type="url" />
          <Text label="Link para escuchar (Spotify)" value={l.spotify} onChange={(spotify) => put({ spotify })} type="url" />
        </div>
        <ImageField label="Tapa" value={l.cover} onChange={(cover) => put({ cover })} />
      </Section>
      <Section title="Videos" hint="Uno por tema, en orden. Los números se ponen solos.">
        <List<Video>
          items={l.videos}
          onChange={(videos) => put({ videos })}
          make={() => ({ title: '', url: '' })}
          addLabel="Agregar video"
          title={(v, i) => `${String(i + 1).padStart(2, '0')} · ${v.title || 'Sin título'}`}
          render={(v, up) => (
            <div className="admin-grid">
              <Text label="Tema" value={v.title} onChange={(title) => up({ ...v, title })} />
              <Text label="Link del video en YouTube" value={v.url} onChange={(url) => up({ ...v, url })} type="url" />
            </div>
          )}
        />
      </Section>
    </>
  );
}

function Banda({ c, set }: SectionProps) {
  const b = c.band;
  const put = (v: Partial<Content['band']>) => set('band', { ...b, ...v });
  return (
    <>
      <Section title="Bio">
        <Area label="Texto" value={b.bio} rows={4} onChange={(bio) => put({ bio })} />
      </Section>
      <Section title="Integrantes">
        <List<Member>
          items={b.members}
          onChange={(members) => put({ members })}
          make={() => ({ name: '', role: '' })}
          addLabel="Agregar integrante"
          title={(m, i) => m.name || `Integrante ${i + 1}`}
          render={(m, up) => (
            <div className="admin-grid">
              <Text label="Nombre" value={m.name} onChange={(name) => up({ ...m, name })} />
              <Text label="Rol (ej. Voz, guitarra)" value={m.role} onChange={(role) => up({ ...m, role })} />
            </div>
          )}
        />
      </Section>
      <Section title="Fotos">
        <ImageField label="Foto al lado del texto" value={b.photo} onChange={(photo) => put({ photo })} />
        <Text label="Descripción de esa foto" value={b.photoAlt} onChange={(photoAlt) => put({ photoAlt })} />
        <ImageField label="Foto de fondo de la sección" value={b.image} onChange={(image) => put({ image })} optional />
      </Section>
    </>
  );
}

function Links({ c, set }: SectionProps) {
  const k = c.links;
  const put = (v: Partial<Content['links']>) => set('links', { ...k, ...v });
  return (
    <>
      <Section title="Redes y mail" hint="Se ven en el pie de página. Un link vacío no se muestra.">
        <div className="admin-grid">
          <Text label="Instagram" value={k.instagram} onChange={(instagram) => put({ instagram })} type="url" />
          <Text label="YouTube" value={k.youtube} onChange={(youtube) => put({ youtube })} type="url" />
          <Text label="Spotify" value={k.spotify} onChange={(spotify) => put({ spotify })} type="url" />
          <Text label="Mail de la banda" value={k.email} onChange={(email) => put({ email })} type="email" />
        </div>
      </Section>
      <Section title="Contacto">
        <Area label="Texto arriba del formulario" value={c.contact.text} rows={2} onChange={(text) => set('contact', { ...c.contact, text })} />
        <ImageField label="Foto de fondo de la sección" value={c.contact.image} onChange={(image) => set('contact', { ...c.contact, image })} optional />
      </Section>
    </>
  );
}

// ---------- Building blocks ----------

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="admin-section">
      <h2>{title}</h2>
      {hint && <p className="admin-hint">{hint}</p>}
      {children}
    </section>
  );
}

function Text({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="admin-field">
      {label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={type === 'url' ? 'https://…' : undefined} />
    </label>
  );
}

function Area({ label, value, onChange, rows }: { label: string; value: string; onChange: (v: string) => void; rows: number }) {
  return (
    <label className="admin-field">
      {label}
      <textarea value={value} rows={rows} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

// Sizes typed as "S, M, L": the text is kept while typing and turned into a list as it changes.
function SizesField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join(', '));
  const parse = (t: string) => t.split(',').map((s) => s.trim()).filter(Boolean);
  // Follow outside changes (reordering, discarding) without fighting the typing
  useEffect(() => {
    if (parse(text).join('|') !== value.join('|')) setText(value.join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <label className="admin-field">
      Talles (separados por coma)
      <input value={text} placeholder="Sin talles" onChange={(e) => {
        setText(e.target.value);
        onChange(parse(e.target.value));
      }} />
    </label>
  );
}

// A list of cards that can be added, removed and reordered.
function List<T>({ items, onChange, make, render, title, addLabel }: {
  items: T[];
  onChange: (v: T[]) => void;
  make: () => T;
  render: (item: T, update: (v: T) => void) => ReactNode;
  title: (item: T, i: number) => string;
  addLabel: string;
}) {
  const move = (i: number, d: number) => {
    const n = [...items];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    onChange(n);
  };
  return (
    <div className="admin-list">
      {items.map((it, i) => (
        <div key={i} className="admin-item">
          <div className="admin-item-head">
            <strong>{title(it, i)}</strong>
            <span className="admin-spacer" />
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Bajar">↓</button>
            <button type="button" onClick={() => { if (confirm(`¿Borrar “${title(it, i)}”?`)) onChange(items.filter((_, j) => j !== i)); }}>Borrar</button>
          </div>
          {render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))))}
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => onChange([...items, make()])}>+ {addLabel}</button>
    </div>
  );
}

// Photo picker: shrinks the photo in the browser (longest side 2000 px) and uploads it.
function ImageField({ label = 'Foto', value, onChange, optional = false }: { label?: string; value: string; onChange: (v: string) => void; optional?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const small = await shrink(file);
      const form = new FormData();
      form.append('file', small, small.type === 'image/png' ? 'foto.png' : 'foto.jpg');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || 'No se pudo subir la foto');
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir la foto');
    }
    setBusy(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="admin-image">
      <span className="admin-label">{label}</span>
      <div className="admin-image-row">
        <div className="admin-thumb">{value ? <img src={value} alt="" /> : <span>Sin foto</span>}</div>
        <div className="admin-image-actions">
          <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {optional && value && <button type="button" className="admin-link" onClick={() => onChange('')}>Quitar</button>}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {error && <p className="admin-error" role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}

async function shrink(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Tiene que ser una foto JPG, PNG o WebP');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('No se pudo leer la foto'); });
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const toBlob = (type: string, q?: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  // PNG keeps transparency (a print, a logo); photos go as JPEG.
  if (file.type === 'image/png') {
    const png = await toBlob('image/png');
    if (png && png.size < 4.5 * 1024 * 1024) return png;
  }
  const jpg = await toBlob('image/jpeg', 0.86);
  if (!jpg) throw new Error('No se pudo preparar la foto');
  return jpg;
}
