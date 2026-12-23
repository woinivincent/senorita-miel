'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/scene';
import { drawTee, drawTeeNow, PRINT_SRC, type TeeCut } from '@/lib/tee';

const SWAY = 0.5; // how far it turns each way (radians)
const SWAY_SECONDS = 3.2; // one sway, there and back

// A 3D shirt in a product card. It faces front; while the pointer is over the card (or a link in it
// has keyboard focus) it sways gently from side to side, and when the pointer leaves it settles back.
// On touch screens, which have no hover, it sways on its own while it's on screen.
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

    // It sways from side to side (never far enough to show its edge), like turning a hanger.
    let amp = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!alive || !ready) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const still = prefersReducedMotion();
      const goal = still || !visible ? 0 : hover ? SWAY : touch ? SWAY * 0.7 : 0;
      amp += (goal - amp) * Math.min(1, dt * 2.5);
      if (goal > 0 || amp > 0.002) {
        angle += dt * ((Math.PI * 2) / SWAY_SECONDS);
        fit();
        drawTeeNow(cut, amp * Math.sin(angle), canvas);
        raf = requestAnimationFrame(frame);
      } else {
        amp = 0;
        angle = 0;
        fit();
        drawTeeNow(cut, 0, canvas);
      }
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
