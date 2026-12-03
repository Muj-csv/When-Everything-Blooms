// Save v1 (ARCHITECTURE §14; TESTING §6): export → import → identical state (Almanac included), the schema-1
// fixture, version checks, untrusted-input rejection, the migration scaffold and resuming mid-run.
import { describe, expect, it } from 'vitest';
import { buildIslandMap } from '../../src/world/islandMap';
import { placeProps } from '../../src/world/props';
import { lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import manifestJson from '../../public/assets/manifest.json';
import { createGameState, Sim } from '../../src/core/sim';
import { PLAYER_SPAWN } from '../../src/data/movement';
import { applySave, decodeRle, encodeRle, parseSave, saveToJson, toSave, validateSave } from '../../src/save/serialize';
import { migrate } from '../../src/save/migrations';
import { CURRENT_SCHEMA, SaveError, type SaveMeta } from '../../src/save/schema';
import { scriptedRun } from './farmHarness';

const assets = lookupFromManifest(manifestJson as unknown as AssetManifest);
const META: SaveMeta = { createdAt: '2026-12-03T00:00:00.000Z', savedAt: '2026-12-03T01:00:00.000Z', build: { version: '0.3.0', sha: 'test' } };
// Frozen schema-1 fixture (ARCHITECTURE §14: one per schema version, never regenerated; a new schema adds a new file
// and a migration test). It is the scripted three-day run below, exported once.
import fixtureText from '../fixtures/saves/schema1-day3.islasave?raw';

function fresh(): Sim {
  const map = buildIslandMap();
  return new Sim(createGameState(map, placeProps(map, assets, 7), assets, PLAYER_SPAWN), { dev: true });
}
const TILES = 80 * 64;
const errCode = (f: () => unknown): string => { try { f(); return 'no error'; } catch (e) { return e instanceof SaveError ? e.code : `other: ${String(e)}`; } };

describe('save round-trip', () => {
  it('export → import → identical state, Almanac log included', () => {
    const { sim } = scriptedRun();
    const json = saveToJson(toSave(sim.state, META));
    const b = fresh();
    applySave(b.state, parseSave(json, TILES));
    expect(saveToJson(toSave(b.state, META))).toBe(json);
    expect(b.hash()).toBe(sim.hash());
    expect(b.state.almanac).toEqual(sim.state.almanac);
    expect(b.state.almanac.length).toBeGreaterThanOrEqual(4);
    expect([...b.state.crops.entries()]).toEqual([...sim.state.crops.entries()]);
  });
  it('a reload mid-run resumes exactly: save on day 2, load into a fresh world, the same Commands give the same hash', () => {
    const a = scriptedRun(true).sim;
    const b = fresh();
    applySave(b.state, parseSave(saveToJson(toSave(a.state, META)), TILES));
    b.resetTransient();
    for (const s of [a, b]) {
      s.dispatch({ t: 'moveTo', tile: { area: 'island', i: 40 * 80 + 33 } });
      for (let k = 0; k < 3000; k++) s.step();
    }
    expect(b.hash()).toBe(a.hash());
  });
  it('loads the committed schema-1 fixture (load → save gives the same bytes; the scripted run still produces it)', () => {
    const text = fixtureText;
    expect(JSON.parse(text)).toEqual(JSON.parse(saveToJson(toSave(scriptedRun().sim.state, META))));
    const s = parseSave(text, TILES);
    expect(s.schema).toBe(1);
    const b = fresh();
    applySave(b.state, s);
    expect(saveToJson(toSave(b.state, { createdAt: s.createdAt, savedAt: s.savedAt, build: s.build }))).toBe(JSON.stringify(JSON.parse(text)));
    expect(b.state.clock.day).toBe(3);
  });
  it('RLE soil encoding round-trips and rejects damaged data', () => {
    const a = new Uint8Array(TILES);
    for (let i = 0; i < a.length; i++) a[i] = (i * 7919) % 97 < 5 ? (i % 3) : 0;
    expect([...decodeRle(encodeRle(a), TILES)]).toEqual([...a]);
    expect(errCode(() => decodeRle(encodeRle(a), TILES + 1))).toBe('badShape');
    expect(errCode(() => decodeRle('!!!', TILES))).toBe('badShape');
  });
});

describe('save version and safety checks', () => {
  const good = () => JSON.parse(saveToJson(toSave(fresh().state, META))) as Record<string, unknown>;
  it('writes schema 1 with format "isla-save"', () => {
    expect(CURRENT_SCHEMA).toBe(1);
    expect(good()).toMatchObject({ format: 'isla-save', schema: 1 });
  });
  it('refuses a save from a newer build (opened read-only, never overwritten) and one with no schema', () => {
    expect(errCode(() => parseSave(JSON.stringify({ ...good(), schema: 2 }), TILES))).toBe('newerSchema');
    expect(errCode(() => parseSave(JSON.stringify({ ...good(), schema: 0 }), TILES))).toBe('olderSchema');
    expect(errCode(() => parseSave(JSON.stringify({ ...good(), format: 'other' }), TILES))).toBe('notASave');
    expect(errCode(() => parseSave('not json', TILES))).toBe('notJson');
  });
  it('rejects unknown keys, prototype keys, unknown items and impossible values', () => {
    expect(errCode(() => parseSave(JSON.stringify({ ...good(), extra: 1 }), TILES))).toBe('badShape');
    expect(errCode(() => parseSave(JSON.stringify(good()).replace('"coins":', '"__proto__":{"x":1},"coins":'), TILES))).toBe('unsafeKey');
    const g = good() as { inventories: { bag: unknown[] }; areas: { island: { crops: Record<string, unknown> } }; coins: number };
    g.inventories.bag[0] = { id: 'tool.hoe', qty: 1 };
    expect(errCode(() => validateSave(g, TILES))).toBe('badShape');
    const h = good() as { areas: { island: { crops: Record<string, unknown> } } };
    h.areas.island.crops['999999'] = { crop: 'turnip', days: 0, stage: 0, paused: false };
    expect(errCode(() => validateSave(h, TILES))).toBe('badShape');
    const k = good() as { areas: { island: { crops: Record<string, unknown> } } };
    k.areas.island.crops['100'] = { crop: 'turnip', days: 0, stage: 2, paused: false };
    expect(errCode(() => validateSave(k, TILES))).toBe('badShape');
    expect(errCode(() => validateSave({ ...good(), coins: -5 }, TILES))).toBe('badShape');
  });
  it('keeps Almanac types a later build may add (the log is never rewritten)', () => {
    const g = good() as { almanac: unknown[] };
    g.almanac.push({ day: 9, type: 'someFutureFirst', ref: 'x' });
    const b = fresh();
    applySave(b.state, validateSave(g, TILES));
    expect(b.state.almanac.at(-1)).toEqual({ day: 9, type: 'someFutureFirst', ref: 'x' });
  });
  it('the migration scaffold runs n → n+1 in order and checks each step', () => {
    const migs = { 1: (s: Record<string, unknown>) => ({ ...s, schema: 2, added: true }), 2: (s: Record<string, unknown>) => ({ ...s, schema: 3 }) };
    expect(migrate(good(), migs, 3)).toMatchObject({ from: 1, save: { schema: 3, added: true } });
    expect(errCode(() => migrate(good(), { 1: (s: Record<string, unknown>) => s }, 2))).toBe('badShape');
    expect(errCode(() => migrate(good(), {}, 2))).toBe('olderSchema');
    expect(migrate(good()).from).toBe(1);
  });
  it('a saved position off the walkable island is moved to the nearest walkable tile', () => {
    const g = good() as { players: { p1: { x: number; z: number } } };
    g.players.p1.x = 1.5; g.players.p1.z = 1.5; // open sea
    const b = fresh();
    applySave(b.state, validateSave(g, TILES));
    const i = Math.floor(b.state.player.z) * 80 + Math.floor(b.state.player.x);
    expect(b.state.walk[i]).toBe(1);
  });
});
