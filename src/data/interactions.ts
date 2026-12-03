// Interaction table (ARCHITECTURE §9.3, GAME_DESIGN §6 auto-tool): first matching rule wins. Rules read tile facts
// plus the selected hotbar item; the target decides the verb, the held item matters only when valid on the target.
// Till never applies to a planted (or already tilled) tile, nor under a prop; nothing ever destroys player work.
import { Terrain, TileFlag } from '../world/islandMap';
import type { Verb } from '../core/commands';

export interface TileFacts {
  terrain: number;
  flags: number;
  occupied: boolean;
  /** The tile belongs to a farm spot (bed, stall, sell box). */
  spot: boolean;
  /** The crop standing here, if any. */
  crop: { ripe: boolean; wantsWater: boolean } | null;
  /** Watered today (tile flag or a wet weather effect). */
  watered: boolean;
  /** A plantable seed is selected on the hotbar. */
  seed: boolean;
}

export interface InteractionRule { verb: Verb; when(t: TileFacts): boolean }

const tilled = (t: TileFacts): boolean => (t.flags & TileFlag.Tilled) !== 0;
const planted = (t: TileFacts): boolean => (t.flags & TileFlag.Planted) !== 0;

export const INTERACTIONS: readonly InteractionRule[] = [
  { verb: 'visit', when: (t) => t.spot },
  { verb: 'harvest', when: (t) => t.crop !== null && t.crop.ripe },
  // Moonbean never offers water ("no water verb"); a watered or ripe crop offers nothing to water.
  { verb: 'water', when: (t) => t.crop !== null && t.crop.wantsWater && !t.watered },
  { verb: 'plant', when: (t) => tilled(t) && !planted(t) && t.seed },
  { verb: 'water', when: (t) => tilled(t) && !planted(t) && !t.watered },
  // Bare soil: till (with seeds selected the sim chains a plant onto the same tap: "tap = till + plant").
  { verb: 'till', when: (t) => t.terrain === Terrain.Soil && !t.occupied && !tilled(t) && !planted(t) },
];
