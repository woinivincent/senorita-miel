/* eslint-disable @next/next/no-img-element */
import BurnCanvas from '@/components/BurnCanvas';
import FisheyePhoto from '@/components/FisheyePhoto';
import Footer from '@/components/Footer';
import MusicSection from '@/components/MusicSection';
import SeriCard from '@/components/SeriCard';
import SmokeCanvas from '@/components/SmokeCanvas';
import StackRoot from '@/components/StackRoot';
import { album, bio, formatPrice, links, members, panels, products, shows, videos } from '@/data/site';

// The stacked panels: each section sinks back while the next one slides over it.
// Built from `panels`, so adding a panel in src/data/site.ts is enough.
function stackCss() {
  const ids = ['inicio', ...panels.map((p) => p.id), 'musica'].map((id) => id.replace(/[^a-zA-Z0-9_-]/g, ''));
  const tl = (i: number) => `--p${i}`;
  const rules = [
    `.stack-on .stack { timeline-scope: ${ids.slice(1).map((_, i) => tl(i + 1)).join(', ')}; }`,
    ...ids.slice(1).map((id, i) => `.stack-on #${id} { view-timeline-name: ${tl(i + 1)}; }`),
    `.stack-on .push { animation: push linear both; animation-timeline: ${tl(1)}; animation-range: entry 0% entry 65%; }`,
    ...ids.slice(0, -1).map((id, i) => `.stack-on #${id} { animation: sink linear both; animation-timeline: ${tl(i + 1)}; animation-range: entry 0% entry 100%; }`),
  ];
  return `@supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) {\n${rules.join('\n')}\n} }`;
}

export default function Home() {
  const featured = products.filter((p) => p.featured);
  return (
    <StackRoot>
      <style dangerouslySetInnerHTML={{ __html: stackCss() }} />
      <header className="site-header">
        <nav>
          <a href="#inicio" className="logo-link" aria-label="Señorita Miel, inicio">
            <img src="/img/logo.svg" alt="Señorita Miel" />
          </a>
          <div className="menu">
            <a href="#musica">Música</a>
            <a href="#videos">Videos</a>
            <a href="#fechas">Fechas</a>
            <a href="/tienda">Tienda</a>
            <a href="#banda">Banda</a>
          </div>
        </nav>
      </header>

      {/* Intro: the album title slams in word by word and burns out */}
      <div className="fx-intro" aria-hidden="true">
        <span className="w w1">ALGO QUE SE QUIERE</span>
        <span className="w w2">METER EN MÍ</span>
        <span className="w w3">A LA FUERZA</span>
      </div>

      <main className="stack">
        <SmokeCanvas ids={[...panels.map((p) => p.id), 'musica']} />

        <section id="inicio" className="panel stk">
          <img className="bg" src="/img/band-sepia.jpg" alt="Las cinco integrantes de Señorita Miel frente a una pared de ladrillos, foto con lente ojo de pez" style={{ objectPosition: 'center 40%' }} />
          <div className="shade" style={{ background: 'rgba(11,10,9,0.45)' }} />
          <BurnCanvas sun />
          <div className="center">
            <img className="hero-logo intro" src="/img/logo.svg" alt="Señorita Miel" />
            <p className="label" style={{ margin: '0 0 22px' }}>Nuevo disco</p>
            <div className="push">
              <h1 className="h-display intro" style={{ maxWidth: 1180 }}>{album.title}</h1>
            </div>
            <div className="btn-row intro2">
              <a className="btn" href="#videos">Ver videos</a>
              <a className="btn" href={links.album}>Escuchar / Comprar</a>
            </div>
          </div>
          <a className="next" href={`#${panels[0].id}`}>{panels[0].title} <span className="bob" aria-hidden="true">⌄</span></a>
        </section>

        {panels.map((p) => (
          <section key={p.id} id={p.id} className="panel stk">
            <img className="bg" src={p.image} alt={p.alt} style={{ objectPosition: p.position }} />
            <div className="shade" />
            <BurnCanvas />
            <div className="center rv">
              <p className="label" style={{ margin: '0 0 18px', color: 'var(--grey)' }}>Video</p>
              <h2 className="h-display">{p.title}</h2>
              <div className="btn-row">
                <a className="btn" href={p.video}>Ver video</a>
                <a className="btn" href={p.listen}>Escuchar</a>
              </div>
            </div>
            <a className="next" href={p.next.href}>{p.next.label} <span className="bob" aria-hidden="true">⌄</span></a>
          </section>
        ))}

        <MusicSection />
      </main>

      <section id="videos" className="section">
        <div className="wrap">
          <h2 className="h-section flip">Videos</h2>
          <div className="grid">
            {videos.map((v) => (
              <SeriCard key={v.title} href={v.url} image={v.image} alt={`Video de ${v.title}`}>
                <p className="title">{v.title}</p>
              </SeriCard>
            ))}
          </div>
        </div>
      </section>

      <section className="section store-strip">
        <div className="wrap">
          <h2 className="h-section flip">Tienda</h2>
          <div className="grid">
            {featured.map((p) => (
              <SeriCard key={p.id} href="/tienda" image={p.image} alt={p.name} placeholder={`Foto ${p.name.toLowerCase()}`} ratio="1 / 1">
                <p className="name">{p.name}</p>
                <p className="price">{formatPrice(p.price)}</p>
                <span className="btn btn-sm">Comprar</span>
              </SeriCard>
            ))}
          </div>
          <p style={{ margin: '44px 0 0', textAlign: 'center' }}>
            <a className="btn" href="/tienda">Ver toda la tienda</a>
          </p>
        </div>
      </section>

      <section id="fechas" className="section">
        <div className="wrap" style={{ maxWidth: 1100 }}>
          <h2 className="h-section flip">Fechas</h2>
          {shows.length ? (
            <div className="dates">
              {shows.map((s, i) => (
                <div key={i} className="row rv">
                  <span className="date">{s.date}</span>
                  <span className="city">{s.city}</span>
                  <span className="venue">{s.venue}</span>
                  {s.tickets && <a className="btn btn-sm" href={s.tickets}>Entradas</a>}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--grey)' }}>Pronto anunciamos fechas.</p>
          )}
        </div>
      </section>

      <section id="banda" className="section">
        <div className="wrap band">
          <FisheyePhoto src="/img/live.jpg" alt="Tapa de Live Session con el nombre de Señorita Miel dibujado a mano" />
          <div className="text">
            <h2 className="flip" style={{ margin: 0, fontWeight: 300, fontSize: 'clamp(32px, 3.4vw, 50px)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Banda</h2>
            <p className="rv" style={{ margin: '22px 0 0', color: 'var(--grey)', maxWidth: 520 }}>{bio}</p>
            <ul className="lineup rv">
              {members.map((m) => (
                <li key={m.name}><span>{m.name}</span><span>{m.role}</span></li>
              ))}
            </ul>
            {links.pressMail && (
              <p className="rv" style={{ margin: '32px 0 0', fontSize: 15, color: 'var(--grey)' }}>
                Prensa y contrataciones: <a href={`mailto:${links.pressMail}`}>{links.pressMail}</a>
              </p>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </StackRoot>
  );
}
