// 0.3 round A: day clock, growth, auto-tool verbs, economy, Almanac and determinism, on the real island
// (GAME_DESIGN §3, §6, §10, §14; ARCHITECTURE §9-§11, §14). Numbers come from data, never retyped here.
import { describe, expect, it } from 'vitest';
import { buildIslandMap, TileFlag } from '../../src/world/islandMap';
import { placeProps } from '../../src/world/props';
import { lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import manifestJson from '../../public/assets/manifest.json';
import { createGameState, Sim, SIM_HZ } from '../../src/core/sim';
import { island, scriptedRun, spot } from './farmHarness';
import { SoilBit } from '../../src/core/state';
import { CLOCK, DAY_SPAN_MIN } from '../../src/data/time';
import { CROPS } from '../../src/data/crops';
import { ITEMS } from '../../src/data/items';
import { START, STALL_STOCK } from '../../src/data/economy';
import { PLAYER_SPAWN } from '../../src/data/movement';
import { ACTIONS } from '../../src/data/actions';
import { count } from '../../src/systems/inventory';
import { clockLabel, stepsPerDaySpan } from '../../src/systems/clock';
import { spotDoorTile } from '../../src/systems/spots';

const assets = lookupFromManifest(manifestJson as unknown as AssetManifest);
const FIELD = { x: 30, z: 39 }; // open farm soil (F), reachable from the north

describe('day clock (GAME_DESIGN §3)', () => {
  it('Day 1 starts at 15:00; the rate comes from dayLengthRealMin (30 real s per game hour at 10 min)', () => {
    const { st, run } = island();
    expect(st.clock.day).toBe(1);
    expect(st.clock.minute).toBe(CLOCK.firstDayStartMinute);
    expect(stepsPerDaySpan(SIM_HZ)).toBe(CLOCK.dayLengthRealMin * 60 * SIM_HZ);
    const stepsPerHour = (stepsPerDaySpan(SIM_HZ) / DAY_SPAN_MIN) * 60;
    expect(stepsPerHour / SIM_HZ).toBe(30);
    run(stepsPerHour);
    expect(st.clock.minute).toBe(16 * 60);
    expect(clockLabel(st.clock, st.calendar)).toBe('The Lean Spring · Day 1 · 16:00');
  });
  it('pauses while any hold is set (sheet, hidden tab) and resumes when all are released', () => {
    const { sim, st, run } = island();
    sim.dispatch({ t: 'clockHold', on: true, reason: 'sheet' });
    sim.dispatch({ t: 'clockHold', on: true, reason: 'hidden' });
    run(5000);
    expect(st.clock.minute).toBe(CLOCK.firstDayStartMinute);
    sim.dispatch({ t: 'clockHold', on: false, reason: 'sheet' });
    run(3000);
    expect(st.clock.minute).toBe(CLOCK.firstDayStartMinute); // the hidden hold still applies
    sim.dispatch({ t: 'clockHold', on: false, reason: 'hidden' });
    run(300);
    expect(st.clock.minute).toBe(CLOCK.firstDayStartMinute + 10);
  });
  it('00:00 nudges (Almanac: stayed up past midnight); 02:00 dozes off: the same DailyTick, wake at the cottage at 06:00, no penalty', () => {
    const { sim, st, run, of } = island();
    sim.dispatch({ t: 'dbg', op: 'teleport', x: 40.5, z: 44.5 });
    sim.dispatch({ t: 'dbg', op: 'setMinute', minute: CLOCK.nudgeMinute - 1 });
    run(40);
    expect(of('clockNudge')).toHaveLength(1);
    expect(st.almanac.some((e) => e.type === 'stayedUpLate' && e.day === 1)).toBe(true);
    const coins = st.coins, seeds = count(st.bag, 'seed.turnip');
    sim.dispatch({ t: 'dbg', op: 'setMinute', minute: CLOCK.passOutMinute - 1 });
    run(40);
    expect(of('dayEnded')).toEqual([{ e: 'dayEnded', day: 1, reason: 'passOut' }]);
    const started = of('dayStarted')[0]!;
    expect(started.day).toBe(2);
    expect(started.report.passedOut).toBe(true);
    expect(st.clock.minute).toBe(CLOCK.dayStartMinute);
    expect([st.player.x, st.player.z]).toEqual([spot('bed').stand.x, spot('bed').stand.z]);
    expect(st.coins).toBe(coins);
    expect(count(st.bag, 'seed.turnip')).toBe(seeds);
  });
  it('the Lean Spring is a 7-day loop: day 8 says "again"; days never advance without sleep or the doze', () => {
    const { st, sleep, of, run } = island();
    run(60 * 60); // a real minute: still Day 1
    expect(st.clock.day).toBe(1);
    for (let d = 0; d < 7; d++) sleep();
    expect(st.clock.day).toBe(8);
    const last = of('dayStarted').at(-1)!;
    expect(last.report.seasonDay).toBe(1);
    expect(last.report.seasonLooped).toBe(true);
    expect(of('dayStarted')[0]!.report.seasonLooped).toBe(false);
  });
});

describe('auto-tool verbs (GAME_DESIGN §6, §11)', () => {
  it('bare soil + seeds selected: one tap tills and plants; the seed is used; first planting is logged', () => {
    const { st, actAt, ti, of } = island();
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    expect(st.map.flags[i]! & (TileFlag.Tilled | TileFlag.Planted)).toBe(TileFlag.Tilled | TileFlag.Planted);
    expect(st.crops.get(i)).toMatchObject({ crop: 'turnip', stage: 0 });
    expect(count(st.bag, 'seed.turnip')).toBe(START.items[0]![1] - 1);
    expect(of('verbImpact').map((e) => e.verb)).toEqual(['till', 'plant']);
    expect(st.almanac.map((e) => e.type)).toContain('firstPlanting');
  });
  it('with no seed selected a tap only tills; then water (dry tilled soil); a watered tile offers nothing', () => {
    const { sim, st, actAt, ti, run } = island();
    sim.dispatch({ t: 'selectSlot', slot: 1 }); // empty slot
    run(1);
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    expect(st.crops.has(i)).toBe(false);
    expect(sim.verbAt(i)).toBe('water');
    actAt(FIELD.x, FIELD.z);
    expect(st.map.flags[i]! & TileFlag.Watered).toBe(TileFlag.Watered);
    expect(sim.verbAt(i)).toBeNull();
    sim.dispatch({ t: 'selectSlot', slot: 0 });
    run(1);
    expect(sim.verbAt(i)).toBe('plant'); // tilled wet + seeds: plant
  });
  it('planted Turnip: dry → water; watered → nothing; till never touches a planted tile', () => {
    const { sim, st, actAt, ti } = island();
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    expect(sim.verbAt(i)).toBe('water');
    actAt(FIELD.x, FIELD.z);
    expect(sim.verbAt(i)).toBeNull();
    expect(st.crops.get(i)!.stage).toBe(0);
  });
  it('hold-to-repeat paints a row: each tile is tilled and planted in order', () => {
    const { sim, st, ti, run } = island();
    sim.dispatch({ t: 'dbg', op: 'teleport', x: 31.5, z: 38.5 });
    for (let x = 30; x <= 32; x++) sim.dispatch({ t: 'act', tile: { area: 'island', i: ti(x, 39) }, hold: 'repeat' });
    run(2);
    for (let k = 0; k < 900 && !sim.idle; k++) run(1);
    for (let x = 30; x <= 32; x++) expect(st.crops.get(ti(x, 39))?.crop).toBe('turnip');
    expect(count(st.bag, 'seed.turnip')).toBe(START.items[0]![1] - 3);
  });
  it('a tap on a farm spot walks there and visits it (the sheet opens on spotVisited)', () => {
    const { sim, map, run, of } = island();
    const door = spotDoorTile(map, spot('stall'));
    expect(sim.verbAt(door)).toBe('visit');
    sim.dispatch({ t: 'act', tile: { area: 'island', i: door } });
    for (let k = 0; k < 30 * 60 && of('spotVisited').length === 0; k++) run(1);
    expect(of('spotVisited')).toEqual([{ e: 'spotVisited', spot: 'stall' }]);
  });
  it('verb timings come from data (impact tick)', () => {
    const { sim, ti, run, of } = island();
    sim.dispatch({ t: 'dbg', op: 'teleport', x: FIELD.x + 0.5, z: FIELD.z - 0.5 });
    run(1);
    sim.dispatch({ t: 'act', tile: { area: 'island', i: ti(FIELD.x, FIELD.z) } });
    run(1);
    const started = of('actionStarted')[0]!;
    expect(started.impactTick - sim.state.tick).toBe(ACTIONS.till.impactTick);
  });
});

describe('growth: watered vs not, pause never die (GAME_DESIGN §6; TESTING CR-1..CR-9)', () => {
  it('CR-1: Turnip watered D1 and D2 is ripe at D3 wake, and the harvest gives a Turnip and clears to tilled dry', () => {
    const { st, actAt, sleep, ti, of } = island();
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z); actAt(FIELD.x, FIELD.z); // till+plant, water
    sleep();
    expect(st.crops.get(i)).toMatchObject({ stage: 1, paused: false });
    expect(st.map.flags[i]! & TileFlag.Watered).toBe(0); // the soil dried overnight
    actAt(FIELD.x, FIELD.z); // water
    sleep();
    expect(st.crops.get(i)!.stage).toBe(CROPS.turnip.stages.length - 1);
    expect(of('dayStarted').at(-1)!.report.ripened).toBe(1);
    actAt(FIELD.x, FIELD.z); // harvest
    expect(st.crops.has(i)).toBe(false);
    expect(st.map.flags[i]! & (TileFlag.Tilled | TileFlag.Watered | TileFlag.Planted)).toBe(TileFlag.Tilled);
    expect(count(st.bag, 'crop.turnip')).toBe(CROPS.turnip.yield);
    expect(st.almanac.find((e) => e.type === 'firstHarvest')).toEqual({ day: 3, type: 'firstHarvest', ref: 'turnip' });
  });
  it('CR-2: an unwatered Turnip pauses (never dies), even after 30 dry nights, and resumes when watered', () => {
    const { st, actAt, sleep, ti } = island();
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    for (let d = 0; d < 30; d++) sleep();
    expect(st.crops.get(i)).toMatchObject({ crop: 'turnip', stage: 0, paused: true });
    actAt(FIELD.x, FIELD.z);
    sleep();
    expect(st.crops.get(i)).toMatchObject({ stage: 1, paused: false });
  });
  it('CR-3: frost does nothing to a Turnip', () => {
    const { st, actAt, sleep, ti } = island();
    const i = ti(FIELD.x, FIELD.z);
    st.staticTags[i] = SoilBit.Frost;
    actAt(FIELD.x, FIELD.z); actAt(FIELD.x, FIELD.z);
    sleep();
    expect(st.crops.get(i)!.stage).toBe(1);
  });
  it('CR-4: Moonbean on open sky needs no water, offers no water verb, ripe after 3 nights', () => {
    const { sim, st, actAt, sleep, ti, run } = island({ features: { moonbean: true } });
    sim.dispatch({ t: 'selectSlot', slot: 1 }); run(1); // the 4 Moonbean seeds (feature flag)
    expect(st.bag.slots[1]).toEqual({ id: 'seed.moonbean', qty: START.moonbeanSeeds });
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    expect(st.crops.get(i)!.crop).toBe('moonbean');
    expect(sim.verbAt(i)).toBeNull();
    const stages: number[] = [];
    for (let d = 0; d < 3; d++) { sleep(); stages.push(st.crops.get(i)!.stage); }
    expect(stages).toEqual([1, 2, 3]);
    expect(sim.verbAt(i)).toBe('harvest');
    actAt(FIELD.x, FIELD.z);
    expect(count(st.bag, 'crop.moonbean')).toBe(1);
    expect(st.almanac.map((e) => e.type)).toEqual(expect.arrayContaining(['firstHarvest', 'firstMagicalCrop']));
  });
  it('CR-5: Moonbean on a covered tile pauses ("Can\'t see the sky")', () => {
    const { sim, st, actAt, sleep, ti, run } = island({ features: { moonbean: true } });
    sim.dispatch({ t: 'selectSlot', slot: 1 }); run(1);
    const i = ti(FIELD.x, FIELD.z);
    st.staticTags[i] = SoilBit.Covered;
    actAt(FIELD.x, FIELD.z);
    sleep(); sleep();
    expect(st.crops.get(i)).toMatchObject({ stage: 0, paused: true });
  });
  it('CR-6 / CR-7: frost on night 1 gives +2 (0 → 2 → 3); the natural frost bed ripens it in 2 nights with no overflow', () => {
    const { sim, st, actAt, sleep, ti, run, map } = island({ features: { moonbean: true } });
    sim.dispatch({ t: 'selectSlot', slot: 1 }); run(1);
    // The authored frost bed: 2 tiles by the rime-line (D7), soil, tillable.
    const bed: number[] = [];
    for (let i = 0; i < st.staticTags.length; i++) if (st.staticTags[i]! & SoilBit.Frost) bed.push(i);
    expect(bed).toHaveLength(2);
    for (const i of bed) expect(sim.verbAt(i)).toBe('till');
    const [bx, bz] = [bed[0]! % map.width, Math.floor(bed[0]! / map.width)];
    actAt(bx, bz);
    const open = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z);
    st.staticTags[open] = SoilBit.Frost; // a frost-touched first night (stand-in for a Jar of Rime)
    sleep();
    st.staticTags[open] = 0;
    expect([st.crops.get(bed[0]!)!.stage, st.crops.get(open)!.stage]).toEqual([2, 2]);
    sleep();
    expect([st.crops.get(bed[0]!)!.stage, st.crops.get(open)!.stage]).toEqual([3, 3]);
    sleep();
    expect(st.crops.get(bed[0]!)!.stage).toBe(3);
    expect(st.crops.get(bed[0]!)!.days).toBe(CROPS.moonbean.stages[3]!.atDay);
  });
  it('CR-9: harvesting before ripe is not offered', () => {
    const { sim, actAt, ti } = island();
    actAt(FIELD.x, FIELD.z);
    expect(sim.verbAt(ti(FIELD.x, FIELD.z))).not.toBe('harvest');
  });
});

describe('economy (GAME_DESIGN §6, §10, §14)', () => {
  it('a new game has 50 coins and 9 Turnip seeds on the hotbar; Moonbean seeds only with the flag', () => {
    const { st } = island();
    expect(st.coins).toBe(START.coins);
    expect(st.bag.slots[0]).toEqual({ id: 'seed.turnip', qty: 9 });
    expect(count(st.bag, 'seed.moonbean')).toBe(0);
    expect(st.almanac).toEqual([{ day: 1, type: 'arrived', ref: '' }]);
  });
  it('the stall sells Turnip seeds at the data price, only at the stall, all or nothing', () => {
    const { sim, st, run, goTo, of } = island();
    const price = STALL_STOCK.find((s) => s.item === 'seed.turnip')!.price;
    sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 1 });
    run(1);
    expect(of('commandRejected').at(-1)!.reason).toBe('notHere');
    goTo('stall');
    sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 2 });
    sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 99 });
    sim.dispatch({ t: 'buy', item: 'crop.turnip', qty: 1 });
    sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 0 });
    run(1);
    expect(st.coins).toBe(START.coins - 2 * price);
    expect(count(st.bag, 'seed.turnip')).toBe(11);
    expect(of('commandRejected').slice(-3).map((e) => e.reason)).toEqual(['cantAfford', 'badItem', 'badQty']);
  });
  it('the stall counter pays on the spot; seeds cannot be sold; the sell box pays at dawn', () => {
    const { sim, st, run, goTo, sleep, of } = island();
    sim.dispatch({ t: 'dbg', op: 'give', item: 'crop.turnip', qty: 5 });
    run(1);
    const slot = st.bag.slots.findIndex((s) => s?.id === 'crop.turnip');
    goTo('stall');
    sim.dispatch({ t: 'sell', slot, qty: 2, to: 'stall' });
    sim.dispatch({ t: 'sell', slot: 0, qty: 1, to: 'stall' }); // seeds
    run(1);
    expect(st.coins).toBe(START.coins + 2 * ITEMS['crop.turnip'].sellPrice);
    expect(of('commandRejected').at(-1)!.reason).toBe('cantSell');
    expect(st.almanac.find((e) => e.type === 'firstSale')?.day).toBe(1);
    sim.dispatch({ t: 'sell', slot, qty: 3, to: 'sellBox' });
    run(1);
    expect(of('commandRejected').at(-1)!.reason).toBe('notHere'); // the sell box is on the beach
    goTo('sellBox');
    const before = st.coins;
    sim.dispatch({ t: 'sell', slot, qty: 3, to: 'sellBox' });
    run(1);
    expect(st.coins).toBe(before);
    expect(count(st.sellBox, 'crop.turnip')).toBe(3);
    sleep();
    expect(st.coins).toBe(before + 3 * ITEMS['crop.turnip'].sellPrice);
    expect(count(st.sellBox, 'crop.turnip')).toBe(0);
    expect(of('dayStarted').at(-1)!.report.paid).toBe(3 * ITEMS['crop.turnip'].sellPrice);
  });
  it('the §14 Day-3 script: sell 6 Turnips (150), buy 9 seeds (90)', () => {
    const { sim, st, run, goTo } = island({ start: { coins: 0, items: [['crop.turnip', 9]] } });
    goTo('stall');
    sim.dispatch({ t: 'sell', slot: 0, qty: 6, to: 'stall' });
    run(1);
    expect(st.coins).toBe(150);
    sim.dispatch({ t: 'buy', item: 'seed.turnip', qty: 9 });
    run(1);
    expect(st.coins).toBe(60);
    expect(count(st.bag, 'seed.turnip')).toBe(9);
    expect(count(st.bag, 'crop.turnip')).toBe(3);
  });
  it('a full bag refuses the harvest and the crop stays (nothing is lost)', () => {
    const { sim, st, actAt, sleep, ti, run, of } = island();
    const i = ti(FIELD.x, FIELD.z);
    actAt(FIELD.x, FIELD.z); actAt(FIELD.x, FIELD.z); sleep(); actAt(FIELD.x, FIELD.z); sleep();
    for (let k = 0; k < st.bag.slots.length; k++) if (!st.bag.slots[k]) st.bag.slots[k] = { id: 'seed.moonbean', qty: 99 };
    st.bag.slots[0] = { id: 'seed.turnip', qty: 99 };
    run(1);
    actAt(FIELD.x, FIELD.z);
    expect(of('commandRejected').at(-1)!.reason).toBe('bagFull');
    expect(st.crops.get(i)!.stage).toBe(2);
    expect(sim.verbAt(i)).toBe('harvest');
  });
  it('sleep is only offered at the bed; dbg Commands are refused outside dev/test builds', () => {
    const map = buildIslandMap();
    const sim = new Sim(createGameState(map, placeProps(map, assets, 7), assets, PLAYER_SPAWN));
    sim.dispatch({ t: 'sleep' });
    sim.dispatch({ t: 'dbg', op: 'coins', coins: 9999 });
    sim.step();
    expect(sim.drainEvents().filter((e) => e.e === 'commandRejected').map((e) => e.e === 'commandRejected' && e.reason)).toEqual(['notHere', 'devOnly']);
    expect(sim.state.coins).toBe(START.coins);
  });
});

describe('determinism (ADR-002)', () => {
  it('the same Commands on the same ticks give the same state hash over three days', () => {
    const a = scriptedRun(), b = scriptedRun();
    expect(a.st.clock.day).toBe(3);
    expect(count(a.st.bag, 'crop.turnip')).toBe(2);
    expect(a.st.coins).toBe(START.coins + 50 - 30);
    expect(a.sim.hash()).toBe(b.sim.hash());
    expect(a.st.almanac).toEqual(b.st.almanac);
    expect(a.st.almanac.map((e) => `${e.day}:${e.type}`)).toEqual(['1:arrived', '1:firstPlanting', '3:firstHarvest', '3:firstSale']);
  });
});
