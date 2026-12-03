import { describe, expect, it } from 'vitest';
import { createTileMap, Terrain, TileFlag, type TileMap, tileIndex, buildIslandMap } from '../../src/world/islandMap';
import { buildWalkGrid, canDiagonal, stepOk } from '../../src/world/walk';
import { findPath, lineOfSight, stringPull } from '../../src/systems/pathfind';
import { moveBody } from '../../src/systems/movement';
import { autoTarget, inReach, resolveVerb } from '../../src/systems/interaction';
import { createGameState, Sim } from '../../src/core/sim';
import { FixedStep } from '../../src/core/loop';
import { ACTIONS } from '../../src/data/actions';
import { PLAYER_MOVE, PLAYER_SPAWN } from '../../src/data/movement';
import { placeProps } from '../../src/world/props';
import { lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import manifestJson from '../../public/assets/manifest.json';
import type { GameEvent } from '../../src/core/commands';

const assets = lookupFromManifest(manifestJson as unknown as AssetManifest);

/** A flat w×d grass map at level 1; '#' in `rows` = cliff wall, 'S' = soil, 'P' = path, '.' = sand at level 0. */
function grid(rows: string[]): { m: TileMap; walk: Uint8Array } {
  const m = createTileMap(rows[0]!.length, rows.length);
  rows.forEach((row, z) => [...row].forEach((ch, x) => {
    const i = tileIndex(m, x, z);
    m.height[i] = ch === '.' ? 0 : ch === '#' ? 2 : 1;
    m.terrain[i] = ch === '#' ? Terrain.Cliff : ch === 'S' ? Terrain.Soil : ch === 'P' ? Terrain.Path : ch === '.' ? Terrain.Sand : Terrain.Grass;
  }));
  return { m, walk: buildWalkGrid(m, [], assets) };
}
const xy = (m: TileMap, i: number): [number, number] => [i % m.width, Math.floor(i / m.width)];

describe('A* (8-dir, no corner cutting, deterministic)', () => {
  it('walks a straight line on open ground', () => {
    const { m, walk } = grid(['g'.repeat(10), 'g'.repeat(10), 'g'.repeat(10)]);
    const r = findPath(m, walk, tileIndex(m, 0, 1), tileIndex(m, 9, 1));
    expect(r.reached).toBe(true);
    expect(r.tiles.length).toBe(10);
    expect(stringPull(m, walk, r.tiles, 0.3).map((i) => xy(m, i))).toEqual([[0, 1], [9, 1]]);
  });
  it('goes around a wall and never cuts a blocked corner', () => {
    const { m, walk } = grid([
      'ggggg',
      'g###g',
      'ggggg',
    ]);
    const r = findPath(m, walk, tileIndex(m, 1, 0), tileIndex(m, 1, 2));
    expect(r.reached).toBe(true);
    for (let k = 1; k < r.tiles.length; k++) {
      const [ax, az] = xy(m, r.tiles[k - 1]!), [bx, bz] = xy(m, r.tiles[k]!);
      if (ax !== bx && az !== bz) expect(canDiagonal(m, walk, ax, az, bx - ax, bz - az)).toBe(true);
      expect(walk[r.tiles[k]!]).toBe(1);
    }
    // (0,0)->(0,1) is fine but (1,0)->(0,1) would cut the wall corner at (1,1).
    expect(canDiagonal(m, walk, 1, 0, -1, 1)).toBe(false);
  });
  it('an unreachable goal ends at the nearest reachable tile', () => {
    const { m, walk } = grid([
      'ggggggg',
      'ggg###g',
      'ggg#g#g',
      'ggg###g',
    ]);
    const goal = tileIndex(m, 4, 2); // walled in
    const r = findPath(m, walk, tileIndex(m, 0, 0), goal);
    expect(r.reached).toBe(false);
    const end = r.tiles[r.tiles.length - 1]!;
    const [ex, ez] = xy(m, end);
    expect(Math.max(Math.abs(ex - 4), Math.abs(ez - 2))).toBe(2); // the ring just outside the wall
    // A blocked goal tile does the same.
    const r2 = findPath(m, walk, tileIndex(m, 0, 0), tileIndex(m, 3, 1));
    expect(r2.reached).toBe(false);
    expect(walk[r2.tiles[r2.tiles.length - 1]!]).toBe(1);
  });
  it('is deterministic: same query, same path; symmetric ties always break the same way', () => {
    const { m, walk } = grid(Array.from({ length: 9 }, () => 'g'.repeat(9)));
    const a = findPath(m, walk, tileIndex(m, 0, 0), tileIndex(m, 8, 4));
    const b = findPath(m, walk, tileIndex(m, 0, 0), tileIndex(m, 8, 4));
    expect(b.tiles).toEqual(a.tiles);
    expect(b.expanded).toBe(a.expanded);
    // Island-scale: the same tap twice gives identical tiles.
    const island = buildIslandMap();
    const props = placeProps(island, assets, 7);
    const iw = buildWalkGrid(island, props, assets);
    const s = tileIndex(island, 33, 39), t = tileIndex(island, 47, 40);
    expect(findPath(island, iw, s, t).tiles).toEqual(findPath(island, iw, s, t).tiles);
  });
  it('respects the node cap and still returns a usable partial path', () => {
    const { m, walk } = grid(Array.from({ length: 40 }, () => 'g'.repeat(40)));
    const r = findPath(m, walk, tileIndex(m, 0, 0), tileIndex(m, 39, 39), { maxNodes: 20 });
    expect(r.expanded).toBeLessThanOrEqual(20);
    expect(r.reached).toBe(false);
    expect(r.tiles[0]).toBe(tileIndex(m, 0, 0));
  });
  it('adjacent goals stop next to the target', () => {
    const { m, walk } = grid(['gggggg', 'ggggSg', 'gggggg']);
    const r = findPath(m, walk, tileIndex(m, 0, 1), tileIndex(m, 4, 1), { adjacent: true });
    expect(r.reached).toBe(true);
    expect(inReach(m, r.tiles[r.tiles.length - 1]!, tileIndex(m, 4, 1))).toBe(true);
  });
  it('line of sight fails through a wall and across a level change', () => {
    const { m, walk } = grid(['ggggg', 'gg#gg', 'ggggg', 'PPPPP', '.....']);
    expect(lineOfSight(m, walk, tileIndex(m, 0, 1), tileIndex(m, 4, 1), 0.3)).toBe(false);
    expect(lineOfSight(m, walk, tileIndex(m, 0, 3), tileIndex(m, 0, 4), 0.3)).toBe(false);
    expect(lineOfSight(m, walk, tileIndex(m, 0, 0), tileIndex(m, 4, 0), 0.3)).toBe(true);
  });
});

describe('movement and collision', () => {
  it('stops at the radius from a wall and slides along it', () => {
    const { m, walk } = grid(['gggg', 'gggg', 'g##g']);
    const b = { x: 1.5, z: 0.5 };
    for (let k = 0; k < 60; k++) moveBody(m, walk, b, 0, 0.1, 0.3);
    expect(b.z).toBeCloseTo(2 - 0.3, 4);
    // Diagonal push into the wall: z is held, x keeps sliding.
    const x0 = b.x;
    for (let k = 0; k < 5; k++) moveBody(m, walk, b, 0.1, 0.1, 0.3);
    expect(b.z).toBeCloseTo(2 - 0.3, 4);
    expect(b.x).toBeCloseTo(x0 + 0.5, 6);
  });
  it('a 1 m level change is a wall except where a path or jetty makes it a stair', () => {
    const { m, walk } = grid(['ggPg', '....']);
    expect(stepOk(m, tileIndex(m, 0, 0), tileIndex(m, 0, 1))).toBe(false);
    expect(stepOk(m, tileIndex(m, 2, 0), tileIndex(m, 2, 1))).toBe(true);
    const b = { x: 0.5, z: 0.5 };
    for (let k = 0; k < 30; k++) moveBody(m, walk, b, 0, 0.1, 0.3);
    expect(b.z).toBeCloseTo(0.7, 4);
    const c = { x: 2.5, z: 0.5 };
    for (let k = 0; k < 10; k++) moveBody(m, walk, c, 0, 0.1, 0.3);
    expect(c.z).toBeCloseTo(1.5, 6);
  });
  it('curated collision: solid props block, `none` props do not', () => {
    const island = buildIslandMap();
    const props = placeProps(island, assets, 7);
    const w = buildWalkGrid(island, props, assets);
    const house = props.find((p) => p.asset === 'house-blue')!;
    expect(w[tileIndex(island, Math.floor(house.x), Math.floor(house.z))]).toBe(0);
    const arch = props.find((p) => p.asset === 'arch-flowery')!;
    expect(w[tileIndex(island, Math.floor(arch.x), Math.floor(arch.z))]).toBe(1);
    expect(w[tileIndex(island, 10, 63)]).toBe(0); // sea
  });
});

describe('act: reach, queueing and the impact tick', () => {
  function setup(rows: string[], x: number, z: number) {
    const { m } = grid(rows);
    // 0.2 behaviour: an empty bag, so a tap on soil only tills (no seed to chain a plant).
    const sim = new Sim(createGameState(m, [], assets, { x, z }, { start: { coins: 0, items: [] } }));
    const events: GameEvent[] = [];
    const run = (n: number) => { for (let k = 0; k < n; k++) { sim.step(); events.push(...sim.drainEvents()); } };
    return { m, sim, events, run };
  }
  it('reach is the 8 neighbours on the same level', () => {
    const { m } = grid(['SSSS', 'SSSS', 'SSSS']);
    const c = tileIndex(m, 1, 1);
    expect(inReach(m, c, tileIndex(m, 2, 2))).toBe(true);
    expect(inReach(m, c, tileIndex(m, 2, 1))).toBe(true);
    expect(inReach(m, c, c)).toBe(false);
    expect(inReach(m, c, tileIndex(m, 3, 1))).toBe(false);
  });
  it('an act in reach swings at once and changes the tile exactly at impactTick', () => {
    const { m, sim, events, run } = setup(['gSg', 'ggg', 'ggg'], 1.5, 1.5);
    const t = tileIndex(m, 1, 0);
    sim.dispatch({ t: 'act', tile: { area: 'island', i: t } });
    run(1);
    const started = events.find((e) => e.e === 'actionStarted');
    expect(started).toBeDefined();
    const impact = started!.e === 'actionStarted' ? started!.impactTick : -1;
    expect(impact).toBe(1 + ACTIONS.till.impactTick);
    run(impact - 1 - sim.state.tick);
    expect(m.flags[t]! & TileFlag.Tilled).toBe(0);
    run(1);
    expect(m.flags[t]! & TileFlag.Tilled).toBe(TileFlag.Tilled);
    expect(events.filter((e) => e.e === 'tileChanged')).toHaveLength(1);
    run(ACTIONS.till.durationTicks);
    expect(sim.idle).toBe(true);
  });
  it('an act out of reach walks next to the tile first, then acts', () => {
    const { m, sim, events, run } = setup(['gggggggg', 'gggggggS', 'gggggggg'], 0.5, 1.5);
    const t = tileIndex(m, 7, 1);
    sim.dispatch({ t: 'act', tile: { area: 'island', i: t } });
    run(5 * 60);
    expect(events[0]!.e).toBe('pathPlanned');
    expect(inReach(m, sim.playerTile(), t)).toBe(true);
    expect(m.flags[t]! & TileFlag.Tilled).toBe(TileFlag.Tilled);
  });
  it('rejects planted, tilled and non-soil tiles; never tills a planted tile', () => {
    const { m, sim, events, run } = setup(['SSg', 'ggg'], 0.5, 1.5);
    const planted = tileIndex(m, 0, 0), soil = tileIndex(m, 1, 0), grass = tileIndex(m, 2, 0);
    m.flags[planted] = m.flags[planted]! | TileFlag.Planted;
    expect(resolveVerb(sim.state, planted)).toBeNull();
    expect(resolveVerb(sim.state, grass)).toBeNull();
    sim.dispatch({ t: 'act', tile: { area: 'island', i: planted } });
    sim.dispatch({ t: 'act', tile: { area: 'island', i: grass } });
    run(1);
    expect(events.filter((e) => e.e === 'commandRejected').map((e) => e.e === 'commandRejected' && e.reason)).toEqual(['nothingToDo', 'nothingToDo']);
    sim.dispatch({ t: 'act', tile: { area: 'island', i: soil } });
    run(60);
    expect(m.flags[planted]! & TileFlag.Tilled).toBe(0);
    expect(resolveVerb(sim.state, soil)).toBe('water'); // already tilled: the auto-tool now offers water
  });
  it('hold-to-repeat queues a row and works through it in order', () => {
    const { m, sim, events, run } = setup(['SSSS', 'gggg'], 0.5, 1.5);
    for (let x = 0; x < 4; x++) sim.dispatch({ t: 'act', tile: { area: 'island', i: tileIndex(m, x, 0) }, hold: 'repeat' });
    run(8 * 60);
    const changed = events.filter((e) => e.e === 'tileChanged').map((e) => e.e === 'tileChanged' && e.tile.i);
    expect(changed).toEqual([0, 1, 2, 3].map((x) => tileIndex(m, x, 0)));
  });
  it('keyboard auto-target picks the tile ahead first', () => {
    const { m, sim } = setup(['SSS', 'ggg', 'ggg'], 1.5, 1.5);
    const here = tileIndex(m, 1, 1);
    expect(autoTarget(sim.state, here, Math.PI)).toBe(tileIndex(m, 1, 0)); // facing -z
    expect(autoTarget(sim.state, here, 0)).toBeNull();                     // facing +z: grass only
  });
});

describe('sim determinism and the fixed step', () => {
  it('the same commands on the same ticks give the same state hash', () => {
    const run = () => {
      const island = buildIslandMap();
      const props = placeProps(island, assets, 7);
      const sim = new Sim(createGameState(island, props, assets, PLAYER_SPAWN));
      sim.dispatch({ t: 'moveTo', tile: { area: 'island', i: tileIndex(island, 45, 40) } });
      for (let k = 0; k < 120; k++) sim.step();
      sim.dispatch({ t: 'moveDir', dx: -1, dz: 0.3 });
      for (let k = 0; k < 60; k++) sim.step();
      sim.dispatch({ t: 'moveDir', dx: 0, dz: 0 });
      sim.dispatch({ t: 'act', tile: { area: 'island', i: tileIndex(island, 31, 39) } });
      for (let k = 0; k < 600; k++) sim.step();
      return sim.hash();
    };
    expect(run()).toBe(run());
  });
  it('the island spawn is walkable and the farm is tillable and reachable from it', () => {
    const island = buildIslandMap();
    const props = placeProps(island, assets, 7);
    const sim = new Sim(createGameState(island, props, assets, PLAYER_SPAWN));
    expect(sim.state.walk[sim.playerTile()]).toBe(1);
    let farm = -1;
    for (let x = 26; x <= 37 && farm < 0; x++) for (let z = 34; z <= 41; z++) if (sim.verbAt(tileIndex(island, x, z)) === 'till') { farm = tileIndex(island, x, z); break; }
    expect(farm).toBeGreaterThan(0);
    sim.dispatch({ t: 'act', tile: { area: 'island', i: farm } });
    for (let k = 0; k < 600; k++) sim.step();
    expect(island.flags[farm]! & TileFlag.Tilled).toBe(TileFlag.Tilled);
  });
  it('moveTo reaches the hub green from the farm; walk speed comes from data', () => {
    const island = buildIslandMap();
    const props = placeProps(island, assets, 7);
    const sim = new Sim(createGameState(island, props, assets, PLAYER_SPAWN));
    const goal = tileIndex(island, 47, 41);
    sim.dispatch({ t: 'moveTo', tile: { area: 'island', i: goal } });
    sim.step();
    const ev = sim.drainEvents().find((e) => e.e === 'pathPlanned');
    expect(ev && ev.e === 'pathPlanned' && ev.partial).toBe(false);
    let maxStep = 0;
    for (let k = 0; k < 20 * 60 && !sim.idle; k++) {
      sim.step();
      const p = sim.state.player;
      maxStep = Math.max(maxStep, Math.hypot(p.x - p.px, p.z - p.pz));
    }
    expect(sim.playerTile()).toBe(goal);
    expect(maxStep).toBeLessThanOrEqual(PLAYER_MOVE.walkSpeed / 60 + 1e-9);
  });
  it('FixedStep spends whole steps, caps a long frame and reports alpha', () => {
    const f = new FixedStep(5);
    expect(f.advance(1000 / 60)).toBe(1);
    expect(f.advance(8)).toBe(0);
    expect(f.alpha).toBeCloseTo(8 / (1000 / 60), 6);
    expect(f.advance(1000)).toBe(5); // clamped to 100 ms → 6 steps owed, capped at 5, backlog dropped
    expect(f.alpha).toBeLessThan(1);
  });
});
