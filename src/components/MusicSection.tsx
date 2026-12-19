'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createScene, prefersReducedMotion } from '@/lib/scene';
import { album, releases, tracks } from '@/data/site';
import SeriCard from './SeriCard';

const toSeconds = (d: string) => { const [m, s] = d.split(':'); return +m * 60 + +s; };
const durs = tracks.map((t) => toSeconds(t.dur));
const total = durs.reduce((a, b) => a + b, 0);
// Where each song starts and ends on the record, from 0 (outer edge) to 1 (last groove).
const trackPos = (() => { let acc = 0; return durs.map((d) => { const a = acc / total; acc += d; return [a, acc / total] as const; }); })();

// title, meta and listen come from the admin panel; the cover, tracks and releases from site.ts.
export default function MusicSection({ title, meta, listen }: { title: string; meta: string; listen: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const armIdx = useRef(-1);
  const kick = useRef<() => void>(() => {});
  const [glFailed, setGlFailed] = useState(false);

  const setArm = (i: number) => { armIdx.current = i; kick.current(); };

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const cam = new THREE.PerspectiveCamera(30, 1.5, 0.1, 100);
    cam.position.set(0, 0, 14);
    let s: ReturnType<typeof createScene>;
    try {
      s = createScene(canvas, cam);
    } catch {
      setGlFailed(true);
      return;
    }
    kick.current = s.kick;
    s.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    // Label texture: bone paper with the band and album names.
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    const paintLabel = () => {
      g.fillStyle = '#0b0b0a'; g.fillRect(0, 0, 1024, 1024);
      for (let r = 505; r > 190; r -= 3) { g.strokeStyle = r % 2 ? '#1a1917' : '#0f0f0d'; g.lineWidth = 1.6; g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#ECE7DC'; g.beginPath(); g.arc(512, 512, 175, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0B0A09'; g.textAlign = 'center';
      g.font = '500 30px "IBM Plex Sans", Arial, sans-serif'; g.fillText('S E Ñ O R I T A   M I E L', 512, 436);
      g.font = '300 26px "IBM Plex Sans", Arial, sans-serif'; g.fillText('ALGO QUE SE QUIERE METER', 512, 600);
      g.fillText('EN MÍ A LA FUERZA', 512, 634);
      g.beginPath(); g.arc(512, 512, 10, 0, Math.PI * 2); g.fill();
    };
    paintLabel();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const geo = new THREE.CylinderGeometry(3.4, 3.4, 0.07, 128);
    geo.rotateX(Math.PI / 2);
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.1 });
    const disc = new THREE.Mesh(geo, [new THREE.MeshStandardMaterial({ color: '#0b0b0a', roughness: 0.4 }), face, face]);
    const holder = new THREE.Group();
    holder.add(disc);
    s.scene.add(holder);

    // Tonearm
    const metal = new THREE.MeshStandardMaterial({ color: '#C9C4B8', metalness: 0.75, roughness: 0.3 });
    const PX = 3.55, PY = 3.05, L = 4.3;
    const pivot = new THREE.Group();
    pivot.position.set(PX, PY, 0.35);
    holder.add(pivot);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.25, 40), metal);
    base.rotation.x = Math.PI / 2;
    pivot.add(base);
    const armGeo = new THREE.CylinderGeometry(0.045, 0.045, L, 16);
    armGeo.rotateZ(Math.PI / 2); armGeo.translate(L / 2, 0, 0.12);
    pivot.add(new THREE.Mesh(armGeo, metal));
    const headGeo = new THREE.BoxGeometry(0.42, 0.2, 0.12);
    headGeo.translate(L + 0.08, 0, 0.12);
    pivot.add(new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: '#1a1917', roughness: 0.5 })));

    // Arm angle that puts the needle on a given groove radius.
    const angleFor = (r: number) => {
      const lo = Math.PI, hi = Math.PI * 1.5;
      let best = lo, bd = 9;
      for (let i = 0; i <= 60; i++) {
        const a = lo + ((hi - lo) * i) / 60;
        const dd = Math.abs(Math.hypot(PX + Math.cos(a) * L, PY + Math.sin(a) * L) - r);
        if (dd < bd) { bd = dd; best = a; }
      }
      return best;
    };
    const rest = Math.PI * 1.02;
    let armA = rest;

    s.scene.add(new THREE.HemisphereLight('#F3EEE2', '#15130F', 1.3));
    const key = new THREE.DirectionalLight('#FFF6E0', 2.2);
    key.position.set(4, 5, 6);
    s.scene.add(key);

    const hidden = -1.9, out = 1.2;
    let hover = 0, slide = 0, spin = 0, boost = 0, lastY = window.scrollY, last = 0;
    let tilt = { x: 0, y: 0 };
    const onScroll = () => { const y = window.scrollY; boost = Math.min(6, boost + Math.abs(y - lastY) * 0.01); lastY = y; s.kick(); };
    const enter = () => { hover = 1; s.kick(); };
    const leave = () => { hover = 0; tilt = { x: 0, y: 0 }; };
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      tilt = { x: ((e.clientY - r.top) / r.height - 0.5) * 0.35, y: ((e.clientX - r.left) / r.width - 0.5) * 0.45 };
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointermove', move);
    s.off = () => {
      window.removeEventListener('scroll', onScroll);
      host.removeEventListener('pointerenter', enter);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointermove', move);
    };

    s.update = (t, still) => {
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      boost *= 0.94;
      const idx = armIdx.current;
      const on = hover || idx >= 0 ? 1 : 0;
      spin += dt * (0.35 + on * 1.6 + boost);
      slide += ((still ? 0.6 : 0.5 + on * 0.5) - slide) * (still ? 1 : 0.06);
      let goalA = rest;
      if (idx >= 0) { const [a, b] = trackPos[idx]; goalA = angleFor(3.2 - ((a + b) / 2) * (3.2 - 1.45)); }
      else if (hover) goalA = angleFor(3.2);
      armA += (goalA - armA) * (still ? 1 : 0.08);
      pivot.rotation.z = still ? angleFor(3.2) : armA;
      holder.position.x = hidden + (out - hidden) * slide;
      disc.rotation.z = still ? 0.3 : -spin;
      holder.rotation.x += ((still ? 0 : tilt.x) - holder.rotation.x) * 0.06;
      holder.rotation.y += ((still ? 0 : tilt.y) - holder.rotation.y) * 0.06;
    };
    // The label is drawn before IBM Plex may have loaded: paint it again once the font is ready.
    let alive = true;
    Promise.all([
      document.fonts?.load('500 30px "IBM Plex Sans"'),
      document.fonts?.load('300 26px "IBM Plex Sans"'),
    ]).then(() => {
      if (!alive) return;
      paintLabel();
      tex.needsUpdate = true;
      s.kick();
    }).catch(() => { /* keep the fallback font */ });

    s.size();
    return () => { alive = false; kick.current = () => {}; s.dispose(); };
  }, []);

  useEffect(() => { if (prefersReducedMotion()) kick.current(); }, []);

  return (
    <section id="musica" className="section">
      <div className="wrap album">
        <div className="stage-col rv">
          <div className="stage">
            <canvas ref={canvasRef} aria-hidden="true" />
            {glFailed && <div className="disc-fallback" aria-hidden="true" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="sleeve" src={album.cover} alt={`Tapa de ${title}`} />
          </div>
          <p className="label" style={{ margin: '18px 0 0', fontSize: 12, letterSpacing: '0.12em', color: 'var(--grey-2)' }}>
            Pasá por un tema: la púa va a su surco
          </p>
        </div>

        <div className="info">
          <p className="label rv" style={{ margin: '0 0 16px', color: 'var(--red)' }}>Ya disponible</p>
          <h2 className="flip" style={{ margin: 0, fontWeight: 300, fontSize: 'clamp(32px, 3.4vw, 50px)', lineHeight: 1.1, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {title}
          </h2>
          <p className="rv" style={{ margin: '16px 0 0', color: 'var(--grey)', fontSize: 15, letterSpacing: '0.06em' }}>{meta}</p>
          <div className="btn-row rv" style={{ marginTop: 28, gap: 14 }}>
            <a className="btn" href={listen}>Escuchar</a>
            <a className="btn" href="/tienda">Merch</a>
          </div>

          <ol className="tracklist">
            {tracks.map((t, i) => (
              <li key={t.n} className="row rv">
                <span className="n">{t.n}</span>
                <a href={t.url} onMouseEnter={() => setArm(i)} onMouseLeave={() => setArm(-1)} onFocus={() => setArm(i)} onBlur={() => setArm(-1)}>
                  {t.name}
                </a>
                <span className="dur">{t.dur}</span>
              </li>
            ))}
          </ol>

          <p className="label rv" style={{ margin: '56px 0 18px', fontSize: 12, letterSpacing: '0.2em', color: 'var(--grey-2)' }}>Antes</p>
          <div className="grid" style={{ gap: 20 }}>
            {releases.map((r) => (
              <SeriCard key={r.title} href={r.url} image={r.image} alt={r.alt} ratio="1 / 1" style={{ flex: '1 1 150px' }}>
                <p className="title" style={{ margin: '10px 0 0', fontSize: 14, letterSpacing: '0.08em' }}>{r.title}</p>
                <p className="meta">{r.meta}</p>
              </SeriCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
