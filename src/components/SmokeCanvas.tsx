'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createScene, fullscreenVertex, noiseGlsl } from '@/lib/scene';

// Dark smoke with a red cut line that rides the top edge of each full-screen panel as it slides over the previous one.
export default function SmokeCanvas({ ids }: { ids: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let s: ReturnType<typeof createScene>;
    try {
      s = createScene(canvas, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    } catch {
      return;
    }
    const u = { uTime: { value: 0 }, uEdge: { value: -1 }, uAmt: { value: 0 }, uAspect: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: fullscreenVertex,
      fragmentShader: `
        uniform float uTime, uEdge, uAmt, uAspect; varying vec2 vUv;
        ${noiseGlsl}
        void main(){
          vec2 p = vec2(vUv.x * uAspect, vUv.y);
          float f = fb(p * 3.0 + vec2(uTime * 0.05, -uTime * 0.12));
          float d = vUv.y - uEdge + (f - 0.5) * 0.35;
          float band = smoothstep(0.32, 0.0, abs(d));
          float glow = smoothstep(0.035, 0.0, abs(d + 0.02)) * 0.6;
          float a = clamp(band * (0.55 + f * 0.6), 0.0, 1.0) * uAmt;
          vec3 col = mix(vec3(0.043, 0.039, 0.035), vec3(0.82, 0.19, 0.11), glow * uAmt);
          gl_FragColor = vec4(col, max(a, glow * uAmt * 0.6));
        }`,
    });
    s.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    s.onResize = (w, h) => { u.uAspect.value = w / h; };
    const onScroll = () => s.kick();
    window.addEventListener('scroll', onScroll, { passive: true });
    s.off = () => window.removeEventListener('scroll', onScroll);
    // The canvas is fixed and always on screen.
    s.io.disconnect();
    s.visible = true;
    s.update = (t, still) => {
      const vh = window.innerHeight;
      let amt = 0;
      let edge = -1;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top > 0 && top < vh) { const k = 1 - top / vh; amt = Math.sin(Math.PI * k); edge = 1 - top / vh; break; }
      }
      u.uTime.value = t;
      u.uAmt.value = still ? 0 : amt;
      u.uEdge.value = edge;
    };
    s.idle = () => u.uAmt.value < 0.001;
    s.size();
    return () => s.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);

  return <canvas ref={ref} className="smoke" aria-hidden="true" />;
}
