// Greybox prop stand-ins: the `?grey=1` fallback for pack props, and the code-built crops in both modes (D-037).
// One InstancedMesh per (kind, chunk); triangle counts approximate the packs' medians (ASSETS.md §2).
// Each mesh carries a per-instance `aIslaFade` attribute for the occluder dither.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry,
  Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, type Material, Matrix4, Quaternion, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import { CHUNK } from '../world/islandMap';
import { PROP_KINDS, type Prop, type PropKind } from '../world/props';

function part(g: BufferGeometry, hex: number, tx = 0, ty = 0, tz = 0): BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.deleteAttribute('uv');
  ng.translate(tx, ty, tz);
  const c = new Color(hex), n = ng.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  ng.setAttribute('color', new BufferAttribute(col, 3));
  return ng;
}

function kindGeometry(kind: PropKind): BufferGeometry {
  const parts: BufferGeometry[] = [];
  switch (kind) {
    case 'tree': // ~900 tris
      parts.push(part(new CylinderGeometry(0.12, 0.18, 1.2, 10, 3), 0x7a5a3c, 0, 0.6, 0));
      parts.push(part(new IcosahedronGeometry(0.75, 4), 0x5f9a4a, 0, 1.75, 0));
      parts.push(part(new IcosahedronGeometry(0.5, 3), 0x6aa654, 0.25, 2.35, -0.1));
      break;
    case 'pine': // ~1100 tris
      parts.push(part(new CylinderGeometry(0.1, 0.14, 0.8, 10, 2), 0x6a4e36, 0, 0.4, 0));
      parts.push(part(new ConeGeometry(0.8, 1.4, 32, 6), 0x3f6e5a, 0, 1.3, 0));
      parts.push(part(new ConeGeometry(0.6, 1.1, 32, 5), 0x467a62, 0, 2.0, 0));
      parts.push(part(new ConeGeometry(0.38, 0.8, 32, 4), 0x4d8569, 0, 2.6, 0));
      break;
    case 'house': // ~2,000 tris, scaled to the footprint at instance time (unit = 1 tile)
      parts.push(part(new BoxGeometry(0.8, 0.6, 0.8, 14, 10, 14), 0xe8dcc4, 0, 0.3, 0));
      parts.push(part(new ConeGeometry(0.68, 0.45, 4, 12).rotateY(Math.PI / 4), 0x8c5a52, 0, 0.82, 0));
      parts.push(part(new BoxGeometry(0.08, 0.25, 0.08, 2, 3, 2), 0x9a8a7a, 0.18, 0.95, 0.1));
      parts.push(part(new BoxGeometry(0.16, 0.26, 0.02, 2, 3, 1), 0x6a4a36, 0, 0.13, 0.405));
      break;
    case 'fence': // ~300 tris
      for (const x of [-0.4, 0, 0.4]) parts.push(part(new BoxGeometry(0.08, 0.7, 0.08, 1, 3, 1), 0x9b7d5a, x, 0.35, 0));
      parts.push(part(new BoxGeometry(1, 0.07, 0.05, 6, 1, 1), 0xa88a64, 0, 0.5, 0));
      parts.push(part(new BoxGeometry(1, 0.07, 0.05, 6, 1, 1), 0xa88a64, 0, 0.25, 0));
      parts.push(part(new IcosahedronGeometry(0.32, 1), 0x587f45, 0.1, 0.25, 0.2));
      break;
    case 'rock': // ~320 tris (nature rocks run higher; greybox keeps the count modest)
      parts.push(part(new IcosahedronGeometry(0.35, 3).scale(1, 0.6, 0.85), 0x9a9890, 0, 0.15, 0));
      break;
    case 'grass': // ~72 tris
      parts.push(part(new ConeGeometry(0.08, 0.35, 4, 1), 0x6f9d4c, -0.15, 0.17, 0.05));
      parts.push(part(new ConeGeometry(0.07, 0.3, 4, 1), 0x7aab55, 0.12, 0.15, -0.1));
      parts.push(part(new DodecahedronGeometry(0.1, 0), 0x6a984a, 0.02, 0.08, 0.14));
      break;
    case 'crop': // ~120 tris
      parts.push(part(new IcosahedronGeometry(0.16, 1).scale(1, 0.8, 1), 0xd9d2e8, 0, 0.13, 0));
      parts.push(part(new ConeGeometry(0.12, 0.3, 5, 1), 0x6caa4c, 0, 0.32, 0));
      break;
  }
  const g = mergeGeometries(parts, false)!;
  g.computeBoundingSphere();
  return g;
}

export interface PropHandle { mesh: InstancedMesh; index: number }

export class PropsView {
  readonly group = new Group();
  readonly meshes: InstancedMesh[] = [];
  readonly byKind: Record<PropKind, InstancedMesh[]> = Object.fromEntries(PROP_KINDS.map((k) => [k, []])) as unknown as Record<PropKind, InstancedMesh[]>;
  /** prop id → instance slot, for occlusion fades. */
  readonly handles: PropHandle[] = [];
  readonly trisPerKind: Record<PropKind, number>;

  constructor(props: readonly Prop[], material: Material) {
    const geos = Object.fromEntries(PROP_KINDS.map((k) => [k, kindGeometry(k)])) as Record<PropKind, BufferGeometry>;
    this.trisPerKind = Object.fromEntries(PROP_KINDS.map((k) => [k, geos[k].getAttribute('position').count / 3])) as Record<PropKind, number>;
    const buckets = new Map<string, Prop[]>();
    for (const p of props) {
      const key = `${p.kind}:${p.chunk}`;
      let b = buckets.get(key);
      if (!b) { b = []; buckets.set(key, b); }
      b.push(p);
    }
    const rnd = createRng(99);
    const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scl = new Vector3(), up = new Vector3(0, 1, 0);
    const col = new Color();
    for (const [key, list] of buckets) {
      const kind = key.split(':')[0] as PropKind;
      const src = geos[kind];
      // Share vertex buffers; each mesh gets its own per-instance fade attribute.
      const g = new BufferGeometry();
      for (const name of Object.keys(src.attributes)) g.setAttribute(name, src.getAttribute(name));
      g.setAttribute('aIslaFade', new InstancedBufferAttribute(new Float32Array(list.length), 1));
      const mesh = new InstancedMesh(g, material, list.length);
      mesh.name = `props-${key}`;
      const tall = kind === 'tree' || kind === 'pine' || kind === 'house';
      mesh.castShadow = tall; mesh.receiveShadow = true;
      list.forEach((p, i) => {
        q.setFromAxisAngle(up, p.yaw);
        if (kind === 'house') scl.set(p.w, Math.min(p.w, p.d) * 1.1, p.d);
        else if (kind === 'fence' && (p.w > 1 || p.d > 1)) scl.set(p.w, 1, p.d);
        else scl.setScalar(p.scale);
        pos.set(p.x, p.y, p.z);
        mesh.setMatrixAt(i, m4.compose(pos, q, scl));
        const v = 0.9 + rnd() * 0.2;
        mesh.setColorAt(i, col.setRGB(v, v, v));
        this.handles[p.id] = { mesh, index: i };
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      this.meshes.push(mesh);
      this.byKind[kind].push(mesh);
      this.group.add(mesh);
    }
  }
}

export const CHUNK_TILES = CHUNK;

/** Occluder fade sink used by Occlusion (greybox and pack views both implement it). */
export interface FadeSink { setFade(propId: number, f: number): void; has(propId: number): boolean }

export function greyFadeSink(view: PropsView): FadeSink {
  return {
    has: (id) => view.handles[id] !== undefined,
    setFade(id, f) {
      const h = view.handles[id];
      if (!h) return;
      const a = h.mesh.geometry.getAttribute('aIslaFade') as InstancedBufferAttribute;
      a.setX(h.index, f); a.addUpdateRange(h.index, 1); a.needsUpdate = true;
    },
  };
}
