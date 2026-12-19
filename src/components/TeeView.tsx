'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/scene';
import { drawTee, drawTeeNow, PRINT_SRC, type TeeCut } from '@/lib/tee';

const TURN_SECONDS = 2.6; // one full turn while hovered

// A 3D shirt in a product card. It faces front; while the pointer is over the card (or a link in it
// has keyboard focus) it keeps turning, and when the pointer leaves it eases back to the front.
// On touch screens, which have no hover, it turns slowly on its own while it's on screen.
// With "reduce motion" it stays still. Without WebGL it shows the print on a dark background.
export default function TeeView({ cut, label }: { cut: TeeCut; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const card = (canvas.closest('.card') as HTMLElement) ?? canvas.parentElement!;
    let alive = true;
    let ready = false;
    let angle = 0;
    let speed = 0;
    let hover = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    const touch = window.matchMedia('(hover: none)').matches;

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || !ready) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const still = prefersReducedMotion();
      const TAU = Math.PI * 2;
      const goal = still || !visible ? 0 : hover ? TAU / TURN_SECONDS : touch ? (TAU / TURN_SECONDS) * 0.22 : 0;
      let facing = false;
      if (still) {
        angle = 0;
        facing = true;
      } else if (goal > 0) {
        speed += (goal - speed) * Math.min(1, dt * 3);
        angle += speed * dt;
      } else {
        // Ease forward to the next time it faces front.
        const target = Math.ceil(angle / TAU - 1e-9) * TAU;
        const d = target - angle;
        if (d < 0.003) {
          angle = target;
          speed = 0;
          facing = true;
        } else {
          angle += Math.min(d, Math.max(d * Math.min(1, dt * 3.5), speed * dt * 0.6, 0.002));
          speed *= 0.92;
        }
      }
      fit();
      drawTeeNow(cut, angle, canvas);
      if (!facing) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && ready) { last = 0; raf = requestAnimationFrame(frame); } };

    fit();
    drawTee(cut, 0, canvas).then((ok) => {
      if (!alive) return;
      if (!ok) { setNoGl(true); return; }
      ready = true;
      canvas.classList.add('ready');
      kick();
    });

    const enter = (e: PointerEvent) => { if (e.pointerType !== 'touch') { hover = true; kick(); } };
    const leave = () => { hover = false; kick(); };
    const fin = () => { hover = true; kick(); };
    const fout = () => { hover = false; kick(); };
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', leave);
    card.addEventListener('focusin', fin);
    card.addEventListener('focusout', fout);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); });
    io.observe(canvas);
    const ro = new ResizeObserver(() => { fit(); if (ready) drawTeeNow(cut, angle, canvas); });
    ro.observe(canvas);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointerleave', leave);
      card.removeEventListener('focusin', fin);
      card.removeEventListener('focusout', fout);
      io.disconnect();
      ro.disconnect();
    };
  }, [cut]);

  return (
    <div className="tee-view" role="img" aria-label={label}>
      {noGl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={PRINT_SRC} alt="" className="tee-fallback" />
      ) : (
        <canvas ref={ref} aria-hidden="true" />
      )}
    </div>
  );
}
