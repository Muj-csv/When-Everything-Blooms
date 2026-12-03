// Interaction (ARCHITECTURE §9): resolve the verb for a tile from data/interactions.ts (tile facts + the selected
// hotbar item), reach checks, the keyboard auto-target, and applying a verb at its impact tick. Pure.
import type { Verb } from '../core/commands';
import type { GameState } from '../core/state';
import { INTERACTIONS, type TileFacts } from '../data/interactions';
import { inBounds, type TileMap, tileIndex } from '../world/islandMap';
import { cropFacts, seedCrop, soilTags } from './farming';
import { spotAt } from './spots';

/** The item in the selected hotbar slot, or null. */
export function selectedItem(st: GameState): GameState['bag']['slots'][number] {
  return st.bag.slots[st.player.selected] ?? null;
}

export function tileFacts(st: GameState, i: number): TileFacts {
  const m = st.map;
  return {
    terrain: m.terrain[i]!, flags: m.flags[i]!, occupied: m.occ[i]! !== 0,
    spot: spotAt(m, i) !== null,
    crop: cropFacts(st, i),
    watered: soilTags(st, i).watered,
    seed: seedCrop(selectedItem(st)?.id ?? null) !== null,
  };
}

/** The verb a tap/act on tile i would perform, or null (nothing to do there). */
export function resolveVerb(st: GameState, i: number): Verb | null {
  if (!Number.isInteger(i) || i < 0 || i >= st.map.width * st.map.depth) return null;
  const facts = tileFacts(st, i);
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
export function autoTarget(st: GameState, playerTile: number, facing: number): number | null {
  const m = st.map;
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
  for (const c of cands) if (resolveVerb(st, c.i) !== null && inReach(m, playerTile, c.i)) return c.i;
  return null;
}
