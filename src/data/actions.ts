// Verb timings (ARCHITECTURE §9.4): the sim changes the tile at impactTick; clips are authored to match.
// till = the hoe swing (render/character/timings.ts SWING_TICKS: 120 + 90 ms to impact, 410 ms total at 60 Hz).
import type { Verb } from '../core/commands';

export interface ActionTiming { durationTicks: number; impactTick: number }

export const ACTIONS: Record<Verb, ActionTiming> = {
  till: { durationTicks: 25, impactTick: 13 },
};
