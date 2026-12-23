import * as THREE from 'three';

// 3D T-shirts for the store, built in code (no model files), in the style of "ghost mannequin"
// product photos: the shirt looks worn by an invisible body.
// Each cut is drawn as its real outline seen from the front (neck, shoulders, sleeves, armholes,
// hem). The front and back panels are that outline "inflated": flat in the middle and rounded
// towards the seams, where they meet. Where the shirt is open (neckline, sleeve ends, hem) the
// panels don't meet, so you see the dark inside, as in a photo. The print sits on the front panel.
// One WebGL renderer draws every shirt on the page into its own 2D canvas (see TeeView), so many
// cards don't each open a WebGL context.

export type TeeCut = 'clasica' | 'boxy' | 'musculosa' | 'sin-mangas';

const TAU = Math.PI * 2;

type V2 = [number, number];
// One step of the right half of the outline, from the side of the neck down to the hem centre:
// a straight line, or a curve bent towards `c`. `open` marks edges where the shirt is open.
type Step = { to: V2; c?: V2; open?: boolean };
type Cut = {
  neck: { side: V2; front: number; back: number }; // neck corner, and the height of the front and back neckline at the centre
  right: Step[];
  print: { y: number; w: number }; // centre height and width of the print
  color: string; // fabric colour
  rib?: boolean;
  depth: number; // how much the front bulges
  pit: V2; // right armpit, where the drape folds start
  sleeved?: boolean;
};

// Outlines traced from videos of the real shirts being worn. Units: the shirts are about 2.7 tall.
const CUTS: Record<TeeCut, Cut> = {
  // Classic regular tee: loose, long, sleeves halfway to the elbow.
  clasica: {
    neck: { side: [0.33, 1.36], front: 1.1, back: 1.3 },
    right: [
      { to: [0.95, 1.17], c: [0.66, 1.31] },
      { to: [1.58, 0.5], c: [1.3, 0.92] },
      { to: [1.16, 0.16], open: true },
      { to: [0.9, 0.5], c: [1.0, 0.3] },
      { to: [0.95, -1.3], c: [0.88, -0.3] },
      { to: [0, -1.33], c: [0.5, -1.33], open: true },
    ],
    print: { y: 0.4, w: 1.36 },
    color: '#151413',
    depth: 0.25,
    pit: [0.9, 0.5],
    sleeved: true,
  },
  // Boxy oversized tee: very wide and cropped at the hip, dropped shoulders, wide sleeves.
  boxy: {
    neck: { side: [0.34, 1.33], front: 1.1, back: 1.27 },
    right: [
      { to: [1.12, 1.12], c: [0.74, 1.28] },
      { to: [1.68, 0.2], c: [1.5, 0.8] },
      { to: [1.2, -0.14], open: true },
      { to: [1.08, 0.3], c: [1.1, 0.04] },
      { to: [1.1, -0.72], c: [1.1, -0.2] },
      { to: [0, -0.74], c: [0.55, -0.74], open: true },
    ],
    print: { y: 0.42, w: 1.36 },
    color: '#141312',
    depth: 0.26,
    pit: [1.08, 0.3],
    sleeved: true,
  },
  // Fitted tank, washed black with a green cast: crew neck, wide straps, deep armholes, shaped waist.
  musculosa: {
    neck: { side: [0.3, 1.37], front: 1.14, back: 1.32 },
    right: [
      { to: [0.6, 1.31], c: [0.45, 1.36] },
      { to: [0.86, 0.6], c: [0.58, 0.78] },
      { to: [0.8, -1.06], c: [0.7, -0.15] },
      { to: [0, -1.09], c: [0.4, -1.09], open: true },
    ],
    print: { y: 0.42, w: 1.26 },
    color: '#262b28',
    rib: true,
    depth: 0.22,
    pit: [0.86, 0.6],
  },
  // Oversized sleeveless tee (cut-off sleeves): square shoulders, straight wide body, very deep armholes.
  'sin-mangas': {
    neck: { side: [0.33, 1.36], front: 1.1, back: 1.3 },
    right: [
      { to: [1.04, 1.16], c: [0.68, 1.3] },
      { to: [1.02, 0.98], c: [1.05, 1.08] },
      { to: [1.0, 0.22], c: [0.84, 0.55] },
      { to: [1.02, -1.34], c: [1.0, -0.6] },
      { to: [0, -1.36], c: [0.5, -1.36], open: true },
    ],
    print: { y: 0.38, w: 1.36 },
    color: '#141312',
    depth: 0.25,
    pit: [1.0, 0.22],
  },
};

// ---- Outline --------------------------------------------------------------------------------------

type Poly = { pts: V2[]; open: boolean[] }; // open[i]: the edge from pts[i] to pts[i + 1]

function sample(from: V2, s: Step, n: number): V2[] {
  const out: V2[] = [];
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    if (!s.c) out.push([from[0] + (s.to[0] - from[0]) * t, from[1] + (s.to[1] - from[1]) * t]);
    else {
      const u = 1 - t;
      out.push([u * u * from[0] + 2 * u * t * s.c[0] + t * t * s.to[0], u * u * from[1] + 2 * u * t * s.c[1] + t * t * s.to[1]]);
    }
  }
  return out;
}

// The whole outline: neckline (front or back), then the right half, then the left half mirrored.
function outline(cut: Cut, front: boolean): Poly {
  const N = 18;
  const neckY = front ? cut.neck.front : cut.neck.back;
  const side = cut.neck.side;
  const right: { p: V2; open: boolean }[] = [];
  let at: V2 = [0, neckY];
  const steps: Step[] = [
    { to: side, c: front ? [side[0] * 0.95, neckY] : [side[0] * 0.8, neckY + 0.01], open: true },
    ...cut.right,
  ];
  for (const s of steps) {
    for (const p of sample(at, s, N)) right.push({ p, open: !!s.open });
    at = s.to;
  }
  // right[i].open says whether the edge arriving at right[i] is open.
  const pts: V2[] = [[0, neckY]];
  const open: boolean[] = [];
  for (const r of right) { open.push(r.open); pts.push(r.p); }
  // Left half: walk back up the mirrored right half (skipping the hem centre, already there).
  for (let i = right.length - 2; i >= 0; i--) {
    open.push(right[i + 1].open);
    pts.push([-right[i].p[0], right[i].p[1]]);
  }
  open.push(right[0].open); // back to the neck centre
  return { pts, open };
}

function inside(poly: Poly, x: number, y: number) {
  let c = false;
  const p = poly.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

// Nearest point on the outline's edges (optionally only the closed ones) and its distance.
function nearest(poly: Poly, x: number, y: number, closedOnly: boolean): { d: number; p: V2 } {
  let best = Infinity;
  let bp: V2 = [x, y];
  const p = poly.pts;
  for (let i = 0; i < p.length; i++) {
    if (closedOnly && poly.open[i]) continue;
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
    const qx = a[0] + dx * t, qy = a[1] + dy * t;
    const d = (x - qx) ** 2 + (y - qy) ** 2;
    if (d < best) { best = d; bp = [qx, qy]; }
  }
  return { d: Math.sqrt(best), p: bp };
}

// ---- Panels ----------------------------------------------------------------------------------------

const X0 = -1.76, X1 = 1.76, Y0 = -1.42, Y1 = 1.44;
const NX = 210, NY = 190;

// Folds of the cloth, as a height added to a panel: drape lines fanning out from the armpits,
// ripples above the hem and along the sleeves, and a slow unevenness so it isn't a perfect shape.
function folds(cut: Cut, x: number, y: number, front: boolean) {
  const hemY = cut.right[cut.right.length - 1].to[1];
  const [px, py] = cut.pit;
  const k = front ? 1 : 0.6;
  let z = 0.025 * Math.sin(x * 2.1 + 0.4) * Math.sin(y * 1.7 + 1.1);
  for (const s of [1, -1]) {
    const dx = (x - s * px) * -s; // positive towards the middle
    const dy = y - py;
    const r = Math.hypot(dx, dy);
    if (dx > -0.05) {
      const a = Math.atan2(-dy, dx + 0.15); // fan from the armpit down and inwards
      z += 0.06 * k * Math.exp(-r / 0.55) * Math.min(1, r / 0.12) * Math.sin(a * 7 + s * 0.8);
    } else if (cut.sleeved) {
      // Along the sleeve: soft rings.
      z += 0.02 * k * Math.sin(Math.hypot(x - s * px, y - py - 0.3) * 16);
    }
  }
  z += 0.035 * k * Math.exp(-(y - hemY) / 0.25) * Math.sin(x * 5.3 + 1.3);
  return z;
}
const ROUND = 0.38; // how far in from a seam the panel reaches its full depth

// One panel (front: +z, back: -z) as a grid clipped to the outline; points just outside are moved
// onto the outline so the edge is smooth. Depth comes from the distance to the closed seams, which the
// front and back share, so the two panels meet there.
function panel(cut: Cut, front: boolean) {
  const poly = outline(cut, front);
  const seams = outline(cut, false); // seams are the same for both; the back outline has every one
  const cw = (X1 - X0) / (NX - 1);
  const ch = (Y1 - Y0) / (NY - 1);
  const ins: boolean[] = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) ins.push(inside(poly, X0 + i * cw, Y1 - j * ch));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx = new Int32Array(NX * NY).fill(-1);
  const D = front ? cut.depth : cut.depth * 0.85;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      let x = X0 + i * cw;
      let y = Y1 - j * ch;
      if (!ins[k]) {
        const near = (i > 0 && ins[k - 1]) || (i < NX - 1 && ins[k + 1]) || (j > 0 && ins[k - NX]) || (j < NY - 1 && ins[k + NX]);
        if (!near) continue;
        const n = nearest(poly, x, y, false);
        if (n.d > 1.6 * Math.max(cw, ch)) continue;
        [x, y] = n.p;
      }
      const d = nearest(seams, x, y, true).d;
      const t = Math.min(1, d / ROUND);
      // Flat in the middle, easing down to the seams (and a hair past them, so front and back overlap
      // there and no gap shows). A gentle curve, not a round one, so it reads as cloth and not a tube.
      let z = D * (1 - (1 - t) * (1 - t)) - 0.02 * (1 - t);
      z += t * folds(cut, x, y, front);
      idx[k] = pos.length / 3;
      pos.push(x, y, front ? z : -z);
      uv.push((x - X0) / (X1 - X0), (y - Y0) / (Y1 - Y0));
    }
  }
  const index: number[] = [];
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const a = idx[j * NX + i], b = idx[j * NX + i + 1], c = idx[(j + 1) * NX + i], d = idx[(j + 1) * NX + i + 1];
      const tri = (p: number, q: number, r: number) => { if (p >= 0 && q >= 0 && r >= 0) front ? index.push(p, r, q) : index.push(p, q, r); };
      // a b / c d, rows go down: (a, c, b) faces +z.
      tri(a, b, d); tri(a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return { geo, poly };
}

function tube(points: THREE.Vector3[], radius: number, closed: boolean, mat: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(32, points.length * 2), radius, 8, closed), mat);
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
      const knit = rib ? 0.5 + 0.5 * Math.sin((x / S) * TAU * 16) : 0.5 + 0.25 * Math.sin((x / S) * TAU * 64) * Math.sin((y / S) * TAU * 48);
      h[y * S + x] = knit * 0.7 + Math.random() * 0.3;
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
  t.repeat.set(rib ? 14 : 10, rib ? 6 : 10);
  return t;
}

// ---- Building the scene ------------------------------------------------------------------------

// Height of a panel at (x, y): read from the panel's own geometry (nearest vertex).
function heightAt(geo: THREE.BufferGeometry, x: number, y: number) {
  const p = geo.getAttribute('position');
  let best = Infinity, z = 0;
  for (let i = 0; i < p.count; i++) {
    const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2;
    if (d < best) { best = d; z = p.getZ(i); }
  }
  return z;
}

function shirt(cutName: TeeCut, print: THREE.Texture | null) {
  const cut = CUTS[cutName];
  const g = new THREE.Group();
  const normalMap = knitNormal(!!cut.rib);
  const outside = new THREE.MeshStandardMaterial({
    color: cut.color, roughness: 0.9,
    normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
  });
  // The inside of the shirt, seen through the neck, sleeves and hem: darker, as it gets less light.
  const inside = new THREE.MeshStandardMaterial({ color: '#070606', roughness: 1, side: THREE.BackSide });
  const trim = new THREE.MeshStandardMaterial({ color: new THREE.Color(cut.color).multiplyScalar(0.9), roughness: 0.85 });

  const fr = panel(cut, true);
  const bk = panel(cut, false);
  for (const geo of [fr.geo, bk.geo]) g.add(new THREE.Mesh(geo, outside), new THREE.Mesh(geo, inside));

  // Ribbed bands along the open edges: collar (front and back), hem, sleeve ends.
  for (const [pp, geo] of [[fr.poly, fr.geo], [bk.poly, bk.geo]] as const) {
    let run: THREE.Vector3[] = [];
    const flush = (isNeck: boolean) => { if (run.length > 2) g.add(tube(run, isNeck ? (cut.rib ? 0.024 : 0.03) : 0.012, false, trim)); run = []; };
    let neckRun = true;
    for (let i = 0; i < pp.pts.length; i++) {
      const a = pp.pts[i];
      if (pp.open[i]) {
        if (!run.length) { neckRun = a[1] > 0.9; run.push(new THREE.Vector3(a[0], a[1], heightAt(geo, a[0], a[1]))); }
        const b = pp.pts[(i + 1) % pp.pts.length];
        run.push(new THREE.Vector3(b[0], b[1], heightAt(geo, b[0], b[1])));
      } else flush(neckRun);
    }
    flush(neckRun);
  }

  if (print) {
    // The print: the front panel again, a hair above the fabric, mapped onto the print's rectangle.
    const aspect = print.image.width / print.image.height;
    const w = cut.print.w;
    const h = w / aspect;
    const p = fr.geo.clone();
    const pos = p.getAttribute('position');
    const nrm = p.getAttribute('normal');
    const uv = p.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, (x + w / 2) / w, (y - (cut.print.y - h / 2)) / h);
      pos.setXYZ(i, x + nrm.getX(i) * 0.003, y + nrm.getY(i) * 0.003, pos.getZ(i) + nrm.getZ(i) * 0.003);
    }
    const src = p.getIndex()!.array;
    const keep: number[] = [];
    const onPrint = (i: number) => { const u = uv.getX(i), v = uv.getY(i); return u > -0.02 && u < 1.02 && v > -0.02 && v < 1.02; };
    for (let i = 0; i < src.length; i += 3) if (onPrint(src[i]) && onPrint(src[i + 1]) && onPrint(src[i + 2])) keep.push(src[i], src[i + 1], src[i + 2]);
    p.setIndex(keep);
    const ink = new THREE.MeshStandardMaterial({
      map: print, transparent: true, alphaTest: 0.04, roughness: 0.8, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      normalMap, normalScale: new THREE.Vector2(0.12, 0.12),
    });
    g.add(new THREE.Mesh(p, ink));
  }
  return g;
}

function buildTee(cut: TeeCut, print: THREE.Texture | null) {
  const group = new THREE.Group();
  group.add(shirt(cut, print));
  // The same frame for every cut, so a cropped shirt looks shorter than a long one.
  const size = new THREE.Vector3(X1 - X0, Y1 - Y0, 1);
  group.position.y = -(Y1 + Y0) / 2;
  const holder = new THREE.Group();
  holder.add(group);
  return { group: holder, size };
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
  // Studio light, like a product photo: a big soft key from the front, a fill, and rims from behind.
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a3530', 1.2));
  // The key comes from high on one side, so the folds catch light and cast soft shade.
  const key = new THREE.DirectionalLight('#ffffff', 3.6);
  key.position.set(-4, 4, 3.2);
  const fill = new THREE.DirectionalLight('#fff6ea', 1.4);
  fill.position.set(4, 0.5, 3);
  const rimL = new THREE.DirectionalLight('#ffffff', 2.4);
  rimL.position.set(-4, 2, -3);
  const rimR = new THREE.DirectionalLight('#ffffff', 2.0);
  rimR.position.set(4, 1, -3);
  scene.add(key, fill, rimL, rimR);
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
  const needH = stage.size.y * 1.04;
  const needW = stage.size.x * 1.06;
  const dist = Math.max(needH / 2 / Math.tan(fov / 2), needW / 2 / Math.tan(fov / 2) / camera.aspect);
  camera.position.set(0, 0.05, dist);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  tee.rotation.set(0.04, angle, 0);
  r.render(stage.scene, camera);
  const g = target.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  g.drawImage(r.domElement, 0, 0, w, h);
}
