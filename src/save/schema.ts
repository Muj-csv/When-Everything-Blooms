// Save format, schema 1 (ARCHITECTURE §14). A save is a diff on the authored world: the island layout, props and
// collision come from content; the save holds only what the player changed (farm soil bits, crops), plus the
// player, clock, calendar, coins, inventories, regions, flags and the Almanac log. Plain JSON, so export/import is
// the same text. Pure types and constants: no DOM, no wall clock.
import type { AlmanacEntry } from '../core/commands';
import type { RegionState } from '../core/state';
import type { CropId } from '../data/crops';
import type { Features } from '../data/features';
import type { ItemId } from '../data/items';
import type { SeasonId } from '../data/time';
import type { RegionId } from '../world/regions';

export const SAVE_FORMAT = 'isla-save';
/** The schema this build writes. Bump it only together with a migration in migrations.ts and a new fixture. */
export const CURRENT_SCHEMA = 1;
/** Authored-content revision of the island area; a save records the one it was made on (diff-on-authored seam). */
export const CONTENT_REV = 1;
/** Export/import file extension (plain JSON). */
export const SAVE_EXT = '.islasave';

export interface SavedStack { id: ItemId; qty: number }
export interface SavedCrop { crop: CropId; days: number; stage: number; paused: boolean }

export interface SaveFileV1 {
  format: typeof SAVE_FORMAT;
  schema: 1;
  build: { version: string; sha: string };
  /** ISO times from the browser (metadata only; the sim never reads them). */
  createdAt: string;
  savedAt: string;
  playtimeSec: number;
  seed: number;
  features: Features;
  /** Sim tick at save time (action timings are relative to it; nothing transient is saved). */
  tick: number;
  clock: { day: number; minute: number; sub: number };
  calendar: { year: number; season: SeasonId; released: SeasonId[] };
  coins: number;
  /** A map from day one (co-op seam, ARCHITECTURE §14). */
  players: { p1: { x: number; z: number; facing: number; selected: number } };
  inventories: { bag: (SavedStack | null)[]; sellBox: (SavedStack | null)[] };
  areas: {
    island: {
      contentRev: number;
      /** Player soil bits (tilled, watered) per tile, run-length encoded, base64 (see serialize.ts). */
      flags: string;
      /** Crops keyed by tile index (z * width + x). */
      crops: Record<string, SavedCrop>;
      /** Weather effects (Jar of Rime; none until the jar round). */
      effects: unknown[];
      fillSpots: Record<string, { usedDay: number }>;
    };
  };
  restorations: Record<string, { delivered: Record<string, number>; done: boolean }>;
  regions: Record<RegionId, RegionState>;
  flags: Record<string, boolean | number>;
  /** O4: append-only firsts, `{day, type, ref}`; unknown types from later builds are kept. */
  almanac: AlmanacEntry[];
}

export type SaveFile = SaveFileV1;

/** Metadata the app supplies when writing (the sim never reads the wall clock or the build). */
export interface SaveMeta { createdAt: string; savedAt: string; build: { version: string; sha: string } }

export class SaveError extends Error {
  constructor(readonly code: 'notJson' | 'notASave' | 'newerSchema' | 'olderSchema' | 'badShape' | 'unsafeKey', message: string) {
    super(message);
    this.name = 'SaveError';
  }
}
