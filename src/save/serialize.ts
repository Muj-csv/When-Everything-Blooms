// Serialize / validate / apply (ARCHITECTURE §14). `toSave` reads GameState between sim steps (never during one);
// `parseSave` turns untrusted text (storage or an imported file) into a checked SaveFile: JSON only, no `__proto__`
// / `constructor` / `prototype` keys anywhere, no unknown keys, every id known, every number in range; then
// migrations run. `applySave` writes a save onto a freshly built world (the authored layer) in place. Pure: the
// caller supplies the timestamps and the build.
import type { AlmanacEntry } from '../core/commands';
import { type GameState, nearestWalkable, type RegionState } from '../core/state';
import { isCropId, ripeStage } from '../data/crops';
import { DEFAULT_FEATURES, type Features } from '../data/features';
import { isItemId, itemDef } from '../data/items';
import { BAG } from '../data/economy';
import { CLOCK, SEASONS, type SeasonId } from '../data/time';
import { TileFlag, tileIndex } from '../world/islandMap';
import type { RegionId } from '../world/regions';
import { stageFor } from '../systems/farming';
import { CROPS } from '../data/crops';
import { migrate } from './migrations';
import { CONTENT_REV, CURRENT_SCHEMA, SAVE_FORMAT, SaveError, type SaveFile, type SaveMeta, type SavedStack } from './schema';

/** Soil bits the player owns (Planted derives from the crop store, Blocked from collision). */
const SOIL_BITS = TileFlag.Tilled | TileFlag.Watered;
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// ── RLE + base64 for the per-tile soil bits ─────────────────────────────────────────────────────────────────
export function encodeRle(a: Uint8Array): string {
  const out: number[] = [];
  for (let i = 0; i < a.length;) {
    const v = a[i]!;
    let n = 1;
    while (i + n < a.length && a[i + n] === v) n++;
    out.push(v);
    let k = n;
    while (k >= 0x80) { out.push((k & 0x7f) | 0x80); k >>>= 7; }
    out.push(k);
    i += n;
  }
  let bin = '';
  for (let i = 0; i < out.length; i += 4096) bin += String.fromCharCode(...out.slice(i, i + 4096));
  return btoa(bin);
}

export function decodeRle(s: string, length: number): Uint8Array {
  let bin: string;
  try { bin = atob(s); } catch { throw new SaveError('badShape', 'Soil data is not base64.'); }
  const a = new Uint8Array(length);
  let i = 0, p = 0;
  while (p < bin.length) {
    const v = bin.charCodeAt(p++);
    let n = 0, shift = 0, b = 0;
    do {
      if (p >= bin.length || shift > 28) throw new SaveError('badShape', 'Soil data is truncated.');
      b = bin.charCodeAt(p++);
      n |= (b & 0x7f) << shift;
      shift += 7;
    } while (b & 0x80);
    if (n <= 0 || i + n > length) throw new SaveError('badShape', 'Soil data does not fit the island.');
    a.fill(v, i, i + n);
    i += n;
  }
  if (i !== length) throw new SaveError('badShape', 'Soil data does not cover the island.');
  return a;
}

// ── GameState → SaveFile ─────────────────────────────────────────────────────────────────────────────────────
const stacks = (slots: GameState['bag']['slots']): (SavedStack | null)[] => slots.map((s) => (s ? { id: s.id, qty: s.qty } : null));

export function toSave(st: GameState, meta: SaveMeta): SaveFile {
  const soil = new Uint8Array(st.map.flags.length);
  for (let i = 0; i < soil.length; i++) soil[i] = st.map.flags[i]! & SOIL_BITS;
  const crops: SaveFile['areas']['island']['crops'] = {};
  for (const i of [...st.crops.keys()].sort((a, b) => a - b)) {
    const c = st.crops.get(i)!;
    crops[String(i)] = { crop: c.crop, days: c.days, stage: c.stage, paused: c.paused };
  }
  const regions = {} as Record<RegionId, RegionState>;
  for (const id of Object.keys(st.regions).sort() as RegionId[]) regions[id] = { ...st.regions[id] };
  const p = st.player;
  return {
    format: SAVE_FORMAT, schema: CURRENT_SCHEMA,
    build: { ...meta.build }, createdAt: meta.createdAt, savedAt: meta.savedAt,
    playtimeSec: Math.floor(st.tick / 60),
    seed: st.seed, features: { ...st.features }, tick: st.tick,
    clock: { day: st.clock.day, minute: st.clock.minute, sub: st.clock.sub },
    calendar: { year: st.calendar.year, season: st.calendar.season, released: [...st.calendar.released] },
    coins: st.coins,
    players: { p1: { x: p.x, z: p.z, facing: p.facing, selected: p.selected } },
    inventories: { bag: stacks(st.bag.slots), sellBox: stacks(st.sellBox.slots) },
    areas: { island: { contentRev: CONTENT_REV, flags: encodeRle(soil), crops, effects: [], fillSpots: {} } },
    restorations: {},
    regions,
    flags: { ...st.flags },
    almanac: st.almanac.map((e) => ({ day: e.day, type: e.type, ref: e.ref })),
  };
}

export const saveToJson = (s: SaveFile): string => JSON.stringify(s);

// ── text → SaveFile (validated) ──────────────────────────────────────────────────────────────────────────────
type Raw = Record<string, unknown>;
const fail = (msg: string): never => { throw new SaveError('badShape', msg); };
const isObj = (v: unknown): v is Raw => v !== null && typeof v === 'object' && !Array.isArray(v);
function obj(v: unknown, what: string, keys: readonly string[], optional: readonly string[] = []): Raw {
  if (!isObj(v)) fail(`${what} is missing.`);
  const o = v as Raw;
  for (const k of Object.keys(o)) if (!keys.includes(k) && !optional.includes(k)) fail(`${what} has an unknown key "${k}".`);
  for (const k of keys) if (!(k in o)) fail(`${what} is missing "${k}".`);
  return o;
}
function int(v: unknown, what: string, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < lo || v > hi) fail(`${what} is out of range.`);
  return v as number;
}
function num(v: unknown, what: string, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) fail(`${what} is out of range.`);
  return v as number;
}
function str(v: unknown, what: string, max = 200): string {
  if (typeof v !== 'string' || v.length > max) fail(`${what} is not text.`);
  return v as string;
}
function bool(v: unknown, what: string): boolean {
  if (typeof v !== 'boolean') fail(`${what} is not true/false.`);
  return v as boolean;
}
const isSeason = (s: unknown): s is SeasonId => typeof s === 'string' && (SEASONS.order as readonly string[]).includes(s);

function stackList(v: unknown, what: string): (SavedStack | null)[] {
  if (!Array.isArray(v) || v.length > BAG.slots) fail(`${what} has the wrong size.`);
  return (v as unknown[]).map((s, k) => {
    if (s === null) return null;
    const o = obj(s, `${what}[${k}]`, ['id', 'qty']);
    if (!isItemId(o.id)) fail(`${what}[${k}] holds an unknown item.`);
    const id = o.id as SavedStack['id'];
    return { id, qty: int(o.qty, `${what}[${k}].qty`, 1, itemDef(id).stackMax) };
  });
}

const TOP_KEYS = ['format', 'schema', 'build', 'createdAt', 'savedAt', 'playtimeSec', 'seed', 'features', 'tick', 'clock', 'calendar',
  'coins', 'players', 'inventories', 'areas', 'restorations', 'regions', 'flags', 'almanac'] as const;

/** Check a migrated object against schema 1 and return it typed. `tiles` = the island's tile count. */
export function validateSave(raw: unknown, tiles: number): SaveFile {
  const s = obj(raw, 'The save', TOP_KEYS, ['npcs']);
  if (s.format !== SAVE_FORMAT || s.schema !== CURRENT_SCHEMA) fail('Not a schema-1 save.');
  const build = obj(s.build, 'build', ['version', 'sha']);
  str(build.version, 'build.version'); str(build.sha, 'build.sha');
  str(s.createdAt, 'createdAt'); str(s.savedAt, 'savedAt');
  int(s.playtimeSec, 'playtimeSec', 0, 1e9); int(s.seed, 'seed', -2147483648, 4294967295); int(s.tick, 'tick', 0, 2 ** 52);
  const feat = obj(s.features, 'features', Object.keys(DEFAULT_FEATURES));
  for (const k of Object.keys(DEFAULT_FEATURES) as (keyof Features)[]) bool(feat[k], `features.${k}`);
  const clock = obj(s.clock, 'clock', ['day', 'minute', 'sub']);
  int(clock.day, 'clock.day', 1, 1e6); int(clock.minute, 'clock.minute', 0, CLOCK.passOutMinute); int(clock.sub, 'clock.sub', 0, 1e9);
  const cal = obj(s.calendar, 'calendar', ['year', 'season', 'released']);
  int(cal.year, 'calendar.year', 1, 1e6);
  if (!isSeason(cal.season)) fail('calendar.season is unknown.');
  if (!Array.isArray(cal.released) || !cal.released.every(isSeason) || cal.released.length === 0) fail('calendar.released is not a season list.');
  int(s.coins, 'coins', 0, 1e12);
  const players = obj(s.players, 'players', ['p1']);
  const p1 = obj(players.p1, 'players.p1', ['x', 'z', 'facing', 'selected']);
  num(p1.x, 'players.p1.x', 0, 1e4); num(p1.z, 'players.p1.z', 0, 1e4); num(p1.facing, 'players.p1.facing', -10, 10);
  int(p1.selected, 'players.p1.selected', 0, BAG.hotbar - 1);
  const inv = obj(s.inventories, 'inventories', ['bag', 'sellBox']);
  inv.bag = stackList(inv.bag, 'inventories.bag'); inv.sellBox = stackList(inv.sellBox, 'inventories.sellBox');
  const areas = obj(s.areas, 'areas', ['island']);
  const isl = obj(areas.island, 'areas.island', ['contentRev', 'flags', 'crops', 'effects', 'fillSpots']);
  int(isl.contentRev, 'areas.island.contentRev', 0, 1e6);
  str(isl.flags, 'areas.island.flags', 1e6);
  decodeRle(isl.flags as string, tiles);
  if (!Array.isArray(isl.effects)) fail('areas.island.effects is not a list.');
  if (!isObj(isl.fillSpots)) fail('areas.island.fillSpots is missing.');
  const crops = obj(isl.crops, 'areas.island.crops', isObj(isl.crops) ? Object.keys(isl.crops) : []);
  for (const [k, v] of Object.entries(crops)) {
    if (!/^\d+$/.test(k)) fail(`crop tile "${k}" is not a tile index.`);
    int(Number(k), `crop tile ${k}`, 0, tiles - 1);
    const c = obj(v, `crop ${k}`, ['crop', 'days', 'stage', 'paused']);
    if (!isCropId(c.crop)) fail(`crop ${k} is an unknown crop.`);
    const def = CROPS[c.crop as keyof typeof CROPS];
    int(c.days, `crop ${k}.days`, 0, def.stages[ripeStage(def.id)]!.atDay);
    int(c.stage, `crop ${k}.stage`, 0, ripeStage(def.id));
    if (c.stage !== stageFor(def, c.days as number)) fail(`crop ${k} stage does not match its days.`);
    bool(c.paused, `crop ${k}.paused`);
  }
  if (!isObj(s.restorations)) fail('restorations is missing.');
  const regions = obj(s.regions, 'regions', isObj(s.regions) ? Object.keys(s.regions) : []);
  for (const [k, v] of Object.entries(regions)) {
    const r = obj(v, `regions.${k}`, ['bloom', 'heldSeason', 'released']);
    num(r.bloom, `regions.${k}.bloom`, 0, 1);
    if (r.heldSeason !== null && !isSeason(r.heldSeason)) fail(`regions.${k}.heldSeason is unknown.`);
    bool(r.released, `regions.${k}.released`);
  }
  if (!isObj(s.flags)) fail('flags is missing.');
  for (const [k, v] of Object.entries(s.flags as Raw)) if (typeof v !== 'boolean' && (typeof v !== 'number' || !Number.isFinite(v))) fail(`flag ${k} is not a value.`);
  if (!Array.isArray(s.almanac) || s.almanac.length > 1000) fail('almanac is not a list.');
  (s.almanac as unknown[]).forEach((e, k) => {
    const a = obj(e, `almanac[${k}]`, ['day', 'type', 'ref']);
    int(a.day, `almanac[${k}].day`, 1, 1e6); str(a.type, `almanac[${k}].type`, 64); str(a.ref, `almanac[${k}].ref`, 64);
  });
  return s as unknown as SaveFile;
}

/** Untrusted text → a checked, migrated SaveFile. Throws SaveError. */
export function parseSave(text: string, tiles: number): SaveFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text, (k, v) => {
      if (UNSAFE_KEYS.has(k)) throw new SaveError('unsafeKey', `The save contains a forbidden key "${k}".`);
      return v as unknown;
    });
  } catch (e) {
    if (e instanceof SaveError) throw e;
    throw new SaveError('notJson', 'The file is not a save (not JSON).');
  }
  return validateSave(migrate(raw).save, tiles);
}

// ── SaveFile → GameState (in place, onto a freshly built world) ─────────────────────────────────────────────
export function applySave(st: GameState, s: SaveFile): void {
  const m = st.map, n = m.width * m.depth;
  const soil = decodeRle(s.areas.island.flags, n);
  for (let i = 0; i < n; i++) m.flags[i] = (m.flags[i]! & ~(SOIL_BITS | TileFlag.Planted)) | (soil[i]! & SOIL_BITS);
  st.crops.clear();
  for (const [k, c] of Object.entries(s.areas.island.crops)) {
    const i = Number(k);
    st.crops.set(i, { crop: c.crop, days: c.days, stage: c.stage, paused: c.paused });
    m.flags[i] = m.flags[i]! | TileFlag.Planted | TileFlag.Tilled;
  }
  const p1 = s.players.p1, p = st.player;
  const ix = Math.floor(p1.x), iz = Math.floor(p1.z);
  const onMap = ix >= 0 && iz >= 0 && ix < m.width && iz < m.depth && st.walk[tileIndex(m, ix, iz)] === 1;
  const pos = onMap ? { x: p1.x, z: p1.z } : nearestWalkable(m, st.walk, Math.min(m.width - 0.5, p1.x), Math.min(m.depth - 0.5, p1.z));
  p.x = p.px = pos.x; p.z = p.pz = pos.z; p.facing = p1.facing; p.selected = p1.selected;
  p.dir = null; p.path = []; p.pathI = 0; p.jobs = []; p.jobTile = -1; p.action = null; p.stuck = 0;
  st.tick = s.tick;
  st.seed = s.seed;
  st.features = { ...DEFAULT_FEATURES, ...s.features };
  st.clock.day = s.clock.day; st.clock.minute = s.clock.minute; st.clock.sub = s.clock.sub;
  st.calendar = { year: s.calendar.year, season: s.calendar.season, released: [...s.calendar.released] };
  st.coins = s.coins;
  const fill = (slots: (SavedStack | null)[], size: number): GameState['bag'] => ({
    slots: Array.from({ length: size }, (_, k) => { const x = slots[k]; return x ? { id: x.id, qty: x.qty } : null; }),
  });
  st.bag = fill(s.inventories.bag, BAG.slots);
  st.sellBox = fill(s.inventories.sellBox, BAG.slots);
  // Regions: the authored set wins (a region added by content keeps its default); saved values fill known ids.
  for (const id of Object.keys(st.regions) as RegionId[]) {
    const r = s.regions[id];
    if (r) st.regions[id] = { bloom: r.bloom, heldSeason: r.heldSeason, released: r.released };
  }
  st.flags = { ...s.flags };
  st.almanac = s.almanac.map((e): AlmanacEntry => ({ day: e.day, type: e.type, ref: e.ref }));
}
