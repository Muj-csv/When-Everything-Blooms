/** Geometry helpers for the rigid-part kit: build a primitive, place it, paint it, weight it to one bone, merge. */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const D2R = Math.PI / 180;

export interface Place {
  pos?: [number, number, number];
  /** Degrees, Euler XYZ. */
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
}

export function place<T extends BufferGeometry>(g: T, p: Place): T {
  const s = p.scale ?? 1;
  const sv = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s);
  const r = p.rot ?? [0, 0, 0];
  const q = new Quaternion().setFromEuler(new Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'XYZ'));
  g.applyMatrix4(new Matrix4().compose(new Vector3(...(p.pos ?? [0, 0, 0])), q, sv));
  return g;
}

// ── primitives (low segment counts: the kit must land at ~800–1,500 triangles) ──
export const ellipsoid = (rx: number, ry: number, rz: number, ws = 9, hs = 6, p: Place = {}) =>
  place(place(new SphereGeometry(1, ws, hs), { scale: [rx, ry, rz] }), p);
export const dome = (rx: number, ry: number, rz: number, thetaLen: number, ws = 12, hs = 5, p: Place = {}) =>
  place(place(new SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, thetaLen), { scale: [rx, ry, rz] }), p);
export const capsule = (r: number, len: number, p: Place = {}, radial = 7, cap = 2) =>
  place(new CapsuleGeometry(r, len, cap, radial), p);
export const cylinder = (rTop: number, rBot: number, h: number, p: Place = {}, seg = 10, open = false) =>
  place(new CylinderGeometry(rTop, rBot, h, seg, 1, open), p);
export const torus = (R: number, r: number, p: Place = {}, radial = 4, tubular = 10, arc = Math.PI * 2) =>
  place(new TorusGeometry(R, r, radial, tubular, arc), p);
export const rbox = (w: number, h: number, d: number, radius: number, p: Place = {}, seg = 1) =>
  place(new RoundedBoxGeometry(w, h, d, seg, Math.min(radius, Math.min(w, h, d) / 2 - 1e-4)), p);
export const box = (w: number, h: number, d: number, p: Place = {}) => place(new BoxGeometry(w, h, d), p);
export const disc = (r: number, p: Place = {}, seg = 12) => place(new CircleGeometry(r, seg), p);
/** Revolved profile, points as [radius, y] from bottom to top. */
export const lathe = (pts: [number, number][], seg = 12, p: Place = {}, phiStart = 0, phiLen = Math.PI * 2) =>
  place(new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), seg, phiStart, phiLen), p);

export interface PartPaint {
  bone: number;
  color: ColorRepresentation;
  /** 0 = lit, 1 = unlit (face decals). */
  unlit?: number;
  /** Underside darkening (cheap baked AO), default 0.2. */
  ao?: number;
}

const tmpC = new Color();
/** Normalise attributes so every part merges: index, no uv, aCol (vec4), skinIndex, skinWeight. */
export function paint(g: BufferGeometry, o: PartPaint): BufferGeometry {
  const geo = g;
  if (!geo.index) {
    const n = geo.getAttribute('position').count;
    const idx = new Uint16Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    geo.setIndex(new BufferAttribute(idx, 1));
  }
  for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const n = pos.count;
  const col = new Float32Array(n * 4);
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  tmpC.set(o.color);
  const ao = o.ao ?? 0.2;
  for (let i = 0; i < n; i++) {
    const shade = 1 - ao * Math.max(0, -nor.getY(i));
    col[i * 4] = tmpC.r * shade;
    col[i * 4 + 1] = tmpC.g * shade;
    col[i * 4 + 2] = tmpC.b * shade;
    col[i * 4 + 3] = o.unlit ?? 0;
    si[i * 4] = o.bone;
    sw[i * 4] = 1;
  }
  geo.setAttribute('aCol', new BufferAttribute(col, 4));
  geo.setAttribute('skinIndex', new BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new BufferAttribute(sw, 4));
  return geo;
}

/** For non-skinned meshes (lab diorama): same attributes minus skin data. */
export function paintStatic(g: BufferGeometry, color: ColorRepresentation | ((p: Vector3, n: Vector3) => Color), ao = 0.2): BufferGeometry {
  const geo = paint(g, { bone: 0, color: typeof color === 'function' ? '#ffffff' : color, ao });
  geo.deleteAttribute('skinIndex');
  geo.deleteAttribute('skinWeight');
  if (typeof color === 'function') {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    const c = geo.getAttribute('aCol') as BufferAttribute;
    const p = new Vector3();
    const nn = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      nn.fromBufferAttribute(nor, i);
      const k = color(p, nn);
      const shade = 1 - ao * Math.max(0, -nn.y);
      c.setXYZW(i, k.r * shade, k.g * shade, k.b * shade, 0);
    }
  }
  return geo;
}

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const m = mergeGeometries(parts, false);
  if (!m) throw new Error('character kit: part attributes do not match');
  for (const p of parts) p.dispose();
  m.computeBoundingSphere();
  return m;
}

// ── face decals: flat 2D shapes conformed onto the head ellipsoid ──
export interface HeadFrame { center: Vector3; radii: Vector3 }

/** Map a 2D shape at face coords (u right, v up, metres from head centre) onto the head surface. */
export function faceDecal(shape: Shape, head: HeadFrame, offset: number, curveSeg = 6): BufferGeometry {
  const g = new ShapeGeometry(shape, curveSeg);
  const pos = g.getAttribute('position');
  const nor = new Float32Array(pos.count * 3);
  const { x: a, y: b, z: c } = head.radii;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getY(i);
    const k = Math.max(0.02, 1 - (u / a) ** 2 - (v / b) ** 2);
    const z = c * Math.sqrt(k);
    const n = new Vector3(u / (a * a), v / (b * b), z / (c * c)).normalize();
    pos.setXYZ(i, head.center.x + u + n.x * offset, head.center.y + v + n.y * offset, head.center.z + z + n.z * offset);
    nor[i * 3] = n.x;
    nor[i * 3 + 1] = n.y;
    nor[i * 3 + 2] = n.z;
  }
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  return g;
}

export function ovalShape(cx: number, cy: number, rx: number, ry: number): Shape {
  const s = new Shape();
  s.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, 0);
  return s;
}

/** A curved band (stroke) along a circle arc; angles in degrees, counter-clockwise from +u. */
export function arcBand(cx: number, cy: number, radius: number, thick: number, a0: number, a1: number, steps = 6): Shape {
  const s = new Shape();
  const ro = radius + thick / 2;
  const ri = radius - thick / 2;
  for (let i = 0; i <= steps; i++) {
    const t = (a0 + ((a1 - a0) * i) / steps) * D2R;
    const x = cx + Math.cos(t) * ro;
    const y = cy + Math.sin(t) * ro;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = (a0 + ((a1 - a0) * i) / steps) * D2R;
    s.lineTo(cx + Math.cos(t) * ri, cy + Math.sin(t) * ri);
  }
  return s;
}

export function tearShape(cx: number, cy: number, r: number): Shape {
  const s = new Shape();
  s.moveTo(cx, cy + r * 2.2);
  s.quadraticCurveTo(cx + r * 1.1, cy + r * 0.2, cx, cy - r);
  s.quadraticCurveTo(cx - r * 1.1, cy + r * 0.2, cx, cy + r * 2.2);
  return s;
}

export function triangleCount(g: BufferGeometry): number {
  return g.index ? g.index.count / 3 : g.getAttribute('position').count / 3;
}
