// Interaction table (ARCHITECTURE §9.3): first matching rule wins. 0.2 has one rule: bare soil → till.
// Rules read tile state only; the held item joins the rule shape when the hotbar lands (0.3).
import { Terrain, TileFlag } from '../world/islandMap';
import type { Verb } from '../core/commands';

export interface TileFacts { terrain: number; flags: number; occupied: boolean }

export interface InteractionRule { verb: Verb; when(t: TileFacts): boolean }

export const INTERACTIONS: readonly InteractionRule[] = [
  // Till never applies to a planted (or already tilled) tile, nor under a prop.
  { verb: 'till', when: (t) => t.terrain === Terrain.Soil && !t.occupied && (t.flags & (TileFlag.Tilled | TileFlag.Planted)) === 0 },
];
