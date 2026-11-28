// Interaction (ARCHITECTURE §9): resolve the verb for a tile from data/interactions.ts, reach checks, the
// keyboard auto-target, and applying a verb at its impact tick. Pure: no three.js, no DOM.
import type { Verb } from '../core/commands';
import { INTERACTIONS } from '../data/interactions';
import { inBounds, TileFlag, type TileMap, tileIndex } from '../world/islandMap';

/** The verb a tap/act on tile i would perform, or null (nothing to do there). */
export function resolveVerb(m: TileMap, i: number): Verb | null {
  if (i < 0 || i >= m.width * m.depth) return null;
  const facts = { terrain: m.terrain[i]!, flags: m.flags[i]!, occupied: m.occ[i]! !== 0 };
  for (const r of INTERACTIONS) if (r.when(facts)) return r.verb;
  return null;
}

/** In reach = the player's tile is one of the 8 neighbours of the target, on the same level. */
export function inReach(m: TileMap, playerTile: number, target: number): boolean {
  const px = playerTile % m.width, pz = Math.floor(playerTile / m.width);
  const tx = target % m.width, tz = Math.floor(target / m.width);
  const d = Math.max(Math.abs(px - tx), Math.abs(pz - tz));
  return d === 1 && m.height[playerTile] === m.height[target];
}

/**
 * Keyboard auto-target (GAME_DESIGN §11): the nearest actionable tile in the facing arc within 1.5 m, i.e. the
 * neighbour straight ahead, then the two neighbours 45° either side (the nearer angle first, then tile index).
 */
export function autoTarget(m: TileMap, playerTile: number, facing: number): number | null {
  const px = playerTile % m.width, pz = Math.floor(playerTile / m.width);
  const cands: { i: number; da: number }[] = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dz === 0) continue;
    const x = px + dx, z = pz + dz;
    if (!inBounds(m, x, z)) continue;
    let da = Math.abs(Math.atan2(dx, dz) - facing) % (Math.PI * 2);
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (da > Math.PI / 4 + 1e-6) continue;
    cands.push({ i: tileIndex(m, x, z), da });
  }
  cands.sort((a, b) => a.da - b.da || a.i - b.i);
  for (const c of cands) if (resolveVerb(m, c.i) !== null && inReach(m, playerTile, c.i)) return c.i;
  return null;
}

/** Apply a verb's effect to the tile (at the action's impact tick). Returns the new flags. */
export function applyVerb(m: TileMap, verb: Verb, i: number): number {
  switch (verb) {
    case 'till': m.flags[i] = m.flags[i]! | TileFlag.Tilled; break;
  }
  return m.flags[i]!;
}
