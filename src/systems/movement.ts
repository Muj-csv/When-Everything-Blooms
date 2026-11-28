// Player movement (ARCHITECTURE §8): a body of radius r moving continuously on the tile grid, axis-separated so
// it slides along walls. The body is tested as its square footprint against the tiles its leading edge enters;
// a tile blocks when the player could not step into it from the tile the centre stands on (walls, water, cliffs,
// solid props, and 1 m level changes that are not stairs). Pure and deterministic: no three.js, no DOM.
import { type TileMap, tileIndex } from '../world/islandMap';
import { canEnter } from '../world/walk';

const EPS = 1e-6;

export interface Body { x: number; z: number }

function blocks(m: TileMap, walk: Uint8Array, from: number, x: number, z: number): boolean {
  if (x < 0 || z < 0 || x >= m.width || z >= m.depth) return true;
  const to = tileIndex(m, x, z);
  return to !== from && !canEnter(m, walk, from, to);
}

/**
 * Move `b` by (dx, dz) with collision; x first, then z. Moves are expected to be well under one tile per call
 * (a 60 Hz step at walk speed is 0.07 m). Mutates b; returns the distance actually travelled.
 */
export function moveBody(m: TileMap, walk: Uint8Array, b: Body, dx: number, dz: number, r: number): number {
  const ox = b.x, oz = b.z;
  if (dx !== 0) {
    const from = tileIndex(m, Math.floor(b.x), Math.floor(b.z));
    const nx = b.x + dx;
    const edge = Math.floor(dx > 0 ? nx + r : nx - r);
    const cur = Math.floor(dx > 0 ? b.x + r : b.x - r);
    let hit = false;
    // Only a newly entered column can block (already-overlapped tiles were checked when they were entered).
    if (edge !== cur) for (let tz = Math.floor(b.z - r + EPS); tz <= Math.floor(b.z + r - EPS); tz++) if (blocks(m, walk, from, edge, tz)) { hit = true; break; }
    b.x = hit ? (dx > 0 ? Math.max(b.x, edge - r - EPS) : Math.min(b.x, edge + 1 + r + EPS)) : nx;
  }
  if (dz !== 0) {
    const from = tileIndex(m, Math.floor(b.x), Math.floor(b.z));
    const nz = b.z + dz;
    const edge = Math.floor(dz > 0 ? nz + r : nz - r);
    const cur = Math.floor(dz > 0 ? b.z + r : b.z - r);
    let hit = false;
    if (edge !== cur) for (let tx = Math.floor(b.x - r + EPS); tx <= Math.floor(b.x + r - EPS); tx++) if (blocks(m, walk, from, tx, edge)) { hit = true; break; }
    b.z = hit ? (dz > 0 ? Math.max(b.z, edge - r - EPS) : Math.min(b.z, edge + 1 + r + EPS)) : nz;
  }
  return Math.hypot(b.x - ox, b.z - oz);
}
