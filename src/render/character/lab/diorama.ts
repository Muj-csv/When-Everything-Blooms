/** S2 lab set: a small diorama slab (grass top, rounded lip, earth strata), flora, a hive, rain, contact blobs. */
import {
  type BufferGeometry, Color, DynamicDrawUsage, Group, InstancedMesh, type Material, Matrix4, Mesh, PlaneGeometry,
  Quaternion, Vector3,
} from 'three';
import { box, cylinder, ellipsoid, merge, paintStatic, rbox, place } from '../geo';

/** Small deterministic LCG so lab stills are identical run to run. */
export function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const GRASS = new Color('#7fae5c');
export function buildDiorama(mat: Material, size = 8, opts: { spring?: boolean; clearBand?: boolean } = {}): Group {
  const g = new Group();
  g.name = 'diorama';
  const rnd = lcg(7);
  const parts: BufferGeometry[] = [];
  const grass = opts.spring ? '#a9b56e' : '#7fae5c'; // spring: dry hay-gold meadow before the first rain
  // strata: grass cap, then three earth bands, each a touch inset (ART_DIRECTION §1: rounded lip, 2–3 bands per 1 m)
  parts.push(paintStatic(rbox(size, 0.18, size, 0.08, { pos: [0, -0.09, 0] }), grass, 0.05));
  parts.push(paintStatic(rbox(size - 0.06, 0.34, size - 0.06, 0.05, { pos: [0, -0.33, 0] }), '#9b6a42', 0.0));
  parts.push(paintStatic(rbox(size - 0.12, 0.3, size - 0.12, 0.05, { pos: [0, -0.64, 0] }), '#86593a', 0.0));
  parts.push(paintStatic(rbox(size - 0.2, 0.3, size - 0.2, 0.06, { pos: [0, -0.93, 0] }), '#6b4630', 0.0));
  // per-tile ±4% value variation on an inset top plane so the 1 m grid reads
  const top = new PlaneGeometry(size - 0.16, size - 0.16, size, size).toNonIndexed();
  top.rotateX(-Math.PI / 2);
  top.translate(0, 0.004, 0);
  const tileCol = (p: Vector3) => {
    const tx = Math.floor(p.x + size / 2 - 1e-3 * Math.sign(p.x));
    const tz = Math.floor(p.z + size / 2 - 1e-3 * Math.sign(p.z));
    const h = Math.sin(tx * 12.9898 + tz * 78.233) * 43758.5453;
    const v = (h - Math.floor(h) - 0.5) * 0.06 + ((tx + tz) % 2 === 0 ? 0.006 : -0.006);
    return new Color(grass).multiplyScalar(1 + v);
  };
  {
    const pos = top.getAttribute('position');
    const tri = new Vector3();
    const cols: Color[] = [];
    for (let i = 0; i < pos.count; i += 3) {
      tri.set(0, 0, 0);
      for (let j = 0; j < 3; j++) tri.add(new Vector3().fromBufferAttribute(pos, i + j));
      tri.multiplyScalar(1 / 3);
      const c = tileCol(tri);
      cols.push(c, c, c);
    }
    let k = 0;
    parts.push(paintStatic(top, () => cols[k++]!, 0));
  }
  // stepping-stone path across the front
  for (let i = 0; i < 7; i++) {
    const x = -2.9 + i * 0.88 + (rnd() - 0.5) * 0.2;
    const z = 3.25 + (rnd() - 0.5) * 0.25;
    parts.push(paintStatic(ellipsoid(0.24 + rnd() * 0.08, 0.05, 0.2 + rnd() * 0.06, 9, 4, { pos: [x, 0.0, z], rot: [0, rnd() * 90, 0] }), '#cdbfa8', 0.1));
  }
  // grass tufts (oversized, ART_DIRECTION §1 scale cues) and flowers
  const blooms = opts.spring ? ['#c9b6e4', '#b5d86a', '#efe4f4', '#d9a8c8'] : ['#f1e4c8', '#c9a6d8', '#f2c76b', '#e89a8a'];
  const clear = opts.clearBand ?? true;
  for (let i = 0; i < (clear ? 60 : 90); i++) {
    const x = (rnd() - 0.5) * (size - 0.8);
    const z = (rnd() - 0.5) * (size - 0.8);
    if (clear && x + z > -3.2 && x + z < 1.5) continue; // keep the lineup diagonal (and the row behind it) clear
    if (!clear && Math.hypot(x, z) < 1.1) continue; // keep the Moment's two marks clear
    const tuft = rnd() < 0.62;
    if (tuft) {
      for (let b = 0; b < 3; b++) {
        const a = rnd() * Math.PI * 2;
        parts.push(paintStatic(place(cylinder(0.0, 0.035, 0.2 + rnd() * 0.12, {}, 4), { pos: [x + Math.cos(a) * 0.04, 0.1, z + Math.sin(a) * 0.04], rot: [Math.cos(a) * 18, 0, Math.sin(a) * 18] }), GRASS.clone().multiplyScalar(0.82 + rnd() * 0.25).getStyle(), 0));
      }
    } else {
      const h = 0.18 + rnd() * 0.12;
      parts.push(paintStatic(cylinder(0.008, 0.01, h, { pos: [x, h / 2, z] }, 4), '#5f8a4a', 0));
      const bloom = blooms[Math.floor(rnd() * blooms.length)]!;
      if (opts.spring) parts.push(paintStatic(ellipsoid(0.045, 0.065, 0.045, 6, 4, { pos: [x, h + 0.03, z] }), bloom, 0.1)); // buds, still closed
      else {
        parts.push(paintStatic(ellipsoid(0.07, 0.025, 0.07, 8, 4, { pos: [x, h, z] }), bloom, 0.1));
        parts.push(paintStatic(ellipsoid(0.025, 0.02, 0.025, 6, 3, { pos: [x, h + 0.015, z] }), '#e0a43a', 0));
      }
    }
  }
  // a short picket fence along the back edge for scale
  for (let i = 0; i < 9; i++) {
    const x = -3.4 + i * 0.42;
    parts.push(paintStatic(rbox(0.07, 0.55, 0.05, 0.02, { pos: [x, 0.275, -3.3] }), '#d9c9a8', 0.15));
    parts.push(paintStatic(cylinder(0.0, 0.05, 0.07, { pos: [x, 0.585, -3.3] }, 4), '#d9c9a8', 0.1));
  }
  for (const y of [0.18, 0.42]) parts.push(paintStatic(rbox(3.5, 0.05, 0.03, 0.01, { pos: [-1.72, y, -3.33] }), '#c9b796', 0.15));

  const mesh = new Mesh(merge(parts), mat);
  mesh.name = 'diorama:slab';
  g.add(mesh);
  return g;
}

/** Pell's hive (12 hives at the meadow edge, WORLD §6) for the Moment set. */
export function buildHive(mat: Material): Mesh {
  const parts: BufferGeometry[] = [];
  for (const s of [-1, 1]) for (const z of [-1, 1]) parts.push(paintStatic(rbox(0.05, 0.16, 0.05, 0.015, { pos: [s * 0.17, 0.08, z * 0.17] }), '#6e4a33', 0.2));
  parts.push(paintStatic(rbox(0.46, 0.06, 0.46, 0.02, { pos: [0, 0.18, 0] }), '#a8754a', 0.2));
  parts.push(paintStatic(rbox(0.42, 0.22, 0.42, 0.03, { pos: [0, 0.32, 0] }), '#efe4cc', 0.2));
  parts.push(paintStatic(rbox(0.42, 0.2, 0.42, 0.03, { pos: [0, 0.535, 0] }), '#e2c27a', 0.2));
  parts.push(paintStatic(rbox(0.12, 0.025, 0.02, 0.008, { pos: [0, 0.24, 0.215] }), '#5a3f2e', 0));
  parts.push(paintStatic(place(rbox(0.52, 0.05, 0.52, 0.02), { pos: [0, 0.67, 0], rot: [0, 0, 0] }), '#7a5a46', 0.2));
  parts.push(paintStatic(rbox(0.36, 0.05, 0.36, 0.02, { pos: [0, 0.715, 0] }), '#7a5a46', 0.2));
  const m = new Mesh(merge(parts), mat);
  m.name = 'diorama:hive';
  return m;
}

/** Contact blobs under actors: one InstancedMesh (props bucket), 1 draw for all actors. */
export function buildBlobs(mat: Material, count: number): InstancedMesh {
  const geo = new PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const im = new InstancedMesh(geo, mat, count);
  im.name = 'actors:blobs';
  im.renderOrder = 1;
  im.frustumCulled = false;
  return im;
}

const tm = new Matrix4();
const tq = new Quaternion();
const tv = new Vector3();
const ts = new Vector3();
export function setBlob(im: InstancedMesh, i: number, x: number, z: number, r: number): void {
  im.setMatrixAt(i, tm.compose(tv.set(x, 0.012, z), tq.identity(), ts.set(r * 2.2, 1, r * 1.8)));
  im.instanceMatrix.needsUpdate = true;
}

/** First rain: thin streaks, one InstancedMesh (ambient pool stand-in). Deterministic for stills. */
export class Rain {
  readonly mesh: InstancedMesh;
  private drops: { x: number; y: number; z: number; v: number }[] = [];
  constructor(mat: Material, readonly center: Vector3, readonly count = 170, readonly radius = 5) {
    const geo = paintStatic(box(0.008, 0.2, 0.008), '#e9e6f2', 0);
    this.mesh = new InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'ambient:rain';
    const r = lcg(31);
    for (let i = 0; i < count; i++) this.drops.push({ x: (r() - 0.5) * 2 * radius, y: r() * 4.5, z: (r() - 0.5) * 2 * radius, v: 5.5 + r() * 1.5 });
    this.update(0);
  }
  update(dt: number): void {
    const slant = new Quaternion().setFromAxisAngle(new Vector3(1, 0, -1).normalize(), 0.12);
    this.drops.forEach((d, i) => {
      d.y -= d.v * dt;
      if (d.y < 0.05) d.y += 4.5;
      this.mesh.setMatrixAt(i, tm.compose(tv.set(this.center.x + d.x + d.y * 0.08, d.y, this.center.z + d.z - d.y * 0.08), slant, ts.set(1, 1, 1)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A few bees around the hive ("the bees fly", WORLD §6 beat 3). */
export function buildBees(mat: Material, n = 7): InstancedMesh {
  const geo = merge([paintStatic(ellipsoid(0.03, 0.025, 0.04, 6, 4), '#e0a43a', 0), paintStatic(ellipsoid(0.031, 0.012, 0.012, 6, 3, { pos: [0, 0.0, -0.005] }), '#4a3833', 0)]);
  const im = new InstancedMesh(geo, mat, n);
  im.frustumCulled = false;
  im.name = 'ambient:bees';
  return im;
}
export function updateBees(im: InstancedMesh, at: Vector3, t: number): void {
  for (let i = 0; i < im.count; i++) {
    const a = t * (1.2 + i * 0.17) + i * 2.1;
    const r = 0.35 + (i % 3) * 0.18;
    im.setMatrixAt(i, tm.compose(tv.set(at.x + Math.cos(a) * r, at.y + 0.25 + Math.sin(a * 1.7) * 0.18 + i * 0.05, at.z + Math.sin(a) * r), tq.setFromAxisAngle(ts.set(0, 1, 0), -a), ts.set(1, 1, 1)));
  }
  im.instanceMatrix.needsUpdate = true;
}

/** Sea far below the slab: fades into the horizon fog so the island floats like a model on a table. */
export function buildSea(mat: Material, size = 8): Mesh {
  const sea = paintStatic(new PlaneGeometry(90, 90, 1, 1).rotateX(-Math.PI / 2).translate(0, -1.0, 0), '#6fb3ae', 0);
  const foam = paintStatic(rbox(size - 0.02, 0.02, size - 0.02, 0.01, { pos: [0, -0.99, 0] }), '#cfe5de', 0);
  const m = new Mesh(merge([sea, foam]), mat);
  m.name = 'diorama:sea';
  return m;
}
