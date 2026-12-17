import * as THREE from 'three';

// Shared WebGL plumbing for every effect: renderer, resize, pause when off-screen,
// one still frame when the visitor prefers reduced motion, and clean disposal.
export type Scene = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  visible: boolean;
  kick: () => void;
  size: () => void;
  dispose: () => void;
  update?: (t: number, still: boolean) => void;
  onResize?: (w: number, h: number) => void;
  idle?: () => boolean;
  off?: () => void;
  draw: (still: boolean) => void;
  io: IntersectionObserver;
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createScene(canvas: HTMLCanvasElement, camera: THREE.Camera): Scene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const t0 = performance.now();
  let raf = 0;

  const s = { renderer, scene, camera, visible: true } as Scene;

  s.draw = (still) => {
    s.update?.(still ? 4 : (performance.now() - t0) / 1000, still);
    renderer.render(scene, camera);
  };

  const loop = () => {
    raf = 0;
    if (prefersReducedMotion() || !s.visible) { s.draw(true); return; }
    s.draw(false);
    if (s.idle && s.idle()) return;
    raf = requestAnimationFrame(loop);
  };

  s.kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  s.size = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (camera instanceof THREE.PerspectiveCamera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
    s.onResize?.(w, h);
    s.kick();
  };

  const ro = new ResizeObserver(s.size);
  ro.observe(canvas);
  s.io = new IntersectionObserver((entries) => { s.visible = entries[0].isIntersecting; if (s.visible) s.kick(); });
  s.io.observe(canvas);

  s.dispose = () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    s.io.disconnect();
    s.off?.();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = m.material ? ([] as THREE.Material[]).concat(m.material) : [];
      mats.forEach((mat) => {
        (mat as THREE.MeshStandardMaterial).map?.dispose();
        mat.dispose();
      });
    });
    renderer.dispose();
  };

  return s;
}

export const fullscreenVertex = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export const noiseGlsl = `
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++){ v += a * n(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
`;
