import * as THREE from 'three';

// 3D T-shirts for the store, built in code (no model files): each cut is a flat outline that gets
// "inflated" like fabric, front and back, with a ribbed collar and the print on the front.
// One WebGL renderer draws every shirt on the page into its own 2D canvas (see TeeView), so many
// cards don't each open a WebGL context.

export type TeeCut = 'clasica' | 'boxy' | 'musculosa' | 'sin-mangas';

type V = [number, number];

// Outlines: the right half, from the centre of the front neckline round to the centre of the hem.
// Units are roughly half a chest width; y goes up. `backNeck` is the higher back neckline.
// `print` is where the print sits on the front: centre y and width.
type Cut = {
  half: (p: THREE.Path) => void;
  frontNeck: V[];
  backNeck: V[];
  print: { y: number; w: number };
  rib?: boolean;
};

const neck = (cx: number, depth: number, top: number, w: number): V[] => {
  // From the centre of the neckline out to its right edge.
  const pts: V[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const a = (t * Math.PI) / 2;
    pts.push([cx + Math.sin(a) * w, top - Math.cos(a) * depth]);
  }
  return pts;
};

const CUTS: Record<TeeCut, Cut> = {
  // Classic loose tee: dropped shoulder, sleeves to the upper arm, hip length.
  clasica: {
    frontNeck: neck(0, 0.24, 1.32, 0.3),
    backNeck: neck(0, 0.07, 1.32, 0.3),
    half: (p) => {
      p.lineTo(0.98, 1.17);
      p.quadraticCurveTo(1.22, 1.06, 1.6, 0.6);
      p.lineTo(1.36, 0.28);
      p.quadraticCurveTo(1.12, 0.48, 0.97, 0.58);
      p.quadraticCurveTo(0.95, -0.3, 0.98, -1.3);
      p.quadraticCurveTo(0.5, -1.36, 0, -1.36);
    },
    print: { y: 0.3, w: 1.3 },
  },
  // Boxy cropped tee: wide body, short, wide sleeves that drop past the shoulder.
  boxy: {
    frontNeck: neck(0, 0.18, 1.3, 0.28),
    backNeck: neck(0, 0.06, 1.3, 0.28),
    half: (p) => {
      p.lineTo(1.1, 1.16);
      p.quadraticCurveTo(1.42, 1.02, 1.82, 0.42);
      p.lineTo(1.5, 0.02);
      p.quadraticCurveTo(1.25, 0.25, 1.1, 0.36);
      p.lineTo(1.12, -0.84);
      p.quadraticCurveTo(0.56, -0.88, 0, -0.88);
    },
    print: { y: 0.36, w: 1.42 },
  },
  // Fitted ribbed tank, high crew neck.
  musculosa: {
    frontNeck: neck(0, 0.16, 1.3, 0.25),
    backNeck: neck(0, 0.05, 1.3, 0.25),
    half: (p) => {
      p.lineTo(0.52, 1.25);
      p.quadraticCurveTo(0.5, 0.66, 0.8, 0.42);
      p.quadraticCurveTo(0.72, -0.1, 0.74, -0.4);
      p.quadraticCurveTo(0.78, -0.8, 0.8, -1.06);
      p.quadraticCurveTo(0.4, -1.1, 0, -1.1);
    },
    print: { y: 0.28, w: 1.06 },
    rib: true,
  },
  // Sleeveless boxy tee (cut-off sleeves), long.
  'sin-mangas': {
    frontNeck: neck(0, 0.2, 1.32, 0.28),
    backNeck: neck(0, 0.06, 1.32, 0.28),
    half: (p) => {
      p.lineTo(1.02, 1.17);
      p.quadraticCurveTo(1.1, 1.12, 1.08, 1.0);
      p.quadraticCurveTo(1.0, 0.6, 1.0, 0.34);
      p.quadraticCurveTo(0.98, -0.5, 1.02, -1.36);
      p.quadraticCurveTo(0.52, -1.42, 0, -1.42);
    },
    print: { y: 0.3, w: 1.3 },
  },
};

// Full closed outline for one side: the neckline given, then the cut's half, mirrored.
function outline(cut: Cut, neckPts: V[]): V[] {
  const p = new THREE.Path();
  p.moveTo(neckPts[0][0], neckPts[0][1]);
  for (const [x, y] of neckPts.slice(1)) p.lineTo(x, y);
  cut.half(p);
  const right = p.getPoints(24).map((v) => [v.x, v.y] as V);
  // Drop near-duplicates.
  const clean: V[] = [];
  for (const q of right) {
    const l = clean[clean.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-4) clean.push(q);
  }
  const left = clean.slice(1, -1).reverse().map(([x, y]) => [-x, y] as V);
  return [...clean, ...left];
}

function signedDistance(poly: V[], x: number, y: number) {
  let d = Infinity;
  let inside = false;
  let nx = 0;
  let ny = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const ex = bx - ax;
    const ey = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    const px = ax + ex * t;
    const py = ay + ey * t;
    const dd = Math.hypot(x - px, y - py);
    if (dd < d) { d = dd; nx = px; ny = py; }
  }
  return { sd: inside ? d : -d, nx, ny };
}

// Soft folds, stronger away from the edges.
const folds = (x: number, y: number) =>
  0.5 * Math.sin(x * 2.3 + y * 0.9) + 0.35 * Math.sin(y * 3.1 - x * 1.4 + 1.7) + 0.2 * Math.sin(x * 5.2 + y * 4.1);

// One side of the shirt as a puffy surface: a grid inside the outline whose height follows the
// distance to the edge, so the edge meets the other side and the middle bulges like filled fabric.
function surface(poly: V[], side: 1 | -1, thickness: number) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const step = (maxX - minX) / 120;
  const cols = Math.ceil((maxX - minX) / step) + 3;
  const rows = Math.ceil((maxY - minY) / step) + 3;
  const R = 0.34; // how far in from the edge it takes to reach full thickness
  const pos: number[] = [];
  const uv: number[] = [];
  const idx = new Int32Array(cols * rows).fill(-1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let x = minX - step + c * step;
      let y = minY - step + r * step;
      const { sd, nx, ny } = signedDistance(poly, x, y);
      if (sd < -step * 1.05) continue;
      let t = 0;
      if (sd <= 0) { x = nx; y = ny; } else t = Math.min(1, sd / R);
      const bulge = Math.sqrt(1 - (1 - t) * (1 - t));
      const z = side * (thickness * bulge + 0.018 * t * folds(x, y));
      idx[r * cols + c] = pos.length / 3;
      pos.push(x, y, z);
      uv.push(x, y);
    }
  }
  const index: number[] = [];
  const tri = (a: number, b: number, c: number) => {
    if (side > 0) index.push(a, b, c);
    else index.push(a, c, b);
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = idx[r * cols + c];
      const b = idx[r * cols + c + 1];
      const d = idx[(r + 1) * cols + c];
      const e = idx[(r + 1) * cols + c + 1];
      const n = [a, b, d, e].filter((v) => v >= 0).length;
      if (n === 4) { tri(a, b, e); tri(a, e, d); }
      else if (n === 3) {
        if (a < 0) tri(b, e, d);
        else if (b < 0) tri(a, e, d);
        else if (d < 0) tri(a, b, e);
        else tri(a, b, d);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Knit texture as a normal map: fine noise, or vertical ribs for the tank.
function knitNormal(rib: boolean) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = Math.random();
      const knit = rib ? 0.5 + 0.5 * Math.sin((x / S) * Math.PI * 2 * 22) : 0.5 + 0.25 * Math.sin((x / S) * Math.PI * 2 * 64) * Math.sin((y / S) * Math.PI * 2 * 48);
      h[y * S + x] = knit * 0.7 + n * 0.3;
    }
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
      const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
      const i = (y * S + x) * 4;
      img.data[i] = 128 - dx * 60;
      img.data[i + 1] = 128 - dy * 60;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rib ? 3 : 5, rib ? 3 : 5);
  return t;
}

function collar(points: V[], z: number, mat: THREE.Material) {
  const full = [...points.slice(1).reverse().map(([x, y]) => [-x, y] as V), ...points];
  const curve = new THREE.CatmullRomCurve3(full.map(([x, y]) => new THREE.Vector3(x, y, z)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.034, 8, false), mat);
}

const SHIRT = '#121110';

function buildTee(cutName: TeeCut, print: THREE.Texture | null) {
  const cut = CUTS[cutName];
  const group = new THREE.Group();
  const T = 0.17;
  const normalMap = knitNormal(!!cut.rib);
  const fabric = new THREE.MeshStandardMaterial({
    color: SHIRT, roughness: 0.92, metalness: 0, side: THREE.DoubleSide,
    normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const front = surface(outline(cut, cut.frontNeck), 1, T);
  const back = surface(outline(cut, cut.backNeck), -1, T * 0.9);
  group.add(new THREE.Mesh(front, fabric), new THREE.Mesh(back, fabric));

  const rib = new THREE.MeshStandardMaterial({ color: '#171614', roughness: 0.85, normalMap, normalScale: new THREE.Vector2(0.6, 0.6) });
  group.add(collar(cut.frontNeck, 0.004, rib), collar(cut.backNeck, -0.004, rib));

  if (print) {
    // The print: the front surface again, just above it, mapped onto the print's rectangle.
    const aspect = print.image.width / print.image.height;
    const w = cut.print.w;
    const h = w / aspect;
    const p = front.clone();
    const posA = p.getAttribute('position');
    const nrm = p.getAttribute('normal');
    const uv = p.getAttribute('uv');
    for (let i = 0; i < posA.count; i++) {
      const x = posA.getX(i);
      const y = posA.getY(i);
      uv.setXY(i, (x + w / 2) / w, (y - (cut.print.y - h / 2)) / h);
      posA.setXYZ(i, x + nrm.getX(i) * 0.003, y + nrm.getY(i) * 0.003, posA.getZ(i) + nrm.getZ(i) * 0.003);
    }
    // Keep only the triangles under the print.
    const src = p.getIndex()!.array;
    const keep: number[] = [];
    const inRect = (i: number) => { const u = uv.getX(i); const v = uv.getY(i); return u > -0.02 && u < 1.02 && v > -0.02 && v < 1.02; };
    for (let i = 0; i < src.length; i += 3) if (inRect(src[i]) || inRect(src[i + 1]) || inRect(src[i + 2])) keep.push(src[i], src[i + 1], src[i + 2]);
    p.setIndex(keep);
    const ink = new THREE.MeshStandardMaterial({
      map: print, transparent: true, alphaTest: 0.04, roughness: 0.8, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      normalMap, normalScale: new THREE.Vector2(0.15, 0.15),
    });
    group.add(new THREE.Mesh(p, ink));
  }

  const box = new THREE.Box3().setFromObject(group);
  const centre = box.getCenter(new THREE.Vector3());
  group.children.forEach((m) => m.position.sub(new THREE.Vector3(centre.x, centre.y, 0)));
  const size = box.getSize(new THREE.Vector3());
  return { group, size };
}

// ---- Shared renderer -------------------------------------------------------------------------

type Stage = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; tee: THREE.Group; size: THREE.Vector3 };

let renderer: THREE.WebGLRenderer | null = null;
let failed = false;
let printPromise: Promise<THREE.Texture | null> | null = null;
const stages = new Map<TeeCut, Stage>();

export const PRINT_SRC = '/img/remera-estampa.png';

function loadPrint() {
  printPromise ??= new Promise((resolve) => {
    new THREE.TextureLoader().load(
      PRINT_SRC,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        resolve(t);
      },
      undefined,
      () => resolve(null),
    );
  });
  return printPromise;
}

function getRenderer() {
  if (renderer || failed) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
  } catch {
    failed = true;
  }
  return renderer;
}

async function stageFor(cut: TeeCut): Promise<Stage | null> {
  const existing = stages.get(cut);
  if (existing) return existing;
  const print = await loadPrint();
  if (stages.get(cut)) return stages.get(cut)!;
  const scene = new THREE.Scene();
  const { group, size } = buildTee(cut, print);
  scene.add(group);
  scene.add(new THREE.HemisphereLight('#f3eee2', '#1a1712', 0.9));
  const key = new THREE.DirectionalLight('#fff4e0', 2.4);
  key.position.set(2.5, 3, 5);
  scene.add(key);
  // Rim lights from behind, so the black shirt stands out from the dark card.
  const rimL = new THREE.DirectionalLight('#c9a227', 2.2);
  rimL.position.set(-4, 2, -3);
  const rimR = new THREE.DirectionalLight('#ece7dc', 1.6);
  rimR.position.set(4, 1, -3);
  scene.add(rimL, rimR);
  const camera = new THREE.PerspectiveCamera(26, 0.8, 0.1, 100);
  const stage = { scene, camera, tee: group, size };
  stages.set(cut, stage);
  return stage;
}

// Draw one shirt, turned `angle` radians, into a 2D canvas. Returns false if there is no WebGL.
export async function drawTee(cut: TeeCut, angle: number, target: HTMLCanvasElement) {
  const r = getRenderer();
  if (!r) return false;
  const stage = await stageFor(cut);
  if (!stage) return false;
  paint(stage, r, angle, target);
  return true;
}

// Synchronous version for animation frames, once the shirt has been drawn once with drawTee.
export function drawTeeNow(cut: TeeCut, angle: number, target: HTMLCanvasElement) {
  const stage = stages.get(cut);
  if (!stage || !renderer) return;
  paint(stage, renderer, angle, target);
}

function paint(stage: Stage, r: THREE.WebGLRenderer, angle: number, target: HTMLCanvasElement) {
  const w = target.width;
  const h = target.height;
  if (!w || !h) return;
  const size = r.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) r.setSize(w, h, false);
  const { camera, tee } = stage;
  camera.aspect = w / h;
  // Fit the shirt (and its widest turn) in the frame with some air around it.
  const fov = (camera.fov * Math.PI) / 180;
  const needH = stage.size.y * 1.18;
  const needW = Math.max(stage.size.x, stage.size.y * 0.6) * 1.12;
  const dist = Math.max(needH / 2 / Math.tan(fov / 2), needW / 2 / Math.tan(fov / 2) / camera.aspect);
  camera.position.set(0, 0.05, dist);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  tee.rotation.set(0.06, angle, 0);
  r.render(stage.scene, camera);
  const g = target.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  g.drawImage(r.domElement, 0, 0, w, h);
}
