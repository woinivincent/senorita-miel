'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatPrice, type Product } from '@/data/site';
import { prefersReducedMotion } from '@/lib/scene';
import SeriCard from './SeriCard';

const EVERY_MS = 3200;

// Store carousel on the home page: advances one product at a time on its own and loops forever.
// The list is rendered twice so the end joins the start; when the first copy has scrolled past,
// the position jumps back by one copy, which looks the same.
// It stops while the pointer is over it, while it has focus, after a touch, when it's off screen,
// when the tab is hidden, with the pause button, and always when the visitor prefers reduced motion.
export default function StoreCarousel({ products }: { products: Product[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false); // the pause button
  const hold = useRef({ hover: false, focus: false, touch: false, offscreen: true });
  const [reduced, setReduced] = useState(false);

  useEffect(() => { setReduced(prefersReducedMotion()); }, []);

  // Width of one card plus the gap, and of a whole copy of the list.
  const sizes = () => {
    const el = track.current!;
    const items = el.children;
    const step = items.length > 1 ? (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft : el.clientWidth;
    return { el, step, set: step * products.length };
  };

  // Keep the position inside the first copy, so there is always room to move either way.
  const wrap = useCallback(() => {
    const { el, set } = sizes();
    if (el.scrollLeft >= set) el.scrollTo({ left: el.scrollLeft - set, behavior: 'instant' as ScrollBehavior });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length]);

  const go = useCallback((dir: 1 | -1) => {
    const { el, step, set } = sizes();
    if (dir < 0 && el.scrollLeft < step / 2) el.scrollTo({ left: el.scrollLeft + set, behavior: 'instant' as ScrollBehavior });
    el.scrollBy({ left: dir * step, behavior: reduced ? 'auto' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length, reduced]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t = 0;
    const onScroll = () => { clearTimeout(t); t = window.setTimeout(wrap, 120); };
    el.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => { hold.current.offscreen = !e.isIntersecting; });
    io.observe(el);
    return () => { el.removeEventListener('scroll', onScroll); io.disconnect(); clearTimeout(t); };
  }, [wrap]);

  useEffect(() => {
    if (paused || reduced || products.length < 2) return;
    const id = window.setInterval(() => {
      const h = hold.current;
      if (h.hover || h.focus || h.touch || h.offscreen || document.hidden || prefersReducedMotion()) return;
      go(1);
    }, EVERY_MS);
    return () => clearInterval(id);
  }, [paused, reduced, go, products.length]);

  const cards = (copy: number) =>
    products.map((p) => (
      <li
        key={`${copy}-${p.id}`}
        className="slide"
        // The second copy is only there for the loop: hidden from screen readers and skipped by Tab.
        // (React 18 has no `inert` prop yet, so it goes in as a plain attribute.)
        {...((copy ? { 'aria-hidden': true, inert: '' } : {}) as object)}
      >
        <SeriCard
          href="/tienda"
          image={p.image}
          alt={p.name}
          placeholder={`Foto ${p.name.toLowerCase()}`}
          ratio="4 / 5"
          className={p.soldOut ? 'sold-out' : ''}
        >
          <span className="kind">{p.kind}</span>
          <p className="name">{p.name}</p>
          <p className="price">{p.soldOut ? 'Agotado' : formatPrice(p.price)}</p>
          <span className="btn btn-sm">{p.soldOut ? 'Ver tienda' : 'Comprar'}</span>
        </SeriCard>
      </li>
    ));

  return (
    <div
      className="carousel"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Productos de la tienda"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold.current.hover = true; }}
      onPointerLeave={() => { hold.current.hover = false; }}
      onFocus={() => { hold.current.focus = true; }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) hold.current.focus = false; }}
      onTouchStart={() => { hold.current.touch = true; }}
    >
      <ul ref={track} className="track">
        {cards(0)}
        {products.length > 1 && cards(1)}
      </ul>
      {products.length > 1 && (
        <div className="controls">
          <button type="button" onClick={() => go(-1)} aria-label="Producto anterior">←</button>
          {!reduced && (
            <button type="button" className="pause" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
          )}
          <button type="button" onClick={() => go(1)} aria-label="Producto siguiente">→</button>
        </div>
      )}
    </div>
  );
}
