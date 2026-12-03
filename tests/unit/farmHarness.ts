// Test harness for the farm loop on the real island (shared by farm.test.ts and save.test.ts; not a test file).
import { buildIslandMap, tileIndex } from '../../src/world/islandMap';
import { placeProps } from '../../src/world/props';
import { lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import manifestJson from '../../public/assets/manifest.json';
import { createGameState, Sim } from '../../src/core/sim';
import type { GameEvent } from '../../src/core/commands';
import { PLAYER_SPAWN } from '../../src/data/movement';
import { FARM_SPOTS } from '../../content/maps/island-s1';

const assets = lookupFromManifest(manifestJson as unknown as AssetManifest);
export const spot = (id: string) => FARM_SPOTS.find((s) => s.id === id)!;

export function island(opts: Parameters<typeof createGameState>[4] = {}) {
  const map = buildIslandMap();
  const props = placeProps(map, assets, 7);
  const sim = new Sim(createGameState(map, props, assets, PLAYER_SPAWN, opts), { dev: true });
  const events: GameEvent[] = [];
  const run = (n: number) => { for (let k = 0; k < n; k++) { sim.step(); events.push(...sim.drainEvents()); } };
  const ti = (x: number, z: number) => tileIndex(map, x, z);
  /** Stand on the tile north of (x, z) and act on (x, z); run until the player is idle. */
  const actAt = (x: number, z: number, hold?: 'repeat') => {
    sim.dispatch({ t: 'dbg', op: 'teleport', x: x + 0.5, z: z - 0.5 });
    sim.dispatch({ t: 'act', tile: { area: 'island', i: ti(x, z) }, hold });
    run(2);
    for (let k = 0; k < 600 && !sim.idle; k++) run(1);
  };
  const goTo = (id: string) => { const s = spot(id); sim.dispatch({ t: 'dbg', op: 'teleport', x: s.stand.x, z: s.stand.z }); run(1); };
  /** Sleep at the bed: the DailyTick, then dawn. */
  const sleep = () => { goTo('bed'); sim.dispatch({ t: 'sleep' }); run(1); };
  const of = <K extends GameEvent['e']>(e: K) => events.filter((x): x is Extract<GameEvent, { e: K }> => x.e === e);
  return { map, sim, st: sim.state, events, run, ti, actAt, goTo, sleep, of };
}


/** A scripted three-day run through real Commands (taps, sleeps, the stall); returns the sim. */
export function scriptedRun(stopAfterDay2 = false) {
  const h = island({ seed: 42 });
  const { sim, run, ti } = h;
  const tap = (x: number, z: number, hold?: 'repeat') => sim.dispatch({ t: 'act', tile: { area: 'island', i: ti(x, z) }, hold });
  const idle = () => { run(2); for (let k = 0; k < 40 * 60 && !sim.idle; k++) run(1); };
  // Start from a fixed point (not PLAYER_SPAWN), so the frozen schema-1 fixture never depends on the spawn data.
  sim.dispatch({ t: 'dbg', op: 'teleport', x: 33.5, z: 39.5 });
  for (let x = 28; x <= 31; x++) tap(x, 35, 'repeat');
  idle();
  for (let x = 28; x <= 31; x++) tap(x, 35, 'repeat');
  idle();
  tap(29, 28); idle(); // the cottage (any tile of it): walk to the door and visit
  sim.dispatch({ t: 'sleep' }); run(1);
  for (let x = 28; x <= 31; x++) tap(x, 35, 'repeat');
  idle();
  if (stopAfterDay2) return h;
  tap(28, 27); idle();
  sim.dispatch({ t: 'sleep' }); run(1);
  for (let x = 28; x <= 31; x++) tap(x, 35, 'repeat');
  idle();
  tap(45, 35); idle(); // the stall
  const slot = sim.state.bag.slots.findIndex((s) => s?.id === 'crop.turnip');
  sim.dispatch({ t: 'sell', slot, qty: 2, to: 'stall' });
  sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 3 });
  run(600);
  return h;
}

