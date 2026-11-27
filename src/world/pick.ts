// Grid picking (ARCHITECTURE §8): a camera ray against the tile heightfield, no meshes and no three.js.
// Walks the ray through the XZ grid (Amanatides–Woo) and returns the first tile whose top surface or
// cliff face it meets. Equivalent to "planes y = h, top level first, first tile whose height equals h wins",
// but exact on cliff faces (a tap on a cliff face picks the tile on top of that cliff).
import { type TileMap, tileTop } from './islandMap';

export interface PickResult { x: number; z: number; i: number; face: 'top' | 'side'; t: number }

export function pickTile(
  m: TileMap, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxTop = 2,
): PickResult | null {
  if (dy >= 0) return null;
  // Clip the ray to the map's XZ box and to y <= maxTop.
  let t0 = Math.max(0, (oy - maxTop) / -dy), t1 = Infinity;
  const clip = (o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-12) return o >= lo && o <= hi;
    let a = (lo - o) / d, b = (hi - o) / d;
    if (a > b) { const s = a; a = b; b = s; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    return t0 <= t1;
  };
  if (!clip(ox, dx, 0, m.width) || !clip(oz, dz, 0, m.depth)) return null;
  const px = ox + dx * t0, pz = oz + dz * t0;
  let x = Math.min(m.width - 1, Math.max(0, Math.floor(px)));
  let z = Math.min(m.depth - 1, Math.max(0, Math.floor(pz)));
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = Math.abs(dx) < 1e-12 ? Infinity : Math.abs(1 / dx);
  const tdz = Math.abs(dz) < 1e-12 ? Infinity : Math.abs(1 / dz);
  let tmx = Math.abs(dx) < 1e-12 ? Infinity : ((dx > 0 ? x + 1 : x) - ox) / dx;
  let tmz = Math.abs(dz) < 1e-12 ? Infinity : ((dz > 0 ? z + 1 : z) - oz) / dz;
  let tEnter = t0;
  for (let guard = 0; guard < m.width + m.depth + 4; guard++) {
    const i = z * m.width + x;
    const top = tileTop(m, i);
    const tExit = Math.min(tmx, tmz, t1);
    const yEnter = oy + dy * tEnter;
    if (yEnter <= top) return { x, z, i, face: yEnter > top - 1e-6 ? 'top' : 'side', t: tEnter };
    const yExit = oy + dy * tExit;
    if (yExit <= top) return { x, z, i, face: 'top', t: (oy - top) / -dy };
    if (tExit >= t1) return null;
    if (tmx < tmz) { x += sx; tEnter = tmx; tmx += tdx; } else { z += sz; tEnter = tmz; tmz += tdz; }
    if (x < 0 || z < 0 || x >= m.width || z >= m.depth) return null;
  }
  return null;
}
