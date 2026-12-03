/**
 * Crop vertex format (D-038 construction, ISLA_CROP in IslaMaterial). Every crop keyframe is built
 * silhouette-first from the character kit's tools (extruded / lathed outlines) plus `sheet()` for thin leaves,
 * then merged into ONE geometry per crop: `aCrop.x` says which keyframe a vertex belongs to, so one
 * InstancedMesh draws every stage (the shader collapses the other keyframes). The ink hull is baked in as a
 * flipped-winding copy (`aCrop.w` = 1), so outlines cost no extra draw.
 *
 * Attributes: position, normal, aPart (ramp row, crease, unlit, ink), aSmoothN (hull push), aCrop
 * (keyframe, sway weight, kind 0 body / 1 glow / 2 sparkle / 3 soft glow, hull).
 */
import { BufferAttribute, type BufferGeometry, BufferGeometry as BG, ShapeUtils, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { RampAtlas } from '../materials/ramps';
import { smooth, type Pt } from '../character/shapes';

export const CropKind = { body: 0, glow: 1, sparkle: 2, softGlow: 3 } as const;

export interface CropPiece {
  g: BufferGeometry;
  token: string;
  /** Keyframe index. */
  kf: number;
  /** Sway multiplier (0 = rigid: mounds, stakes). Weight grows with height (y / swayHeight)^1.4. */
  sway?: number;
  kind?: number;
  /** Baked ink hull (default on for body parts, off for mounds and decals). */
  ink?: boolean;
  /** Show the token band regardless of light (decals, beans, sparkle). */
  unlit?: boolean;
  crease?: number;
}

/**
 * A thin two-sided leaf/petal: the outline triangulated front (+Z) and back (−Z), 0 thickness. The hull
 * direction is the in-plane outward normal (from the centroid), so the ink reads round the leaf edge from
 * either side. Far cheaper than an extrude (no side walls): a 7-point leaf is 10 triangles.
 */
export function sheet(pts: Pt[], smoothIt = 0): BufferGeometry {
  const P = smoothIt ? smooth(pts, smoothIt) : pts;
  const contour = P.map((p) => new Vector2(p[0], p[1]));
  if (ShapeUtils.isClockWise(contour)) contour.reverse();
  const faces = ShapeUtils.triangulateShape(contour, []);
  const cx = contour.reduce((a, v) => a + v.x, 0) / contour.length;
  const cy = contour.reduce((a, v) => a + v.y, 0) / contour.length;
  const pos: number[] = [], nor: number[] = [], sn: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (const v of contour) {
      pos.push(v.x, v.y, 0);
      nor.push(0, 0, side);
      const dx = v.x - cx, dy = v.y - cy, d = Math.hypot(dx, dy) || 1;
      sn.push(dx / d, dy / d, side * 0.35);
    }
    for (const f of faces) {
      if (side > 0) idx.push(base + f[0]!, base + f[1]!, base + f[2]!);
      else idx.push(base + f[0]!, base + f[2]!, base + f[1]!);
    }
  }
  const g = new BG();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aSmoothN', new BufferAttribute(new Float32Array(sn), 3));
  g.setIndex(idx);
  return g;
}

/** One-sided flat decal facing +Z (beans in a split pod, the sparkle glyph). */
export function decal(pts: Pt[]): BufferGeometry {
  const g = sheet(pts);
  // keep the front face only
  const idx = g.index!.array;
  g.setIndex(Array.from(idx).slice(0, idx.length / 2));
  return g;
}

const tmp = new Vector3();

/** Normalise one piece into the crop vertex format (+ its hull copy). */
function cropPart(p: CropPiece, atlas: RampAtlas, swayHeight: number): BufferGeometry[] {
  let g = p.g;
  if (!g.index) {
    const n = g.getAttribute('position').count;
    g.setIndex(Array.from({ length: n }, (_, i) => i));
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const crease = g.getAttribute('aCrease');
  const given = g.getAttribute('aSmoothN');
  const keep = new Set(['position', 'normal']);
  for (const name of Object.keys(g.attributes)) if (!keep.has(name)) g.deleteAttribute(name);
  g = g.index ? g : g;
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  const n = pos.count;
  const sn = new Float32Array(n * 3);
  if (given) {
    for (let i = 0; i < n; i++) { tmp.fromBufferAttribute(given, i).normalize(); sn.set([tmp.x, tmp.y, tmp.z], i * 3); }
  } else {
    // smooth normal = average of every normal at a shared position (keeps the hull closed over hard edges)
    const acc = new Map<string, Vector3>();
    const key = (i: number) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
    for (let i = 0; i < n; i++) {
      const k = key(i);
      const v = acc.get(k) ?? acc.set(k, new Vector3()).get(k)!;
      v.add(tmp.fromBufferAttribute(nor, i));
    }
    for (let i = 0; i < n; i++) {
      const v = acc.get(key(i))!;
      if (v.lengthSq() < 1e-8) tmp.fromBufferAttribute(nor, i); else tmp.copy(v);
      tmp.normalize();
      sn.set([tmp.x, tmp.y, tmp.z], i * 3);
    }
  }
  const row = atlas.row(p.token);
  const aPart = new Float32Array(n * 4);
  const aCrop = new Float32Array(n * 4);
  const swayK = p.sway ?? 1;
  for (let i = 0; i < n; i++) {
    aPart[i * 4] = row;
    aPart[i * 4 + 1] = p.crease ?? (crease ? crease.getX(i) : 0);
    aPart[i * 4 + 2] = p.unlit ? 1 : 0;
    aPart[i * 4 + 3] = 1;
    const y = Math.max(0, pos.getY(i));
    aCrop[i * 4] = p.kf;
    aCrop[i * 4 + 1] = swayK * Math.min(1, y / swayHeight) ** 1.4;
    aCrop[i * 4 + 2] = p.kind ?? CropKind.body;
    aCrop[i * 4 + 3] = 0;
  }
  g.setAttribute('aPart', new BufferAttribute(aPart, 4));
  g.setAttribute('aSmoothN', new BufferAttribute(sn, 3));
  g.setAttribute('aCrop', new BufferAttribute(aCrop, 4));
  const out = [g];
  const ink = p.ink ?? (p.kind !== CropKind.glow && !p.unlit);
  if (ink || p.kind === CropKind.sparkle) {
    const h = g.clone();
    const ix = h.index!.array;
    const flipped: number[] = [];
    for (let k = 0; k < ix.length; k += 3) flipped.push(ix[k]!, ix[k + 2]!, ix[k + 1]!);
    h.setIndex(flipped);
    const hc = (h.getAttribute('aCrop') as BufferAttribute).clone();
    for (let i = 0; i < n; i++) hc.setW(i, 1);
    h.setAttribute('aCrop', hc);
    out.push(h);
  }
  return out;
}

export interface BuiltCrop {
  geometry: BufferGeometry;
  keyframes: number;
  /** Triangles per keyframe: body (what you see) and hull (the baked outline). */
  tris: { body: number; hull: number }[];
  /** Triangles submitted per instance (all keyframes + hulls; the inactive ones are degenerate). */
  submitted: number;
}

export function buildCropGeometry(pieces: CropPiece[], atlas: RampAtlas, swayHeight: number): BuiltCrop {
  const parts: BufferGeometry[] = [];
  const keyframes = Math.max(...pieces.map((p) => p.kf)) + 1;
  const tris = Array.from({ length: keyframes }, () => ({ body: 0, hull: 0 }));
  for (const p of pieces) {
    const [body, hull] = cropPart(p, atlas, swayHeight);
    parts.push(body!);
    tris[p.kf]!.body += body!.index!.count / 3;
    if (hull) { parts.push(hull); tris[p.kf]!.hull += hull.index!.count / 3; }
  }
  const geometry = mergeGeometries(parts, false);
  if (!geometry) throw new Error('cropShapes: part attributes do not match');
  for (const p of parts) p.dispose();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return { geometry, keyframes, tris, submitted: geometry.index!.count / 3 };
}
