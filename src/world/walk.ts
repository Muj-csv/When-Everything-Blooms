// Walkability (ARCHITECTURE §8): which tiles a player can stand on, and which neighbour moves are allowed.
// Terrain decides first (no water, no cliffs), then curated model `collision` fields from the manifest through
// TileMap.occ (solid and trunk block their footprint; none is walk-through). Heights: equal levels connect;
// a 1 m level change is a step, allowed only where either side is path or wood (paths and jetties are the
// stairs until authored ramp tiles exist). Pure data: no three.js, no DOM.
import type { AssetLookup } from '../data/assetManifest';
import { Terrain, type TileMap, tileIndex } from './islandMap';
import type { Prop } from './props';

const WALKABLE_TERRAIN = new Set<number>([
  Terrain.Sand, Terrain.Grass, Terrain.Soil, Terrain.Path, Terrain.Snow, Terrain.Wood, Terrain.Forest, Terrain.Ice,
]);
const STAIR_TERRAIN = new Set<number>([Terrain.Path, Terrain.Wood]);

/** 1 = a player may stand here. */
export function buildWalkGrid(m: TileMap, props: readonly Prop[], assets: AssetLookup): Uint8Array {
  const w = new Uint8Array(m.width * m.depth);
  for (let i = 0; i < w.length; i++) {
    if (!WALKABLE_TERRAIN.has(m.terrain[i]!) || m.height[i]! < 0) continue;
    const o = m.occ[i]!;
    if (o !== 0) {
      const p = props[o - 1];
      const info = p?.asset ? assets(p.asset) : undefined;
      if (!info || info.collision !== 'none') continue; // solid, trunk, or unknown → blocked
    }
    w[i] = 1;
  }
  return w;
}

/** Height rule between two edge-adjacent tiles. */
export function stepOk(m: TileMap, a: number, b: number): boolean {
  const dh = m.height[a]! - m.height[b]!;
  if (dh === 0) return true;
  if (dh !== 1 && dh !== -1) return false;
  return STAIR_TERRAIN.has(m.terrain[a]!) || STAIR_TERRAIN.has(m.terrain[b]!);
}

/** May the player go from tile `a` into edge-adjacent tile `b`? */
export function canEnter(m: TileMap, walk: Uint8Array, a: number, b: number): boolean {
  return walk[b] === 1 && stepOk(m, a, b);
}

/**
 * Diagonal move from (x, z) by (dx, dz), both ±1: no corner cutting (both orthogonal neighbours must be
 * enterable) and no level change anywhere in the 2×2 block.
 */
export function canDiagonal(m: TileMap, walk: Uint8Array, x: number, z: number, dx: number, dz: number): boolean {
  const a = tileIndex(m, x, z), ox = tileIndex(m, x + dx, z), oz = tileIndex(m, x, z + dz), d = tileIndex(m, x + dx, z + dz);
  const h = m.height[a]!;
  return walk[ox] === 1 && walk[oz] === 1 && walk[d] === 1
    && m.height[ox] === h && m.height[oz] === h && m.height[d] === h;
}

/** Bounding box of walkable tiles (camera bounds). */
export function walkBounds(m: TileMap, walk: Uint8Array): { minX: number; minZ: number; maxX: number; maxZ: number } {
  let minX = m.width, minZ = m.depth, maxX = 0, maxZ = 0;
  for (let z = 0; z < m.depth; z++) for (let x = 0; x < m.width; x++) {
    if (walk[tileIndex(m, x, z)] !== 1) continue;
    minX = Math.min(minX, x); minZ = Math.min(minZ, z); maxX = Math.max(maxX, x + 1); maxZ = Math.max(maxZ, z + 1);
  }
  return { minX, minZ, maxX, maxZ };
}
