'use client';

import { useState } from 'react';
import type { Content } from '@/lib/content';

// The newsletter form stays hidden until it's connected to a real mailing list
// (Mailchimp, Brevo, a sheet...): otherwise it would tell people they signed up and lose their email.
// To turn it on: send the email to the list in onSubmit, then set this to true.
const NEWSLETTER_ENABLED = false;

export default function Footer({ links }: { links: Content['links'] }) {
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
          {links.instagram && <a href={links.instagram}>Instagram</a>}
          {links.youtube && <a href={links.youtube}>YouTube</a>}
          {links.spotify && <a href={links.spotify}>Spotify</a>}
          {links.email && <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>}
        </div>
        {!NEWSLETTER_ENABLED ? null : sent ? (
          <p style={{ margin: 0, color: 'var(--bone)' }}>Listo, te avisamos de las novedades.</p>
        ) : (
          <form className="newsletter" onSubmit={(e) => { e.preventDefault(); /* TODO: mandar el email a la lista de correo */ setSent(true); }}>
            <label className="sr-only" htmlFor="nl">Email para novedades</label>
            <input id="nl" type="email" required placeholder="Tu email para novedades" />
            <button type="submit">Suscribirme</button>
          </form>
        )}
      </div>
    </footer>
  );
}
