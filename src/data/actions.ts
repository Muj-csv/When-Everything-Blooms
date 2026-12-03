// Verb timings (ARCHITECTURE §9.4): the sim changes the tile at impactTick; clips are authored to match.
// till = the hoe swing (render/character/timings.ts SWING_TICKS: 120 + 90 ms to impact, 410 ms total at 60 Hz).
// plant / water / harvest reuse that beat until their own clips land; visit is instant on arrival.
import type { Verb } from '../core/commands';

export interface ActionTiming { durationTicks: number; impactTick: number }

export const ACTIONS: Record<Verb, ActionTiming> = {
  till: { durationTicks: 25, impactTick: 13 },
  plant: { durationTicks: 20, impactTick: 10 },
  water: { durationTicks: 25, impactTick: 13 },
  harvest: { durationTicks: 20, impactTick: 10 },
  visit: { durationTicks: 1, impactTick: 1 },
};
