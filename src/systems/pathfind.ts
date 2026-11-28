// A* on the tile grid (ARCHITECTURE §8): 8 directions, no corner cutting, integer octile costs (10 / 14) and
// fixed tie-breaks (f, then h, then tile index; neighbours in a fixed order), so the same query always gives the
// same path. If the goal cannot be reached (blocked, cut off, or the node cap is hit) the path ends at the
// nearest reachable tile instead. Then line-of-sight string pulling keeps only the turning points.
// Reused for NPCs later (§20). Pure: no three.js, no DOM.
import { inBounds, type TileMap, tileIndex } from '../world/islandMap';
import { canDiagonal, canEnter } from '../world/walk';

export interface PathResult {
  /** Tile indices from the start tile to the end tile, inclusive. */
  tiles: number[];
  /** True when the end tile satisfies the goal; false = nearest reachable tile instead. */
  reached: boolean;
  expanded: number;
}

export interface PathOptions {
  /** Goal = any tile 8-adjacent to `target` on the target's level (walk next to a thing to act on it). */
  adjacent?: boolean;
  maxNodes?: number;
}

const ORTHO = 10, DIAG = 14;
// E, W, S, N, then SE, SW, NE, NW. Fixed order = deterministic expansion.
const NX = [1, -1, 0, 0, 1, -1, 1, -1] as const;
const NZ = [0, 0, 1, -1, 1, 1, -1, -1] as const;

export function octile(ax: number, az: number, bx: number, bz: number): number {
  const dx = Math.abs(ax - bx), dz = Math.abs(az - bz);
  return ORTHO * Math.max(dx, dz) + (DIAG - ORTHO) * Math.min(dx, dz);
}

/** Binary min-heap of tile indices ordered by (f, h, index). */
class Heap {
  private items: number[] = [];
  constructor(private readonly f: Int32Array, private readonly h: Int32Array) {}
  get size(): number { return this.items.length; }
  private less(a: number, b: number): boolean {
    const fa = this.f[a]!, fb = this.f[b]!;
    if (fa !== fb) return fa < fb;
    const ha = this.h[a]!, hb = this.h[b]!;
    if (ha !== hb) return ha < hb;
    return a < b;
  }
  push(n: number): void {
    const it = this.items;
    it.push(n);
    let i = it.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(it[i]!, it[p]!)) break;
      [it[i], it[p]] = [it[p]!, it[i]!];
      i = p;
    }
  }
  pop(): number {
    const it = this.items;
    const top = it[0]!;
    const last = it.pop()!;
    if (it.length > 0) {
      it[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let s = i;
        if (l < it.length && this.less(it[l]!, it[s]!)) s = l;
        if (r < it.length && this.less(it[r]!, it[s]!)) s = r;
        if (s === i) break;
        [it[i], it[s]] = [it[s]!, it[i]!];
        i = s;
      }
    }
    return top;
  }
}

export function findPath(m: TileMap, walk: Uint8Array, start: number, target: number, opt: PathOptions = {}): PathResult {
  const n = m.width * m.depth;
  const maxNodes = opt.maxNodes ?? 4096;
  const tx = target % m.width, tz = Math.floor(target / m.width);
  const th = m.height[target]!;
  const isGoal = opt.adjacent
    ? (i: number): boolean => {
      const x = i % m.width, z = Math.floor(i / m.width);
      return i !== target && Math.abs(x - tx) <= 1 && Math.abs(z - tz) <= 1 && m.height[i] === th && walk[i] === 1;
    }
    : (i: number): boolean => i === target;
  const heur = (i: number): number => {
    const d = octile(i % m.width, Math.floor(i / m.width), tx, tz);
    return opt.adjacent ? Math.max(0, d - DIAG) : d;
  };

  const g = new Int32Array(n).fill(-1);
  const f = new Int32Array(n), h = new Int32Array(n);
  const parent = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const open = new Heap(f, h);
  g[start] = 0; h[start] = heur(start); f[start] = h[start]!;
  open.push(start);

  // Nearest-reachable fallback: closed node with the smallest (distance to target, g, index).
  let best = start, bestD = octile(start % m.width, Math.floor(start / m.width), tx, tz), bestG = 0;
  let expanded = 0, found = -1;
  while (open.size > 0) {
    const cur = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    expanded++;
    if (isGoal(cur)) { found = cur; break; }
    const cx = cur % m.width, cz = Math.floor(cur / m.width);
    const d = octile(cx, cz, tx, tz), gc = g[cur]!;
    if (d < bestD || (d === bestD && (gc < bestG || (gc === bestG && cur < best)))) { best = cur; bestD = d; bestG = gc; }
    if (expanded >= maxNodes) break;
    for (let k = 0; k < 8; k++) {
      const nx = cx + NX[k]!, nz = cz + NZ[k]!;
      if (!inBounds(m, nx, nz)) continue;
      const ni = tileIndex(m, nx, nz);
      if (closed[ni]) continue;
      const diag = k >= 4;
      if (diag ? !canDiagonal(m, walk, cx, cz, NX[k]!, NZ[k]!) : !canEnter(m, walk, cur, ni)) continue;
      const ng = gc + (diag ? DIAG : ORTHO);
      if (g[ni]! !== -1 && ng >= g[ni]!) continue;
      g[ni] = ng; parent[ni] = cur; h[ni] = heur(ni); f[ni] = ng + h[ni]!;
      open.push(ni);
    }
  }
  const end = found >= 0 ? found : best;
  const tiles: number[] = [];
  for (let i = end; i !== -1; i = parent[i]!) tiles.push(i);
  tiles.reverse();
  return { tiles, reached: found >= 0, expanded };
}

/**
 * Visit every tile a segment passes through (supercover: an exact corner crossing visits both side tiles).
 * Returns false as soon as `visit` does.
 */
export function traverse(m: TileMap, x0: number, z0: number, x1: number, z1: number, visit: (x: number, z: number) => boolean): boolean {
  let x = Math.floor(x0), z = Math.floor(z0);
  const ex = Math.floor(x1), ez = Math.floor(z1);
  const dx = x1 - x0, dz = z1 - z0;
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx === 0 ? Infinity : Math.abs(1 / dx), tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
  let tmx = dx === 0 ? Infinity : ((dx > 0 ? x + 1 : x) - x0) / dx;
  let tmz = dz === 0 ? Infinity : ((dz > 0 ? z + 1 : z) - z0) / dz;
  if (!visit(x, z)) return false;
  for (let guard = 0; guard < m.width + m.depth + 4 && (x !== ex || z !== ez); guard++) {
    if (Math.abs(tmx - tmz) < 1e-9) {
      if (tmx > 1) break;
      if (!visit(x + sx, z) || !visit(x, z + sz)) return false;
      x += sx; z += sz; tmx += tdx; tmz += tdz;
    } else if (tmx < tmz) {
      if (tmx > 1) break;
      x += sx; tmx += tdx;
    } else {
      if (tmz > 1) break;
      z += sz; tmz += tdz;
    }
    if (!visit(x, z)) return false;
  }
  return true;
}

/**
 * True when a body of `radius` can slide straight between the centres of tiles a and b: every tile the
 * centre line and both edge lines touch is walkable and on a's level (level changes stay explicit waypoints).
 */
export function lineOfSight(m: TileMap, walk: Uint8Array, a: number, b: number, radius: number): boolean {
  const ax = (a % m.width) + 0.5, az = Math.floor(a / m.width) + 0.5;
  const bx = (b % m.width) + 0.5, bz = Math.floor(b / m.width) + 0.5;
  const h = m.height[a]!;
  const len = Math.hypot(bx - ax, bz - az);
  if (len === 0) return true;
  const px = (-(bz - az) / len) * radius, pz = ((bx - ax) / len) * radius;
  const ok = (x: number, z: number): boolean => inBounds(m, x, z) && walk[tileIndex(m, x, z)] === 1 && m.height[tileIndex(m, x, z)] === h;
  return traverse(m, ax, az, bx, bz, ok)
    && traverse(m, ax + px, az + pz, bx + px, bz + pz, ok)
    && traverse(m, ax - px, az - pz, bx - px, bz - pz, ok);
}

/** Greedy string pulling: from each anchor, jump to the farthest later tile still in line of sight. */
export function stringPull(m: TileMap, walk: Uint8Array, tiles: readonly number[], radius: number): number[] {
  if (tiles.length <= 2) return [...tiles];
  const out = [tiles[0]!];
  let anchor = 0;
  while (anchor < tiles.length - 1) {
    let next = anchor + 1;
    for (let j = tiles.length - 1; j > anchor + 1; j--) {
      if (lineOfSight(m, walk, tiles[anchor]!, tiles[j]!, radius)) { next = j; break; }
    }
    out.push(tiles[next]!);
    anchor = next;
  }
  return out;
}
