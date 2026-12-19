'use client';

import { useEffect, useState } from 'react';

// Fixed "back to top" button: shows up as soon as the page has been scrolled a little.
export default function BackToTop() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const check = () => setOn((window.scrollY || document.documentElement.scrollTop) > Math.min(400, window.innerHeight * 0.5));
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  const up = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Send keyboard focus back to the top too
    const first = document.querySelector<HTMLElement>('.site-header .menu a') ?? document.querySelector<HTMLElement>('header a');
    first?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={`to-top${on ? ' on' : ''}`}
      onClick={up}
      aria-label="Volver arriba"
      tabIndex={on ? 0 : -1}
      aria-hidden={!on}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
      </svg>
    </button>
  );
}
