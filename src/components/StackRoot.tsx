'use client';

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';

// Turns on the stacked 3D panels, the intro and the smoke once the page is mounted
// (server HTML stays a plain, readable page).
export default function StackRoot({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(true); }, []);

  // If React ever has to redraw the page, it drops the "intro already seen" mark that the head script
  // put on <html>: put it back before the first paint.
  useLayoutEffect(() => {
    if ((window as { __smIntroSeen?: boolean }).__smIntroSeen) document.documentElement.classList.add('seen-intro');
  }, []);

  // The small logo in the bar appears only once the store has fully covered the cover.
  useEffect(() => {
    const header = document.querySelector('.site-header');
    const next = document.getElementById('tienda');
    if (!header || !next) return;
    let raf = 0;
    const check = () => { raf = 0; header.classList.toggle('logo-on', next.getBoundingClientRect().top <= 1); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <div className={on ? 'stack-on' : undefined}>{children}</div>;
}
