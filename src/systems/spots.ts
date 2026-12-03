// Farm spots (content FARM_SPOTS): the bed, the seed stall, the sell box. A tap on any tile of a spot's footprint
// resolves to `visit`; sheet Commands (sleep, buy, sell) are valid only within the spot's reach. Pure.
import { FARM_SPOTS, type FarmSpot, type SpotId } from '../../content/maps/island-s1';
import { type TileMap, tileIndex } from '../world/islandMap';

export function spotById(id: SpotId): FarmSpot {
  return FARM_SPOTS.find((s) => s.id === id)!;
}

/** The spot whose footprint holds tile i, or null. */
export function spotAt(m: TileMap, i: number): FarmSpot | null {
  const x = i % m.width, z = Math.floor(i / m.width);
  for (const s of FARM_SPOTS) {
    const [x0, z0, x1, z1] = s.rect;
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return s;
  }
  return null;
}

/** The tile a visit targets: the footprint tile right in front of where the player stands (the door/counter). */
export function spotDoorTile(m: TileMap, s: FarmSpot): number {
  const [x0, z0, x1, z1] = s.rect;
  const x = Math.min(x1, Math.max(x0, Math.floor(s.stand.x)));
  const z = Math.min(z1, Math.max(z0, Math.floor(s.stand.z)));
  return tileIndex(m, x, z);
}

/** Distance (metres) from a point to the spot's footprint rectangle. */
export function distToSpot(s: FarmSpot, x: number, z: number): number {
  const [x0, z0, x1, z1] = s.rect;
  const dx = Math.max(x0 - x, 0, x - (x1 + 1)), dz = Math.max(z0 - z, 0, z - (z1 + 1));
  return Math.hypot(dx, dz);
}

export const nearSpot = (s: FarmSpot, x: number, z: number): boolean => distToSpot(s, x, z) <= s.reach;
