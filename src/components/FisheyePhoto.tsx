'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createScene, fullscreenVertex } from '@/lib/scene';

// Fisheye lens over the band photo, like their press photos; the lens follows the pointer.
export default function FisheyePhoto({ src, alt }: { src: string; alt: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let s: ReturnType<typeof createScene>;
    try {
      s = createScene(canvas, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    } catch {
      return;
    }
    const u = {
      uTex: { value: null as THREE.Texture | null },
      uC: { value: new THREE.Vector2(0.5, 0.5) },
      uK: { value: 0 },
      uImg: { value: 1.5 },
      uBox: { value: 1.5 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      vertexShader: fullscreenVertex,
      fragmentShader: `
        uniform sampler2D uTex; uniform vec2 uC; uniform float uK, uImg, uBox; varying vec2 vUv;
        void main(){
          vec2 d = vUv - uC; float r2 = dot(d, d);
          vec2 uv = uC + d * (1.0 - uK * r2 * 2.2);
          vec2 cover = uv - 0.5;
          if (uImg > uBox) cover.x *= uBox / uImg; else cover.y *= uImg / uBox;
          uv = cover + 0.5;
          float vig = smoothstep(0.95, 0.35, length(vUv - 0.5) * 1.4);
          vec3 c = texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          l = (l - 0.5) * 1.12 + 0.5;
          gl_FragColor = vec4(vec3(l) * vig, 1.0);
        }`,
    });
    s.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    s.onResize = (w, h) => { u.uBox.value = w / h; };

    new THREE.TextureLoader().load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      u.uTex.value = tex;
      u.uImg.value = tex.image.width / tex.image.height;
      canvas.style.opacity = '1';
      s.kick();
    });

    const target = new THREE.Vector2(0.5, 0.5);
    let k = 0;
    let kGoal = 0.35;
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
      kGoal = 0.6;
      s.kick();
    };
    const leave = () => { target.set(0.5, 0.5); kGoal = 0.35; s.kick(); };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    s.off = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); };
    s.idle = () => !u.uTex.value || (Math.abs(k - kGoal) < 0.002 && u.uC.value.distanceTo(target) < 0.002);
    s.update = (_t, still) => {
      k += (kGoal - k) * (still ? 1 : 0.08);
      u.uK.value = k;
      u.uC.value.lerp(target, still ? 1 : 0.08);
    };
    const draw = s.draw;
    s.draw = (still) => { if (u.uTex.value) draw(still); };
    s.size();
    return () => s.dispose();
  }, [src]);

  return (
    <div ref={hostRef} className="photo rv">
      <img src={src} alt={alt} />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
