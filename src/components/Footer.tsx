'use client';

import { useState } from 'react';
import { links } from '@/data/site';

export default function Footer() {
  const [sent, setSent] = useState(false);
  return (
    <footer className="site-footer">
      <div className="inner">
        <span style={{ letterSpacing: '0.16em', textTransform: 'uppercase' }}>
          Señorita Miel © {new Date().getFullYear()}
          <span style={{ display: 'block', marginTop: 4, letterSpacing: '0.08em', textTransform: 'none', color: 'var(--grey-2)' }}>
            Fotos de prensa: Melina Zapatelli
          </span>
        </span>
        <div className="social">
          <a href={links.instagram}>Instagram</a>
          <a href={links.youtube}>YouTube</a>
          <a href={links.spotify}>Spotify</a>
        </div>
        {sent ? (
          <p style={{ margin: 0, color: 'var(--bone)' }}>Listo, te avisamos de las novedades.</p>
        ) : (
          // TODO: conectar a la lista de correo que usen (Mailchimp, Brevo, una planilla...).
          <form className="newsletter" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
            <label className="sr-only" htmlFor="nl">Email para novedades</label>
            <input id="nl" type="email" required placeholder="Tu email para novedades" />
            <button type="submit">Suscribirme</button>
          </form>
        )}
      </div>
    </footer>
  );
}
