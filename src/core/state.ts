// GameState (ARCHITECTURE §3, §14): everything the sim owns. Render, input and ui read it through selectors;
// save/ serialises the persistent part. No three.js, no DOM.
import type { AssetLookup } from '../data/assetManifest';
import type { CropId } from '../data/crops';
import { BAG, START } from '../data/economy';
import { DEFAULT_FEATURES, type Features } from '../data/features';
import type { ItemId } from '../data/items';
import { COVERED_GLYPHS, FROST_BED_GLYPH } from '../../content/maps/island-s1';
import { TileFlag, type TileMap, tileIndex } from '../world/islandMap';
import type { Prop } from '../world/props';
import { REGION_TABLE, type RegionId } from '../world/regions';
import { buildWalkGrid } from '../world/walk';
import { add, createInventory, type Inventory } from '../systems/inventory';
import { type Calendar, type ClockState, newCalendar, newClock } from '../systems/clock';
import type { SeasonId } from '../data/time';
import type { AlmanacEntry, PlayerId, Verb } from './commands';

/** `chain` = a till that plants the selected seed on the same tile when it ends ("tap = till + plant"). */
export interface ActionState { verb: Verb; tile: number; startTick: number; impactTick: number; endTick: number; seq: number; chain: boolean }
export interface ActJob { tile: number; verb: Verb; seq: number; chain: boolean }

export interface PlayerState {
  readonly id: PlayerId;
  /** Position in world metres (tile i covers [x, x+1)); px/pz = position before the last step (render lerps). */
  x: number; z: number; px: number; pz: number;
  /** Heading in radians, atan2(dx, dz) (0 = facing +z). */
  facing: number;
  /** Held direction (unit vector) or null. */
  dir: { dx: number; dz: number } | null;
  /** Waypoint tiles (string-pulled); the body walks to waypoint centres from index pathI on. */
  path: number[]; pathI: number;
  /** Pending acts, oldest first; jobTile = the job whose approach path is planned (-1 = none). */
  jobs: ActJob[]; jobTile: number;
  action: ActionState | null;
  stuck: number;
  /** Selected hotbar slot (0..BAG.hotbar-1). */
  selected: number;
}

/** One crop on one tile (ARCHITECTURE §11). `days` = nights of growth credited; stage derives from it. */
export interface CropState { crop: CropId; days: number; stage: number; paused: boolean }

export interface RegionState { bloom: number; heldSeason: SeasonId | null; released: boolean }

/** Static soil tag bits (frost bed, covered) and weather-effect tag bits share one layout. */
export const SoilBit = { Frost: 1, Covered: 2, Wet: 4 } as const;

export interface GameState {
  tick: number;
  map: TileMap;
  walk: Uint8Array;
  player: PlayerState;
  /** World seed (rng streams); fixed at new game. */
  seed: number;
  features: Features;
  clock: ClockState;
  calendar: Calendar;
  coins: number;
  bag: Inventory;
  /** Items dropped in the sell box today; paid and emptied at dawn. */
  sellBox: Inventory;
  /** Sparse crop store, keyed by tile index (ARCHITECTURE §11). */
  crops: Map<number, CropState>;
  /** Authored per-tile soil tags (SoilBit): the frost bed, covered tiles. Derived from the map, never saved. */
  staticTags: Uint8Array;
  /** Weather-effect tag bits per tile (Jar of Rime etc., ARCHITECTURE §12). Derived from `effects`; none in round A. */
  fx: Uint8Array;
  regions: Record<RegionId, RegionState>;
  /** Mystery, hints, cards seen (ARCHITECTURE §14). */
  flags: Record<string, boolean | number>;
  /** Your Almanac (O4): append-only firsts. */
  almanac: AlmanacEntry[];
}

/** Authored held seasons per region (WORLD §5; copied into the save so a content edit cannot flip a region). */
const HELD: Record<RegionId, SeasonId | null> = {
  hub: null, spring: 'spring', 'summer-coast': 'summer', autumn: 'autumn', winter: 'winter', observatory: null, sanctuary: null,
};

export interface NewGameOptions {
  seed?: number;
  features?: Partial<Features>;
  /** Override the starting bag/coins (tests). */
  start?: { coins: number; items: readonly (readonly [ItemId, number])[] };
}

/** Build a new game's state: walk grid from the map + curated collision, the start bag and coins, Day 1 15:00. */
export function createGameState(map: TileMap, props: readonly Prop[], assets: AssetLookup, spawn: { x: number; z: number }, opts: NewGameOptions = {}): GameState {
  const walk = buildWalkGrid(map, props, assets);
  for (let i = 0; i < walk.length; i++) if (!walk[i]) map.flags[i] = map.flags[i]! | TileFlag.Blocked;
  const s = nearestWalkable(map, walk, spawn.x, spawn.z);
  const features: Features = { ...DEFAULT_FEATURES, ...opts.features };
  const bag = createInventory(BAG.slots);
  const start = opts.start ?? START;
  for (const [id, n] of start.items) add(bag, id, n);
  if (features.moonbean && !opts.start) add(bag, 'seed.moonbean', START.moonbeanSeeds);
  const regions = {} as Record<RegionId, RegionState>;
  for (const id of [...new Set(REGION_TABLE.map((r) => r.region))].sort()) regions[id] = { bloom: 0, heldSeason: HELD[id], released: HELD[id] === null };
  return {
    tick: 0, map, walk,
    player: { id: 'p1', x: s.x, z: s.z, px: s.x, pz: s.z, facing: Math.PI, dir: null, path: [], pathI: 0, jobs: [], jobTile: -1, action: null, stuck: 0, selected: 0 },
    seed: opts.seed ?? 1,
    features,
    clock: newClock(), calendar: newCalendar(),
    coins: start.coins,
    bag, sellBox: createInventory(BAG.slots),
    crops: new Map(),
    staticTags: buildStaticTags(map), fx: new Uint8Array(map.width * map.depth),
    regions, flags: {}, almanac: [{ day: 1, type: 'arrived', ref: '' }],
  };
}

export function buildStaticTags(m: TileMap): Uint8Array {
  const t = new Uint8Array(m.width * m.depth);
  const frost = FROST_BED_GLYPH.charCodeAt(0);
  const covered = new Set([...COVERED_GLYPHS].map((c) => c.charCodeAt(0)));
  for (let i = 0; i < t.length; i++) {
    if (m.glyph[i] === frost) t[i]! |= SoilBit.Frost;
    if (covered.has(m.glyph[i]!)) t[i]! |= SoilBit.Covered;
  }
  return t;
}

export function nearestWalkable(m: TileMap, walk: Uint8Array, x: number, z: number): { x: number; z: number } {
  const i0 = tileIndex(m, Math.floor(x), Math.floor(z));
  if (walk[i0]) return { x, z };
  let best = -1, bd = Infinity;
  for (let i = 0; i < walk.length; i++) {
    if (!walk[i]) continue;
    const d = Math.hypot((i % m.width) + 0.5 - x, Math.floor(i / m.width) + 0.5 - z);
    if (d < bd) { bd = d; best = i; }
  }
  return { x: (best % m.width) + 0.5, z: Math.floor(best / m.width) + 0.5 };
}
