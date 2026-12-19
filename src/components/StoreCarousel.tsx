'use client';

import { useEffect, useRef, useState } from 'react';
import { formatPrice, storeOpen, type Product } from '@/data/site';
import { prefersReducedMotion } from '@/lib/scene';
import SeriCard from './SeriCard';
import TeeView from './TeeView';

const SPEED = 60; // px per second when it runs on its own
const SCROLL_BOOST = 2; // extra px/s for each px the page scrolls
const MAX_SPEED = 900; // fastest it goes when thrown by a drag
const MAX_BOOST = 360; // fastest extra speed from scrolling the page

// Store carousel on the home page: a continuous belt of products that never ends.
// The list is rendered twice and the belt is moved with a transform; when it has moved one whole
// copy it jumps back by that much, which looks the same.
// Its speed eases toward a goal: normal on its own, faster for a moment while the page scrolls,
// and down to zero (gently) while the pointer is over it, while it has focus, with the pause button,
// off screen or in a hidden tab. It can be dragged with the mouse or a finger, and the arrows move
// it by one product. With "reduce motion" it never moves on its own.
export default function StoreCarousel({ products }: { products: Product[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const pausedRef = useRef(false);
  const api = useRef({ nudge: (_dir: 1 | -1) => {}, kick: () => {} });
  const loop = products.length > 1;

  useEffect(() => { setReduced(prefersReducedMotion()); }, []);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const vp = viewport.current;
    const tr = track.current;
    if (!vp || !tr || !loop) return;

    let x = 0; // how far the belt has moved, in px
    let v = 0; // current speed, px/s
    let boost = 0; // extra speed from page scroll
    let tween: { from: number; to: number; t0: number } | null = null;
    let hover = false;
    let focus = false;
    let visible = false;
    let drag: { id: number; startX: number; startPos: number; moved: number; lastX: number; lastT: number; vel: number } | null = null;
    let raf = 0;
    let last = performance.now();
    let lastScroll = window.scrollY;

    const sizes = () => {
      const items = tr.children;
      const step = (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft;
      return { step, set: step * products.length };
    };
    const place = () => {
      const { set } = sizes();
      x = ((x % set) + set) % set;
      tr.style.transform = `translate3d(${-x}px, 0, 0)`;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const still = prefersReducedMotion();
      const stop = still || pausedRef.current || hover || focus || !visible || document.hidden;
      const goal = stop ? 0 : SPEED + boost;
      v += (goal - v) * Math.min(1, dt * (goal > v ? 2.5 : 4)); // speeds up gently, slows a bit faster
      boost *= Math.pow(0.08, dt); // the scroll boost fades in about a second
      if (tween) {
        const k = Math.min(1, (now - tween.t0) / 450);
        const e = 1 - Math.pow(1 - k, 3);
        x = tween.from + (tween.to - tween.from) * e;
        if (k >= 1) tween = null;
      } else if (!drag) {
        x += v * dt;
      }
      place();
      // Keep animating while something moves; stop drawing when it's fully at rest.
      if (tween || drag || Math.abs(v) > 0.5 || goal > 0) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    api.current.nudge = (dir) => {
      const { step } = sizes();
      const from = tween ? tween.to : x;
      // Land on a product edge, one product further in that direction.
      const base = Math.round(from / step) * step;
      const to = dir > 0 ? (base <= from + 1 ? base + step : base) : (base >= from - 1 ? base - step : base);
      if (prefersReducedMotion()) { x = to; place(); return; }
      tween = { from, to, t0: performance.now() };
      kick();
    };
    api.current.kick = kick;
    const reveal = (el: HTMLElement) => {
      // Bring a product that got keyboard focus fully into view.
      const left = el.offsetLeft - x;
      const right = left + el.offsetWidth;
      if (left < 0) x += left;
      else if (right > vp.clientWidth) x += right - vp.clientWidth;
      place();
    };

    const onScroll = () => {
      const y = window.scrollY;
      // A jump from a menu link scrolls thousands of px at once: count at most 120 px per event.
      boost = Math.min(MAX_BOOST, boost + Math.min(120, Math.abs(y - lastScroll)) * SCROLL_BOOST);
      lastScroll = y;
      if (visible) kick();
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      tween = null;
      drag = { id: e.pointerId, startX: e.clientX, startPos: x, moved: 0, lastX: e.clientX, lastT: performance.now(), vel: 0 };
      kick();
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.startX;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      if (drag.moved > 6 && !vp.hasPointerCapture(e.pointerId)) vp.setPointerCapture(e.pointerId);
      const now = performance.now();
      drag.vel = (drag.lastX - e.clientX) / Math.max(1, now - drag.lastT) * 1000;
      drag.lastX = e.clientX;
      drag.lastT = now;
      x = drag.startPos - dx;
      place();
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      // Let it glide on with the speed it was thrown at.
      v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, drag.vel));
      drag = null;
      if (moved > 6) {
        // It was a drag, not a click: don't open the product link.
        const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };
        vp.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => vp.removeEventListener('click', block, { capture: true }), 0);
      }
      kick();
    };
    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hover = true; };
    const leave = () => { hover = false; kick(); };
    const fin = (e: FocusEvent) => { focus = true; const li = (e.target as HTMLElement).closest('li'); if (li) reveal(li as HTMLElement); };
    const fout = (e: FocusEvent) => { if (!vp.contains(e.relatedTarget as Node)) { focus = false; kick(); } };
    const vis = () => kick();

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); });
    io.observe(vp);
    const ro = new ResizeObserver(place);
    ro.observe(tr);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', vis);
    vp.addEventListener('pointerdown', down);
    vp.addEventListener('pointermove', move);
    vp.addEventListener('pointerup', up);
    vp.addEventListener('pointercancel', up);
    vp.addEventListener('pointerenter', enter);
    vp.addEventListener('pointerleave', leave);
    vp.addEventListener('focusin', fin);
    vp.addEventListener('focusout', fout);
    const noDrag = (e: Event) => e.preventDefault(); // links and images would start a native drag
    vp.addEventListener('dragstart', noDrag);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', vis);
      vp.removeEventListener('pointerdown', down);
      vp.removeEventListener('pointermove', move);
      vp.removeEventListener('pointerup', up);
      vp.removeEventListener('pointercancel', up);
      vp.removeEventListener('pointerenter', enter);
      vp.removeEventListener('pointerleave', leave);
      vp.removeEventListener('focusin', fin);
      vp.removeEventListener('focusout', fout);
      vp.removeEventListener('dragstart', noDrag);
      api.current.kick = () => {};
    };
  }, [loop, products.length]);

  // Start moving again when the pause button is released.
  useEffect(() => { if (!paused) api.current.kick(); }, [paused]);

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
          href={storeOpen ? '/tienda' : undefined}
          image={p.image}
          alt={p.name}
          placeholder={`Foto ${p.name.toLowerCase()}`}
          media={p.tee ? <TeeView cut={p.tee} label={`${p.name} negra con la estampa de Señorita Miel, en 3D`} /> : undefined}
          ratio="4 / 5"
          className={p.soldOut ? 'sold-out' : ''}
        >
          <span className="kind">{p.kind}</span>
          <p className="name">{p.name}</p>
          {storeOpen ? (
            <>
              <p className="price">{p.soldOut ? 'Agotado' : formatPrice(p.price)}</p>
              <span className="btn btn-sm">{p.soldOut ? 'Ver tienda' : 'Comprar'}</span>
            </>
          ) : (
            <span className="btn btn-sm is-off" aria-disabled="true">Pronto</span>
          )}
        </SeriCard>
      </li>
    ));

  return (
    <div className="carousel" role="region" aria-roledescription="carrusel" aria-label="Productos de la tienda">
      <div ref={viewport} className="viewport">
        <ul ref={track} className="track">
          {cards(0)}
          {loop && cards(1)}
        </ul>
        {!storeOpen && <SoonBanner />}
      </div>
      {loop && (
        <div className="controls">
          <button type="button" onClick={() => api.current.nudge(-1)} aria-label="Producto anterior">←</button>
          {!reduced && (
            <button type="button" className="pause" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
          )}
          <button type="button" onClick={() => api.current.nudge(1)} aria-label="Producto siguiente">→</button>
        </div>
      )}
    </div>
  );
}

// Shade over the store with a strip of red tape: the shirts are a preview until the real ones are ready.
export function SoonBanner() {
  return (
    <div className="soon-banner">
      <p className="tape">Próximamente</p>
    </div>
  );
}
