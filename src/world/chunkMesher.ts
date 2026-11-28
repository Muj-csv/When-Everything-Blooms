// Terrain chunk mesher (ARCHITECTURE §6): one 16×16-tile chunk → top faces + cliff skirts as plain typed arrays.
// Pure (no three.js) so it runs in Node tests; render/terrain.ts wraps the arrays in a BufferGeometry.
// Kept code (not throwaway): a tile edit calls meshChunk() for one chunk only.
import { CHUNK, Terrain, TILLED_LIFT, TileFlag, type TileMap, tileIndex } from './islandMap';

export interface ChunkMeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint16Array | Uint32Array;
  quads: number;
  skirtQuads: number;
}

/** Floor for skirts at the island's outer edge (below the sea floor, so the island base shows). */
export const OUTSIDE_FLOOR = -3;

type RGB = readonly [number, number, number];
const PALETTE: Record<number, RGB> = {
  [Terrain.Water]: [0.36, 0.52, 0.58], [Terrain.Sand]: [0.91, 0.84, 0.66], [Terrain.Grass]: [0.55, 0.69, 0.42],
  [Terrain.Soil]: [0.55, 0.40, 0.29], [Terrain.Path]: [0.80, 0.74, 0.62], [Terrain.Cliff]: [0.62, 0.62, 0.58],
  [Terrain.Snow]: [0.66, 0.72, 0.62], [Terrain.Wood]: [0.62, 0.47, 0.33], [Terrain.Forest]: [0.40, 0.56, 0.33],
  [Terrain.Ice]: [0.78, 0.88, 0.94],
};
const CLIFF_SIDE: RGB = [0.52, 0.47, 0.42];
/** Tilled soil: darker, wetter-looking brown in three furrow strips (ridge, trough, ridge) along x. */
const TILLED_RIDGE: RGB = [0.42, 0.27, 0.17];
const TILLED_TROUGH: RGB = [0.28, 0.17, 0.10];
const TILLED_SIDE: RGB = [0.30, 0.20, 0.14];
const FURROWS = 3;

/** Small per-tile hash so the grid reads without a wireframe (±4% value). */
function jitter(x: number, z: number): number {
  let h = (x * 374761393 + z * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return 0.96 + ((h & 0xff) / 255) * 0.08;
}

const DIRS = [
  { dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 },
] as const;

export function meshChunk(m: TileMap, cx: number, cz: number): ChunkMeshData {
  const x0 = cx * CHUNK, z0 = cz * CHUNK;
  const x1 = Math.min(x0 + CHUNK, m.width), z1 = Math.min(z0 + CHUNK, m.depth);
  // Count first so the arrays are allocated exactly once.
  let quads = 0, skirts = 0;
  const tilled = (x: number, z: number): boolean => ((m.flags[tileIndex(m, x, z)] ?? 0) & TileFlag.Tilled) !== 0;
  /** Rendered top: the integer level, plus the soil lift on tilled tiles. */
  const hAt = (x: number, z: number): number => {
    if (x < 0 || z < 0 || x >= m.width || z >= m.depth) return OUTSIDE_FLOOR;
    const h = m.height[tileIndex(m, x, z)] ?? OUTSIDE_FLOOR;
    return tilled(x, z) ? h + TILLED_LIFT : h;
  };
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    quads += tilled(x, z) ? FURROWS : 1;
    const h = hAt(x, z);
    for (const d of DIRS) if (hAt(x + d.dx, z + d.dz) < h) skirts++;
  }
  const total = quads + skirts;
  const positions = new Float32Array(total * 12), normals = new Float32Array(total * 12), colors = new Float32Array(total * 12);
  const indices = total * 4 > 65535 ? new Uint32Array(total * 6) : new Uint16Array(total * 6);
  let v = 0, q = 0;
  const vert = (px: number, py: number, pz: number, nx: number, ny: number, nz: number, c: RGB, k: number): void => {
    const o = v * 3;
    positions[o] = px; positions[o + 1] = py; positions[o + 2] = pz;
    normals[o] = nx; normals[o + 1] = ny; normals[o + 2] = nz;
    colors[o] = c[0] * k; colors[o + 1] = c[1] * k; colors[o + 2] = c[2] * k;
    v++;
  };
  const quad = (): void => {
    const b = v - 4, o = q * 6;
    indices[o] = b; indices[o + 1] = b + 1; indices[o + 2] = b + 2;
    indices[o + 3] = b; indices[o + 4] = b + 2; indices[o + 5] = b + 3;
    q++;
  };
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    const i = tileIndex(m, x, z);
    const isTilled = tilled(x, z);
    const h = hAt(x, z);
    const col = PALETTE[m.terrain[i]!] ?? PALETTE[Terrain.Grass]!;
    const k = jitter(x, z);
    // Top face(s), CCW seen from +y. Tilled tiles get furrow strips along x.
    const strips = isTilled ? FURROWS : 1;
    for (let s = 0; s < strips; s++) {
      const za = z + s / strips, zb = z + (s + 1) / strips;
      const c = isTilled ? (s % 2 === 0 ? TILLED_RIDGE : TILLED_TROUGH) : col;
      vert(x, h, za, 0, 1, 0, c, k); vert(x, h, zb, 0, 1, 0, c, k);
      vert(x + 1, h, zb, 0, 1, 0, c, k); vert(x + 1, h, za, 0, 1, 0, c, k);
      quad();
    }
    for (const d of DIRS) {
      const nh = hAt(x + d.dx, z + d.dz);
      if (nh >= h) continue;
      // Skirt quad on the shared edge, from h down to the neighbour's level; the base is darkened (cliff-base cavity AO).
      const side = isTilled && h - nh < 0.5 ? TILLED_SIDE
        : m.terrain[i] === Terrain.Sand || m.terrain[i] === Terrain.Snow ? col : CLIFF_SIDE;
      const top = 0.95, base = nh <= -1 ? 0.55 : 0.62;
      let ax: number, az: number, bx: number, bz: number;
      if (d.dx === 1) { ax = x + 1; az = z + 1; bx = x + 1; bz = z; }
      else if (d.dx === -1) { ax = x; az = z; bx = x; bz = z + 1; }
      else if (d.dz === 1) { ax = x; az = z + 1; bx = x + 1; bz = z + 1; }
      else { ax = x + 1; az = z; bx = x; bz = z; }
      vert(ax, h, az, d.dx, 0, d.dz, side, top); vert(ax, nh, az, d.dx, 0, d.dz, side, base);
      vert(bx, nh, bz, d.dx, 0, d.dz, side, base); vert(bx, h, bz, d.dx, 0, d.dz, side, top);
      quad();
    }
  }
  return { positions, normals, colors, indices, quads: total, skirtQuads: skirts };
}

export const chunkCounts = (m: TileMap): { cx: number; cz: number } =>
  ({ cx: Math.ceil(m.width / CHUNK), cz: Math.ceil(m.depth / CHUNK) });
