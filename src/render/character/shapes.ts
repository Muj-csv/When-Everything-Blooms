/**
 * Silhouette-first construction kit (D-038), the TypeScript port of the pixel-explainer-reels
 * `kit/shapes.js` method, adapted to skinned game characters:
 *  - every part starts as a 10–25 point 2D outline (or a lathe profile); points tagged 's' stay sharp
 *    through Chaikin smoothing (beard tips, brim edges, fringe points, shawl corners);
 *  - outlines are extruded with a small bevel (the bevel band is tagged as a crease, so lit bevels
 *    catch one ramp band more), round parts are lathed (sharp profile rows become creases);
 *  - symmetric outlines come from mirrorX(half); flat pieces can be wrapped around a body (wrapY) so
 *    a fringe, lapel or apron hugs the form instead of floating;
 *  - decals (eyes, cheeks, buttons) are flat discs laid flush on the surface.
 * `part()` normalises any piece into the character vertex format: one bone (rigid weight 1),
 * a ramp row, crease/unlit/ink flags in `aPart`, and a per-part smooth normal for the ink hull.
 */
import {
  BufferAttribute, BufferGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, ShapeUtils, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { place, type Place } from './geo';

export type Pt = [number, number] | [number, number, 's'];
const isSharp = (p: Pt) => p[2] === 's';

// ── 2D outline tools ──
/** Chaikin smoothing; sharp points ('s') are kept as-is. */
export function smooth(pts: Pt[], iterations = 2): Pt[] {
  let P = pts.map((p) => ({ x: p[0], y: p[1], s: isSharp(p) }));
  for (let k = 0; k < iterations; k++) {
    const out: { x: number; y: number; s: boolean }[] = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i]!;
      const b = P[(i + 1) % P.length]!;
      out.push(a.s ? a : { x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y, s: false });
      out.push(b.s ? { x: 0.4 * a.x + 0.6 * b.x, y: 0.4 * a.y + 0.6 * b.y, s: false } : { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y, s: false });
    }
    P = out;
  }
  return P.map((p) => (p.s ? [p.x, p.y, 's'] : [p.x, p.y]));
}
/** Inset a (roughly star-shaped) outline toward its centroid by distance t. */
export function inset(pts: Pt[], t: number): Pt[] {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map((p) => {
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.max(0, 1 - t / d);
    return isSharp(p) ? [cx + dx * k, cy + dy * k, 's'] : [cx + dx * k, cy + dy * k];
  });
}
/** Right half (x ≥ 0, top to bottom or bottom to top) → closed symmetric outline. */
export function mirrorX(half: Pt[]): Pt[] {
  const back = half.slice().reverse().filter((p) => Math.abs(p[0]) > 1e-6).map((p): Pt => (isSharp(p) ? [-p[0], p[1], 's'] : [-p[0], p[1]]));
  return [...half, ...back];
}
export function ellipsePts(cx: number, cy: number, rx: number, ry: number, n = 12): Pt[] {
  return Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}
function toShape(pts: Pt[]): Shape {
  const s = new Shape();
  pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  s.closePath();
  return s;
}

// ── solids ──
export interface ExtrudeOpts { depth?: number; bevel?: number; smoothIt?: number; holes?: Pt[][]; bevelSeg?: number }
/**
 * Extrude a 2D silhouette, centred in z. The bevel band (normals between cap and side) is tagged
 * `aCrease` = 1. Flat-shaded (non-indexed normals), so walls band cleanly through the ramp.
 */
export function extrude(pts: Pt[], { depth = 0.06, bevel = 0.012, smoothIt = 1, holes = [], bevelSeg = 1 }: ExtrudeOpts = {}): BufferGeometry {
  const P = smoothIt ? smooth(pts, smoothIt) : pts;
  const sh = toShape(P);
  for (const h of holes) {
    const H = smoothIt ? smooth(h, smoothIt) : h;
    const path = new Path();
    H.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    sh.holes.push(path);
  }
  const g = new ExtrudeGeometry(sh, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: bevelSeg, curveSegments: 1, steps: 1,
  });
  g.translate(0, 0, -depth / 2);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const n = g.getAttribute('normal');
  const cr = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) {
    const z = Math.abs(n.getZ(i));
    cr[i] = z > 0.2 && z < 0.97 ? 1 : 0;
  }
  g.setAttribute('aCrease', new BufferAttribute(cr, 1));
  return g;
}

/** Lathe a profile [[radius, y(, 's')], …] (bottom → top) around Y. Sharp rows become crease rings. */
export function lathe(profile: Pt[], seg = 12, phiStart = 0, phiLen = Math.PI * 2): BufferGeometry {
  const g = new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(1e-4, r), y)), seg, phiStart, phiLen);
  g.deleteAttribute('uv');
  const n = profile.length;
  const pos = g.getAttribute('position');
  const cr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) cr[i] = isSharp(profile[i % n]!) ? 1 : 0;
  g.setAttribute('aCrease', new BufferAttribute(cr, 1));
  return g;
}

/** Flat ellipse decal in the XY plane facing +Z. */
export function disc(rx: number, ry: number, seg = 10): BufferGeometry {
  const pts = ellipsePts(0, 0, rx, ry, seg);
  return flat(pts);
}
/** Flat polygon (any 2D outline) facing +Z. */
export function flat(pts: Pt[]): BufferGeometry {
  const contour = pts.map((p) => new Vector2(p[0], p[1]));
  if (ShapeUtils.isClockWise(contour)) contour.reverse();
  const pos: number[] = [];
  for (const f of ShapeUtils.triangulateShape(contour, [])) for (const k of f) pos.push(contour[k]!.x, contour[k]!.y, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  const nn = new Float32Array(pos.length);
  for (let i = 2; i < nn.length; i += 3) nn[i] = 1;
  g.setAttribute('normal', new BufferAttribute(nn, 3));
  g.setAttribute('aCrease', new BufferAttribute(new Float32Array(pos.length / 3), 1));
  return g;
}

/** Bend a piece around a vertical axis at z = −R (x becomes arc length), so flat outlines hug a round body. */
export function wrapY<T extends BufferGeometry>(g: T, R: number): T {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const th = x / R;
    const r = R + z;
    pos.setXYZ(i, r * Math.sin(th), pos.getY(i), r * Math.cos(th) - R);
    if (nor) {
      const nx = nor.getX(i);
      const nz = nor.getZ(i);
      nor.setXYZ(i, nx * Math.cos(th) + nz * Math.sin(th), nor.getY(i), -nx * Math.sin(th) + nz * Math.cos(th));
    }
  }
  pos.needsUpdate = true;
  return g;
}

/** Bend around a horizontal axis at z = −R (y becomes arc length): forehead/back curvature. */
export function wrapX<T extends BufferGeometry>(g: T, R: number): T {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const th = y / R;
    const r = R + z;
    pos.setXYZ(i, pos.getX(i), r * Math.sin(th), r * Math.cos(th) - R);
    if (nor) {
      const ny = nor.getY(i);
      const nz = nor.getZ(i);
      nor.setXYZ(i, nor.getX(i), ny * Math.cos(th) + nz * Math.sin(th), -ny * Math.sin(th) + nz * Math.cos(th));
    }
  }
  pos.needsUpdate = true;
  return g;
}

export { place, type Place };

// ── character vertex format ──
export interface PartOpts {
  bone: number;
  /** RampAtlas row. */
  row: number;
  /** Ink hull weight: 1 = outlined, 0 = no hull (decals, hidden interiors). */
  ink?: number;
  /** 1 = show the token band regardless of light (eyes, cheeks, glow). */
  unlit?: number;
  /** Force crease on/off for the whole part (default: from the geometry's aCrease). */
  crease?: number;
  /** Soft part (faces, hands): never drops to the shadow band, so no hard terminator crosses a face. */
  soft?: boolean;
}

const tmp = new Vector3();
/**
 * Normalise a piece: indexed, position/normal, aPart(row, crease, unlit, ink), aSmoothN, skin data.
 * The smooth normal is the average of all normals sharing a position inside this part, so the
 * hull stays closed over hard bevel edges.
 */
export function part(g: BufferGeometry, o: PartOpts): BufferGeometry {
  if (!g.index) {
    const n = g.getAttribute('position').count;
    const idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new BufferAttribute(idx, 1));
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const crease = g.getAttribute('aCrease');
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const n = pos.count;
  const aPart = new Float32Array(n * 4);
  const sn = new Float32Array(n * 3);
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  const acc = new Map<string, Vector3>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  for (let i = 0; i < n; i++) {
    const k = key(i);
    const v = acc.get(k) ?? acc.set(k, new Vector3()).get(k)!;
    v.add(tmp.fromBufferAttribute(nor, i));
  }
  for (let i = 0; i < n; i++) {
    const v = acc.get(key(i))!;
    tmp.copy(v).normalize();
    sn[i * 3] = tmp.x;
    sn[i * 3 + 1] = tmp.y;
    sn[i * 3 + 2] = tmp.z;
    aPart[i * 4] = o.row;
    aPart[i * 4 + 1] = o.soft ? 2 : (o.crease ?? (crease ? crease.getX(i) : 0));
    aPart[i * 4 + 2] = o.unlit ?? 0;
    aPart[i * 4 + 3] = o.ink ?? 1;
    si[i * 4] = o.bone;
    sw[i * 4] = 1;
  }
  g.setAttribute('aPart', new BufferAttribute(aPart, 4));
  g.setAttribute('aSmoothN', new BufferAttribute(sn, 3));
  g.setAttribute('skinIndex', new BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
  return g;
}

/** Static (non-skinned) variant for props and icons: same format minus skin data. */
export function partStatic(g: BufferGeometry, o: Omit<PartOpts, 'bone'>): BufferGeometry {
  const p = part(g, { ...o, bone: 0 });
  p.deleteAttribute('skinIndex');
  p.deleteAttribute('skinWeight');
  return p;
}

export function mergeParts(parts: BufferGeometry[]): BufferGeometry {
  const m = mergeGeometries(parts, false);
  if (!m) throw new Error('shapes: part attributes do not match');
  for (const p of parts) p.dispose();
  m.computeBoundingSphere();
  m.computeBoundingBox();
  return m;
}

export const tris = (g: BufferGeometry) => (g.index ? g.index.count / 3 : g.getAttribute('position').count / 3);
