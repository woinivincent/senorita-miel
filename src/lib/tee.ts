import * as THREE from 'three';

// 3D T-shirts for the store, built in code (no model files), shown as if on an invisible mannequin.
// The body shape is a stack of rounded cross-sections (neck, shoulders, chest, waist, hips); the
// shirt is a layer of fabric round it that follows the shoulders and chest and, for the loose cuts,
// falls straight from the armpits. The body itself is never drawn. Sleeves are tubes from the shoulders; sleeveless cuts
// have armholes. The print sits on the chest.
// One WebGL renderer draws every shirt on the page into its own 2D canvas (see TeeView), so many
// cards don't each open a WebGL context.

export type TeeCut = 'clasica' | 'boxy' | 'musculosa' | 'sin-mangas';

const TAU = Math.PI * 2;
const SIDE = Math.PI / 2;

// ---- Body shape (not drawn) ---------------------------------------------------------------------------

// Height (y), half width (a), depth to the front (f) and to the back (b). y goes up, units ≈ metres × 4.
const BODY: [number, number, number, number][] = [
  [1.62, 0.2, 0.19, 0.19],
  [1.4, 0.22, 0.21, 0.21],
  [1.33, 0.42, 0.27, 0.27],
  [1.24, 0.74, 0.31, 0.29],
  [1.14, 0.9, 0.34, 0.3],
  [1.02, 0.92, 0.39, 0.31],
  [0.8, 0.86, 0.45, 0.33],
  [0.55, 0.83, 0.47, 0.33],
  [0.25, 0.76, 0.4, 0.31],
  [0.0, 0.68, 0.34, 0.29],
  [-0.4, 0.74, 0.36, 0.32],
  [-0.8, 0.83, 0.4, 0.37],
  [-1.15, 0.84, 0.4, 0.38],
  [-1.3, 0.8, 0.36, 0.34],
];
const TOP = BODY[0][0];
const BOTTOM = BODY[BODY.length - 1][0];

function body(y: number) {
  // Catmull-Rom through the table (by index), so the outline is smooth.
  const n = BODY.length;
  let i = 0;
  while (i < n - 2 && y < BODY[i + 1][0]) i++;
  const y0 = BODY[i][0];
  const y1 = BODY[i + 1][0];
  const t = Math.max(0, Math.min(1, (y0 - y) / (y0 - y1)));
  const p0 = BODY[Math.max(0, i - 1)];
  const p1 = BODY[i];
  const p2 = BODY[i + 1];
  const p3 = BODY[Math.min(n - 1, i + 2)];
  const cr = (k: number) => {
    const a = p0[k], b = p1[k], c = p2[k], d = p3[k];
    return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  };
  return { a: cr(1), f: cr(2), b: cr(3) };
}

// A rounded-rectangle-ish cross-section (superellipse): θ = 0 is the front, θ = π/2 the right side.
const EXP = 2 / 2.6;
function ring(theta: number, a: number, f: number, b: number) {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const x = a * Math.sign(s) * Math.pow(Math.abs(s), EXP);
  const z = (c >= 0 ? f : b) * Math.sign(c) * Math.pow(Math.abs(c), EXP);
  return [x, z];
}

// ---- Cuts --------------------------------------------------------------------------------------

type Hole = { y: number; h: number; w: number }; // armhole: centre height, half height, half width (radians round the body)
type Sleeve = { y: number; angle: number; length: number; root: number; end: number };
type Cut = {
  neckFront: number; // how far the front neckline drops below the back one
  hem: number; // height of the hem
  ease: number; // how far the fabric sits off the body where it touches it
  width: number; // half width it falls to below the armpits (0 = follows the body)
  front: number; // depth it falls to, front and back
  back: number;
  shoulder?: number; // extra width at the shoulders (dropped shoulder)
  sleeve?: Sleeve;
  hole?: Hole;
  print: { y: number; w: number };
  rib?: boolean;
  color: string; // fabric colour
};

// Shapes taken from videos of the real shirts being worn.
const CUTS: Record<TeeCut, Cut> = {
  // Classic regular tee: loose, long (to the top of the thigh), sleeves halfway to the elbow.
  clasica: {
    neckFront: 0.2, hem: -1.3, ease: 0.03, width: 0.92, front: 0.52, back: 0.41, shoulder: 0.03,
    sleeve: { y: 0.9, angle: 0.5, length: 0.78, root: 0.37, end: 0.31 },
    print: { y: 0.36, w: 1.2 },
    color: '#151413',
  },
  // Boxy oversized tee: very wide and cropped at the hip, dropped shoulders, wide sleeves to the elbow.
  boxy: {
    neckFront: 0.16, hem: -0.68, ease: 0.04, width: 1.14, front: 0.58, back: 0.46, shoulder: 0.14,
    sleeve: { y: 0.76, angle: 0.6, length: 0.78, root: 0.48, end: 0.45 },
    print: { y: 0.42, w: 1.2 },
    color: '#141312',
  },
  // Fitted tank, washed black with a green cast, crew neck and deep armholes.
  musculosa: {
    neckFront: 0.17, hem: -1.05, ease: 0.016, width: 0, front: 0, back: 0,
    hole: { y: 0.9, h: 0.42, w: 0.6 },
    print: { y: 0.42, w: 1.18 },
    rib: true,
    color: '#262b28',
  },
  // Oversized sleeveless tee (cut-off sleeves): square shoulders, straight wide body, very deep armholes.
  'sin-mangas': {
    neckFront: 0.19, hem: -1.34, ease: 0.03, width: 1.02, front: 0.53, back: 0.42, shoulder: 0.04,
    hole: { y: 0.6, h: 0.52, w: 0.36 },
    print: { y: 0.38, w: 1.22 },
    color: '#141312',
  },
};

const NECK_BACK = 1.34; // a crew neck sitting at the base of the neck
const neckline = (cut: Cut, theta: number) => NECK_BACK - cut.neckFront * Math.pow((1 + Math.cos(theta)) / 2, 2.2);
const ARMPIT = 0.78;
const smooth = (e0: number, e1: number, x: number) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// A point of the shirt's surface at angle θ round the body and height y.
function shirtPoint(cut: Cut, theta: number, y: number) {
  const { a, f, b } = body(Math.min(TOP, Math.max(BOTTOM, y)));
  let ga = a + cut.ease;
  let gf = f + cut.ease;
  let gb = b + cut.ease;
  if (cut.shoulder) ga += cut.shoulder * smooth(1.34, 1.16, y) * smooth(0.6, 0.95, y);
  if (cut.width) {
    // Below the armpits loose fabric hangs straight instead of following the waist.
    const k = smooth(ARMPIT + 0.12, ARMPIT - 0.2, y);
    ga += (Math.max(ga, cut.width) - ga) * k;
    gf += (Math.max(gf, cut.front) - gf) * k;
    gb += (Math.max(gb, cut.back) - gb) * k;
    // Soft vertical folds that grow towards the hem.
    const fold = 0.014 * smooth(ARMPIT, cut.hem, y) * (Math.sin(theta * 7 + 0.6) + 0.6 * Math.sin(theta * 11 + 2.1));
    ga += fold; gf += fold; gb += fold;
  }
  const [x, z] = ring(theta, ga, gf, gb);
  return new THREE.Vector3(x, y, z);
}

// ---- Geometry helpers --------------------------------------------------------------------------

type Grid = { pos: THREE.Vector3[]; keep: boolean[]; uv: number[] };

// Triangulate a nu × nv grid (closed round u), keeping triangles whose corners are all kept.
function gridGeometry(nu: number, nv: number, g: Grid, flip = false) {
  const index: number[] = [];
  const id = (i: number, j: number) => j * nu + (i % nu);
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < nu; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
      // Faces point outwards (u goes left to right seen from the front, v goes down).
      if (g.keep[a] && g.keep[b] && g.keep[d]) flip ? index.push(a, b, d) : index.push(a, d, b);
      if (g.keep[a] && g.keep[d] && g.keep[c]) flip ? index.push(a, d, c) : index.push(a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos.flatMap((p) => [p.x, p.y, p.z]), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function tube(points: THREE.Vector3[], radius: number, closed: boolean, mat: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(32, points.length), radius, 8, closed), mat);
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

function shirt(cutName: TeeCut, print: THREE.Texture | null) {
  const cut = CUTS[cutName];
  const g = new THREE.Group();
  const normalMap = knitNormal(!!cut.rib);
  const outside = new THREE.MeshStandardMaterial({
    color: cut.color, roughness: 0.93,
    normalMap, normalScale: new THREE.Vector2(0.4, 0.4),
  });
  // The inside of the shirt, seen through the neck and armholes: darker, as it gets less light.
  const inside = new THREE.MeshStandardMaterial({ color: '#0a0908', roughness: 1, side: THREE.BackSide });
  const cloth = (geo: THREE.BufferGeometry) => { const m = new THREE.Group(); m.add(new THREE.Mesh(geo, outside), new THREE.Mesh(geo, inside)); return m; };
  const trim = new THREE.MeshStandardMaterial({ color: new THREE.Color(cut.color).multiplyScalar(0.92), roughness: 0.88 });

  // Body: rows from the neckline down to the hem, columns round the body.
  const NU = 200;
  const NV = 150;
  const hole = cut.hole;
  const holeBand = hole ? 1.8 * Math.max(TAU / NU / hole.w, (NECK_BACK - cut.hem) / NV / hole.h) : 0;
  const grid: Grid = { pos: [], keep: [], uv: [] };
  for (let j = 0; j < NV; j++) {
    const v = j / (NV - 1);
    for (let i = 0; i < NU; i++) {
      let th = (i / NU) * TAU - Math.PI; // -π..π, 0 = front
      const top = neckline(cut, th);
      let y = top + (cut.hem - top) * Math.pow(v, 1.15);
      let keep = true;
      if (hole) {
        // Armholes at both sides; points just inside the hole are moved onto its edge, so the edge is smooth.
        const side = th >= 0 ? SIDE : -SIDE;
        const du = (th - side) / hole.w;
        const dv = (y - hole.y) / hole.h;
        const r = Math.hypot(du, dv);
        if (r < 1) {
          if (r > 1 - holeBand) {
            th = side + (du / r) * hole.w;
            y = hole.y + (dv / r) * hole.h;
          } else keep = false;
        }
      }
      grid.pos.push(shirtPoint(cut, th, y));
      grid.keep.push(keep);
      grid.uv.push(i / NU, v);
    }
  }
  const bodyGeo = gridGeometry(NU, NV, grid);
  g.add(cloth(bodyGeo));

  // Collar rib along the neckline, and a narrow hem.
  const out = (p: THREE.Vector3, d: number) => { const n = new THREE.Vector3(p.x, 0, p.z).normalize(); return p.clone().addScaledVector(n, d); };
  const neckPts: THREE.Vector3[] = [];
  const hemPts: THREE.Vector3[] = [];
  for (let i = 0; i < 96; i++) {
    const th = (i / 96) * TAU - Math.PI;
    neckPts.push(out(shirtPoint(cut, th, neckline(cut, th)), 0.012));
    hemPts.push(out(shirtPoint(cut, th, cut.hem), 0.004));
  }
  g.add(tube(neckPts, cut.rib ? 0.022 : 0.026, true, trim), tube(hemPts, 0.014, true, trim));

  if (hole) {
    // Binding round each armhole.
    for (const side of [SIDE, -SIDE]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU;
        pts.push(out(shirtPoint(cut, side + Math.cos(a) * hole.w, hole.y + Math.sin(a) * hole.h), 0.006));
      }
      g.add(tube(pts, 0.02, true, trim));
    }
  }

  if (cut.sleeve) {
    // Sleeves: slightly flattened tubes from inside the shoulder, out and down.
    const s = cut.sleeve;
    const shoulder = shirtPoint(cut, SIDE, s.y).x;
    for (const dir of [1, -1]) {
      const d = new THREE.Vector3(dir * Math.sin(s.angle), -Math.cos(s.angle), 0);
      const up = new THREE.Vector3(Math.cos(s.angle), dir * Math.sin(s.angle), 0).multiplyScalar(dir); // perpendicular in the xy plane
      const zAxis = new THREE.Vector3(0, 0, 1);
      const root = new THREE.Vector3(dir * (shoulder - s.root * 0.75), s.y, 0);
      const SU = 48;
      const SV = 24;
      const sg: Grid = { pos: [], keep: [], uv: [] };
      for (let j = 0; j < SV; j++) {
        const t = j / (SV - 1);
        const r = s.root + (s.end - s.root) * t;
        const c = root.clone().addScaledVector(d, s.length * t);
        for (let i = 0; i < SU; i++) {
          const a = (i / SU) * TAU;
          const wob = 1 + 0.03 * Math.sin(a * 3 + t * 2) * t;
          const p = c.clone()
            .addScaledVector(up, Math.cos(a) * r * wob)
            .addScaledVector(zAxis, Math.sin(a) * r * 0.82 * wob);
          sg.pos.push(p);
          sg.keep.push(true);
          sg.uv.push(i / SU, t);
        }
      }
      g.add(cloth(gridGeometry(SU, SV, sg, dir < 0)));
      const cuff: THREE.Vector3[] = sg.pos.slice((SV - 1) * SU);
      g.add(tube(cuff, 0.016, true, trim));
    }
  }

  if (print) {
    // The print: the front of the body again, a hair above the fabric, mapped onto the print's rectangle.
    const aspect = print.image.width / print.image.height;
    const w = cut.print.w;
    const h = w / aspect;
    const p = bodyGeo.clone();
    const pos = p.getAttribute('position');
    const nrm = p.getAttribute('normal');
    const uv = p.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, (x + w / 2) / w, (y - (cut.print.y - h / 2)) / h);
      pos.setXYZ(i, x + nrm.getX(i) * 0.004, y + nrm.getY(i) * 0.004, pos.getZ(i) + nrm.getZ(i) * 0.004);
    }
    const src = p.getIndex()!.array;
    const keep: number[] = [];
    const onPrint = (i: number) => {
      const u = uv.getX(i), v = uv.getY(i);
      return pos.getZ(i) > 0 && u > -0.02 && u < 1.02 && v > -0.02 && v < 1.02;
    };
    for (let i = 0; i < src.length; i += 3) if (onPrint(src[i]) && onPrint(src[i + 1]) && onPrint(src[i + 2])) keep.push(src[i], src[i + 1], src[i + 2]);
    p.setIndex(keep);
    const ink = new THREE.MeshStandardMaterial({
      map: print, transparent: true, alphaTest: 0.04, roughness: 0.82, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      normalMap, normalScale: new THREE.Vector2(0.15, 0.15),
    });
    g.add(new THREE.Mesh(p, ink));
  }
  return g;
}

function buildTee(cut: TeeCut, print: THREE.Texture | null) {
  // "Invisible mannequin": the shirt keeps the shape of the body it's on, but the body isn't shown.
  const group = new THREE.Group();
  group.add(shirt(cut, print));
  // The same frame for every cut, so a cropped shirt looks shorter than a long one.
  const top = NECK_BACK + 0.26;
  const bottom = -1.46;
  const size = new THREE.Vector3(3.0, top - bottom, 1);
  group.position.y = -(top + bottom) / 2;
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
  scene.add(new THREE.HemisphereLight('#f3eee2', '#1a1712', 1.15));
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
