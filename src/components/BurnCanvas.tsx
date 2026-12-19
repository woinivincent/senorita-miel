'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createScene, fullscreenVertex, noiseGlsl } from '@/lib/scene';

// The cursor burns the photo like the overexposed sun on the album cover:
// pale acid-green core, green, dark film-burn edge, spreading in ragged tongues and fading slowly.
// `sun` adds the fixed glow in the top-right corner (only on the cover).
export default function BurnCanvas({ sun = false }: { sun?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    let s: ReturnType<typeof createScene>;
    try {
      s = createScene(canvas, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    } catch {
      return; // no WebGL: the photo stays as it is
    }

    const N = 14;
    const trail = Array.from({ length: N }, () => new THREE.Vector3(-9, -9, 0));
    const u = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTrail: { value: trail },
      uSun: { value: sun ? 1 : 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: fullscreenVertex,
      fragmentShader: `
        uniform float uTime, uSun; uniform vec2 uRes; uniform vec3 uTrail[14]; varying vec2 vUv;
        ${noiseGlsl}
        void main(){
          float asp = uRes.x / uRes.y;
          vec2 p0 = vec2(vUv.x * asp, vUv.y);
          vec2 w = vec2(fb(p0 * 3.2 + uTime * 0.06), fb(p0 * 3.2 + 9.7 - uTime * 0.05)) - 0.5;
          vec2 p = p0 + w * 0.16;
          float heat = 0.0;
          for (int i = 0; i < 14; i++){
            vec2 c = vec2(uTrail[i].x * asp, uTrail[i].y);
            float d = length((p - c) * vec2(1.0, 1.35));
            heat += uTrail[i].z * exp(-d * d / 0.012);
          }
          vec2 sun = vec2(0.88 * asp, 0.92);
          heat += uSun * (0.42 + 0.05 * sin(uTime * 0.7)) * exp(-pow(distance(p, sun), 2.0) / 0.05);
          heat *= 0.45 + 1.1 * fb(p0 * 11.0 + uTime * 0.2);
          float core = smoothstep(0.75, 1.15, heat);
          float mid = smoothstep(0.32, 0.8, heat);
          float ring = smoothstep(0.12, 0.26, heat) - smoothstep(0.26, 0.5, heat);
          vec3 col = mix(vec3(0.03, 0.16, 0.05), vec3(0.32, 0.86, 0.3), mid);
          col = mix(col, vec3(0.86, 1.0, 0.72), core);
          float a = max(ring * 0.6, mid * 0.85);
          float g = h(floor(vUv * uRes / 1.5) + floor(uTime * 24.0)) - 0.5;
          vec3 outc = a > 0.02 ? col : vec3(0.5 + g);
          gl_FragColor = vec4(outc, max(a, abs(g) * 0.12));
        }`,
    });
    s.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    s.onResize = (w, h) => u.uRes.value.set(w, h);

    let last = 0;
    let head = 0;
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 28) return;
      last = now;
      const r = host.getBoundingClientRect();
      trail[head].set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 1);
      head = (head + 1) % N;
      s.kick();
    };
    host.addEventListener('pointermove', move);
    s.off = () => host.removeEventListener('pointermove', move);
    s.update = (t, still) => {
      u.uTime.value = t;
      for (const v of trail) v.z *= still ? 0 : 0.975;
    };
    // Without the sun, stop drawing once the burn has faded out.
    if (!sun) s.idle = () => trail.every((v) => v.z < 0.002);
    s.size();
    return () => s.dispose();
  }, [sun]);

  return <canvas ref={ref} aria-hidden="true" />;
}
