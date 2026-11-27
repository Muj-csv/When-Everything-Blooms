// S1 greybox prop placement (throwaway): deterministic stand-ins at roughly the 0.3 slice's density.
// Fills TileMap.occ for occluders so occlusion and later collision read one grid (ARCHITECTURE §6, §7).
import { createRng } from '../core/rng';
import { CHUNK, Terrain, type TileMap, tileIndex } from './islandMap';

export const PROP_KINDS = ['tree', 'pine', 'house', 'fence', 'rock', 'grass', 'crop'] as const;
export type PropKind = (typeof PROP_KINDS)[number];

export interface Prop {
  id: number;            // index into the props array; occ stores id + 1
  kind: PropKind;
  x: number; z: number;  // world position of the footprint's bottom centre
  y: number;
  yaw: number;
  scale: number;
  w: number; d: number;  // footprint in tiles
  occluder: boolean;
  chunk: number;         // chunk index cz * chunksX + cx
}

const g = (m: TileMap, x: number, z: number): string => String.fromCharCode(m.glyph[tileIndex(m, x, z)] ?? 126);

export function placeProps(m: TileMap, seed = 1): Prop[] {
  const rnd = createRng(seed);
  const props: Prop[] = [];
  const chunksX = Math.ceil(m.width / CHUNK);
  const free = (x: number, z: number, w: number, d: number): boolean => {
    for (let j = z; j < z + d; j++) for (let k = x; k < x + w; k++) {
      if (k < 0 || j < 0 || k >= m.width || j >= m.depth) return false;
      if (m.occ[tileIndex(m, k, j)] !== 0) return false;
    }
    return true;
  };
  const add = (kind: PropKind, x: number, z: number, w = 1, d = 1, occluder = false, scale = 1): void => {
    const id = props.length;
    const cx = x + w / 2, cz = z + d / 2;
    const h = m.height[tileIndex(m, x, z)] ?? 0;
    props.push({
      id, kind, x: cx, z: cz, y: h, yaw: Math.floor(rnd() * 4) * (Math.PI / 2) + (kind === 'tree' || kind === 'pine' || kind === 'rock' ? rnd() : 0),
      scale, w, d, occluder,
      chunk: Math.floor(cz / CHUNK) * chunksX + Math.floor(cx / CHUNK),
    });
    if (kind === 'grass' || kind === 'crop') return; // not occupying
    for (let j = z; j < z + d; j++) for (let k = x; k < x + w; k++) m.occ[tileIndex(m, k, j)] = id + 1;
  };
  // 1. Buildings first (footprint stamps).
  const stamp = (glyphs: string, size: number, stride: number, kind: PropKind = 'house'): void => {
    for (let z = 0; z + size <= m.depth; z += stride) for (let x = 0; x + size <= m.width; x += stride) {
      let ok = true;
      for (let j = 0; j < size && ok; j++) for (let k = 0; k < size && ok; k++) if (!glyphs.includes(g(m, x + k, z + j))) ok = false;
      if (ok && free(x, z, size, size)) add(kind, x, z, size, size, true, 1);
    }
  };
  stamp('C', 4, 1);           // Keeper's Cottage
  stamp('S', 4, 1);           // Wyn's shop (slice legend)
  stamp('R', 3, 3);           // Wendhouse ruin
  stamp('#', 3, 4);           // village houses
  stamp('h', 3, 4);           // Lanternquay cabins
  for (let z = 4; z < 26; z += 5) for (let x = 48; x < 76; x += 6) {   // Stillwick chalets, sparse
    if (g(m, x, z) === '*' && g(m, x + 2, z + 2) === '*' && rnd() < 0.55 && free(x, z, 3, 3)) add('house', x, z, 3, 3, true);
  }
  // 2. Per-tile dressing.
  for (let z = 0; z < m.depth; z++) for (let x = 0; x < m.width; x++) {
    const i = tileIndex(m, x, z);
    if (m.occ[i] !== 0) continue;
    const ch = g(m, x, z), t = m.terrain[i]!, r = rnd();
    if (ch === 'n') add('fence', x, z, 1, 1, false);
    else if (ch === 'x') add('fence', x, z, 1, 1, false);
    else if (t === Terrain.Forest) { if (r < 0.42) add('tree', x, z, 1, 1, true, 0.8 + rnd() * 0.5); else if (r < 0.7) add('grass', x, z); }
    else if (ch === '*') { if (r < 0.14) add('pine', x, z, 1, 1, true, 0.8 + rnd() * 0.4); else if (r < 0.17) add('rock', x, z); }
    else if (ch === '^') { if (r < 0.06) add('rock', x, z); else if (r < 0.1) add('pine', x, z, 1, 1, true); }
    else if (ch === 'F') { if (r < 0.6) add('crop', x, z); }
    else if (ch === 'm') { if (r < 0.45) add('grass', x, z); else if (r < 0.47) add('tree', x, z, 1, 1, true); }
    else if (ch === '"' || ch === '_') {
      if (r < 0.025) add('tree', x, z, 1, 1, true, 0.9 + rnd() * 0.4);
      else if (r < 0.035) add('rock', x, z);
      else if (r < 0.3) add('grass', x, z);
    } else if (t === Terrain.Sand && r < 0.015) add('rock', x, z);
  }
  return props;
}
