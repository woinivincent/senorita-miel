/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';
import BurnCanvas from '@/components/BurnCanvas';
import FisheyePhoto from '@/components/FisheyePhoto';
import ContactForm from '@/components/ContactForm';
import Footer from '@/components/Footer';
import MusicSection from '@/components/MusicSection';
import SeriCard from '@/components/SeriCard';
import SmokeCanvas from '@/components/SmokeCanvas';
import StackRoot from '@/components/StackRoot';
import StoreCarousel from '@/components/StoreCarousel';
import { introLines } from '@/lib/content';
import { getContent } from '@/lib/content-store';

const MENU: [string, string][] = [
  ['#musica', 'Música'],
  ['#live', 'Live Session'],
  ['#fechas', 'Fechas'],
  ['/tienda', 'Tienda'],
  ['#banda', 'Banda'],
  ['#contacto', 'Contacto'],
];

export default async function Home() {
  const c = await getContent();
  const { album, links, live: liveSession, band } = c;
  const shows = c.dates.shows;
  const intro = introLines(c);
  return (
    <StackRoot>
      <header className="site-header">
        <nav>
          <a href="#inicio" className="logo-link" aria-label="Señorita Miel, inicio">
            <img src="/img/logo.svg" alt="Señorita Miel" />
          </a>
          {/* On phones the menu is a belt that moves by itself, like the store carousel:
              the links go twice so it loops; the copy is hidden from screen readers and skipped by Tab. */}
          <div className="menu">
            <div className="menu-track">
              {[0, 1].map((copy) => (
                <div key={copy} className={`menu-set${copy ? ' copy' : ''}`} {...((copy ? { 'aria-hidden': true, inert: '' } : {}) as object)}>
                  {MENU.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
                </div>
              ))}
            </div>
          </div>
        </nav>
      </header>

      {/* Intro: the album title slams in word by word and burns out */}
      <div className="fx-intro" aria-hidden="true">
        {intro.map((line, i) => (
          <span key={i} className={`w w${Math.min(i + 1, 3)}${i === intro.length - 1 ? ' last' : ''}`}>{line.toUpperCase()}</span>
        ))}
      </div>

      <main className="stack">
        <SmokeCanvas ids={['tienda']} />

        <section id="inicio" className="panel stk">
          {/* On a tall phone screen the photo is shown whole, over a blurred copy that fills the rest */}
          <img className="bg-fill" src={c.hero.image} alt="" aria-hidden="true" />
          <img className="bg" src={c.hero.image} alt={c.hero.alt} style={{ objectPosition: 'center 35%' }} />
          <div className="shade" style={{ background: 'rgba(11,10,9,0.45)' }} />
          <BurnCanvas sun />
          <div className="center">
            <img className="hero-logo intro" src="/img/logo.svg" alt="Señorita Miel" />
            <div className="push">
              <h1 className="h-display intro" style={{ maxWidth: 1180 }}>{album.title}</h1>
            </div>
            <div className="btn-row intro2">
              <a className="btn" href="#live">Live Session</a>
              <a className="btn" href={links.album}>Escuchar disco</a>
            </div>
          </div>
        </section>

        {/* Right after the cover: the store, then the upcoming shows */}
        <section id="tienda" className="section store-strip">
          <div className="wrap">
            <h2 className="h-section flip">Tienda</h2>
            <StoreCarousel products={c.store.products} open={c.store.open} />
            <p style={{ margin: '44px 0 0', textAlign: 'center' }}>
              <a className="btn" href="/tienda">Ver toda la tienda</a>
            </p>
          </div>
        </section>

        <section id="fechas" className="section" style={c.dates.image ? ({ '--bg': `url('${c.dates.image}')` } as CSSProperties) : undefined}>
          <div className="wrap" style={{ maxWidth: 1100 }}>
            <h2 className="h-section flip">Próximas fechas</h2>
            {shows.length ? (
              <div className="dates">
                {shows.map((s, i) => (
                  <div key={i} className="row rv">
                    <span className="date">{s.date}</span>
                    <span className="city">{s.city}</span>
                    <span className="venue">{s.venue}</span>
                    <span className="ctas">
                      {s.info && <a className="btn btn-sm" href={s.info}>Más info</a>}
                      {s.tickets
                        ? <a className="btn btn-sm btn-solid" href={s.tickets}>Entradas</a>
                        : <span className="btn btn-sm soon" aria-disabled="true">Entradas pronto</span>}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--grey)' }}>Pronto anunciamos fechas.</p>
            )}
            <div className="dates-cta rv">
              <a className="btn" href="#contacto">Contactá a la banda</a>
            </div>
          </div>
        </section>

        <MusicSection title={album.title} meta={album.meta} listen={links.album} />
      </main>

      <section id="live" className="section">
        <div className="wrap">
          <h2 className="h-section flip">{liveSession.title}</h2>
          <div className="album live">
            <div className="stage-col">
              <SeriCard href={liveSession.playlist} image={liveSession.cover} alt={`Tapa de ${liveSession.title}`} ratio="1 / 1" />
            </div>
            <div className="info">
              <p className="label rv" style={{ margin: '0 0 16px', color: 'var(--red)' }}>En vivo</p>
              <p className="rv" style={{ margin: 0, color: 'var(--grey)', fontSize: 15, letterSpacing: '0.06em' }}>{liveSession.meta}</p>
              <div className="btn-row rv" style={{ marginTop: 28, gap: 14 }}>
                <a className="btn" href={liveSession.playlist}>Ver la sesión completa</a>
                <a className="btn" href={liveSession.spotify}>Escuchar</a>
              </div>
              <ol className="tracklist">
                {liveSession.videos.map((v, i) => (
                  <li key={i} className="row rv">
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <a href={v.url}>{v.title}</a>
                    <span className="dur">Ver en YouTube</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section id="banda" className="section" style={band.image ? ({ '--bg': `url('${band.image}')` } as CSSProperties) : undefined}>
        <div className="wrap band">
          <FisheyePhoto src={band.photo} alt={band.photoAlt} />
          <div className="text">
            <h2 className="flip" style={{ margin: 0, fontWeight: 300, fontSize: 'clamp(32px, 3.4vw, 50px)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Banda</h2>
            <p className="rv" style={{ margin: '22px 0 0', color: 'var(--grey)', maxWidth: 520 }}>{band.bio}</p>
            <ul className="lineup rv">
              {band.members.map((m, i) => (
                <li key={i}><span>{m.name}</span><span>{m.role}</span></li>
              ))}
            </ul>
            {links.email && (
              <p className="rv" style={{ margin: '32px 0 0', fontSize: 15, color: 'var(--grey)' }}>
                Prensa y contrataciones: <a href={`mailto:${links.email}`}>{links.email}</a>
              </p>
            )}
          </div>
        </div>
      </section>

      <section id="contacto" className="section">
        <div className="wrap" style={{ maxWidth: 900 }}>
          <h2 className="h-section flip">Contacto</h2>
          <p className="rv" style={{ margin: '-24px auto 40px', textAlign: 'center', color: 'var(--grey)', maxWidth: 560 }}>
            {c.contact.text}
          </p>
          <ContactForm />
        </div>
      </section>

      <Footer links={links} />
    </StackRoot>
  );
}
