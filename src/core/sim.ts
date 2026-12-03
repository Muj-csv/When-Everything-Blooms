// The sim core (ARCHITECTURE §3, §5, ADR-002): a fixed 60 Hz step, Commands in, Events out. It owns all mutable
// game state (core/state.ts); render, input and ui only read it through the selectors at the bottom. No three.js,
// no DOM, no wall clock, no Math.random: the same Commands on the same ticks always give the same state.
//
// 0.3 round A: the farming loop. The day clock runs inside the step (held by sheets / a hidden tab), the auto-tool
// resolves till / plant / water / harvest / visit from the tile and the selected seed, the stall and the sell box
// trade, and sleep (or the 02:00 doze) runs the DailyTick: growth, dry soil, sell-box payout, dawn.
import { ACTIONS } from '../data/actions';
import type { AlmanacType } from '../data/almanac';
import { CROPS } from '../data/crops';
import { isItemId } from '../data/items';
import { BAG } from '../data/economy';
import { CLOCK, SEASONS } from '../data/time';
import { PLAYER_MOVE } from '../data/movement';
import { TileFlag, tileIndex } from '../world/islandMap';
import { logFirst } from '../systems/almanac';
import { clockLabel, setHold, seasonDay, startNextDay, stepClock } from '../systems/clock';
import { buy, sell, sellBoxValue } from '../systems/economy';
import { dryAll, growNight, harvestAt, isRipe, plantAt, seedCrop, waterAt } from '../systems/farming';
import { add, canAdd, removeAt, totalItems } from '../systems/inventory';
import { autoTarget, inReach, resolveVerb, selectedItem } from '../systems/interaction';
import { moveBody } from '../systems/movement';
import { findPath, stringPull } from '../systems/pathfind';
import { nearSpot, spotAt, spotById, spotDoorTile } from '../systems/spots';
import type { Command, Envelope, GameEvent, RejectReason, TileRef, Verb, WakeReport } from './commands';
import type { CropState, GameState } from './state';

export { createGameState } from './state';
export type { ActionState, ActJob, GameState, PlayerState } from './state';

export const SIM_HZ = 60;
export const STEP_MS = 1000 / SIM_HZ;
const ENVELOPE_LOG = 200;

export interface SimOptions {
  /** Accept `dbg` Commands (dev/test builds only; ARCHITECTURE §5). */
  dev?: boolean;
}

export class Sim {
  readonly state: GameState;
  /** The last 200 Command envelopes (bug-report replay, ARCHITECTURE §5). */
  readonly log: Envelope[] = [];
  private pending: Envelope[] = [];
  private events: GameEvent[] = [];
  private seq = 0;
  private readonly dev: boolean;

  constructor(state: GameState, opts: SimOptions = {}) {
    this.state = state;
    this.dev = opts.dev ?? false;
  }

  /** Queue a Command for the next step; returns its sequence number. */
  dispatch(cmd: Command): number {
    const env: Envelope = { seq: ++this.seq, tick: this.state.tick + 1, actor: 'p1', cmd };
    this.pending.push(env);
    this.log.push(env);
    if (this.log.length > ENVELOPE_LOG) this.log.shift();
    return env.seq;
  }

  /** Events since the last drain (render/ui flush them once per frame). */
  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  /** After a save load: forget queued Commands, Events and anything the player was doing (none of it is saved). */
  resetTransient(): void {
    this.pending = [];
    this.events = [];
    const p = this.state.player;
    p.px = p.x; p.pz = p.z; p.dir = null; p.action = null;
    this.clearPath(); this.dropJobs();
  }

  /** One fixed 1/60 s step. */
  step(): void {
    const st = this.state, p = st.player;
    st.tick++;
    p.px = p.x; p.pz = p.z;
    const cmds = this.pending;
    this.pending = [];
    for (const env of cmds) this.apply(env);

    // The day clock (held while a sheet/card/menu is open or the tab is hidden).
    let passOut = false;
    stepClock(st.clock, SIM_HZ, (mark) => {
      if (mark === 'minute') this.emit({ e: 'timeTick', day: st.clock.day, minute: st.clock.minute });
      else if (mark === 'nudge') this.emit({ e: 'clockNudge', day: st.clock.day, minute: st.clock.minute });
      else passOut = true;
    });
    if (passOut) { this.endDay('passOut'); return; }

    if (p.action) {
      const a = p.action;
      if (st.tick === a.impactTick) this.impact(a.verb, a.tile, a.seq);
      if (st.tick >= a.endTick) {
        p.action = null;
        // "Tap = till + plant": the same tap plants the selected seed on the fresh soil.
        if (a.chain && resolveVerb(st, a.tile) === 'plant') p.jobs.unshift({ tile: a.tile, verb: 'plant', seq: a.seq, chain: false });
      }
      return; // no movement while acting
    }
    if (p.jobs.length > 0 && this.workJob()) return;
    if (p.dir) {
      const sp = PLAYER_MOVE.walkSpeed / SIM_HZ;
      moveBody(st.map, st.walk, p, p.dir.dx * sp, p.dir.dz * sp, PLAYER_MOVE.radius);
      p.facing = Math.atan2(p.dir.dx, p.dir.dz);
      return;
    }
    if (p.pathI < p.path.length) this.followPath();
  }

  // ── Commands ──────────────────────────────────────────────────────────────────────────────────────────────
  private apply(env: Envelope): void {
    const st = this.state, p = st.player, c = env.cmd, n = st.map.width * st.map.depth;
    switch (c.t) {
      case 'moveDir': {
        const l = Math.hypot(c.dx, c.dz);
        if (!Number.isFinite(l)) return this.reject(env.seq, 'badTile');
        if (l < 1e-6) { p.dir = null; return; }
        p.dir = { dx: c.dx / l, dz: c.dz / l };
        this.clearPath(); this.dropJobs();
        return;
      }
      case 'moveTo': {
        if (!this.validTile(c.tile, n)) return this.reject(env.seq, 'badTile');
        p.dir = null;
        this.dropJobs();
        const r = findPath(st.map, st.walk, this.playerTile(), c.tile.i, { maxNodes: PLAYER_MOVE.maxNodes });
        this.setPath(r.tiles);
        this.emit({ e: 'pathPlanned', actor: 'p1', goal: c.tile, end: this.ref(r.tiles[r.tiles.length - 1]!), partial: !r.reached });
        return;
      }
      case 'act': {
        if (!this.validTile(c.tile, n)) return this.reject(env.seq, 'badTile');
        // Hold-to-let-go targets (jars, keeps) arrive in a later round: nothing resolves a release yet.
        if (c.hold === 'release') return this.reject(env.seq, 'nothingToDo');
        const verb = resolveVerb(st, c.tile.i);
        if (!verb) return this.reject(env.seq, 'nothingToDo');
        // A tap anywhere on a building visits it: the job targets the tile at its door, which is always reachable.
        const target = verb === 'visit' ? spotDoorTile(st.map, spotAt(st.map, c.tile.i)!) : c.tile.i;
        if (c.hold !== 'repeat') this.dropJobs(); // a fresh tap replaces what was queued; repeat appends
        if (p.jobs.some((j) => j.tile === target) || p.action?.tile === target) return;
        if (p.jobs.length >= PLAYER_MOVE.maxQueuedActs) return this.reject(env.seq, 'busy');
        const chain = verb === 'till' && seedCrop(selectedItem(st)?.id ?? null) !== null;
        p.jobs.push({ tile: target, verb, seq: env.seq, chain });
        return;
      }
      case 'selectSlot': {
        if (!Number.isInteger(c.slot) || c.slot < 0 || c.slot >= BAG.hotbar) return this.reject(env.seq, 'badSlot');
        p.selected = c.slot;
        this.emit({ e: 'slotSelected', slot: c.slot });
        return;
      }
      case 'buy': {
        if (!this.near('stall')) return this.reject(env.seq, 'notHere');
        const r = buy(st, c.item, c.qty);
        if (!r.ok) return this.reject(env.seq, r.reason);
        this.emit({ e: 'bought', item: r.item, qty: r.qty, coins: -r.coins });
        this.emit({ e: 'coinsChanged', delta: r.coins, coins: st.coins });
        this.emit({ e: 'itemsChanged', inv: 'bag' });
        return;
      }
      case 'sell': {
        if (c.to !== 'stall' && c.to !== 'sellBox') return this.reject(env.seq, 'notHere');
        if (!this.near(c.to)) return this.reject(env.seq, 'notHere');
        const r = sell(st, c.slot, c.qty, c.to);
        if (!r.ok) return this.reject(env.seq, r.reason);
        this.emit({ e: 'sold', item: r.item, qty: r.qty, to: c.to, coins: r.coins });
        if (r.coins !== 0) this.emit({ e: 'coinsChanged', delta: r.coins, coins: st.coins });
        this.emit({ e: 'itemsChanged', inv: 'bag' });
        if (c.to === 'sellBox') this.emit({ e: 'itemsChanged', inv: 'sellBox' });
        else this.log1('firstSale', '');
        return;
      }
      case 'sleep': {
        if (!this.near('bed')) return this.reject(env.seq, 'notHere');
        this.endDay('sleep');
        return;
      }
      case 'clockHold': {
        if (c.reason !== 'sheet' && c.reason !== 'card' && c.reason !== 'menu' && c.reason !== 'hidden') return this.reject(env.seq, 'badItem');
        setHold(st.clock, c.reason, c.on);
        return;
      }
      case 'dbg': {
        if (!this.dev) return this.reject(env.seq, 'devOnly');
        if (c.op === 'give') {
          if (!isItemId(c.item) || !add(st.bag, c.item, c.qty)) return this.reject(env.seq, 'badQty');
          this.emit({ e: 'itemsChanged', inv: 'bag' });
        } else if (c.op === 'setMinute') {
          if (!Number.isInteger(c.minute)) return this.reject(env.seq, 'badQty');
          st.clock.minute = Math.min(CLOCK.passOutMinute - 1, Math.max(CLOCK.dayStartMinute, c.minute));
          st.clock.sub = 0;
        } else if (c.op === 'coins') {
          if (!Number.isInteger(c.coins) || c.coins < 0) return this.reject(env.seq, 'badQty');
          st.coins = c.coins;
          this.emit({ e: 'coinsChanged', delta: 0, coins: st.coins });
        } else if (c.op === 'teleport') {
          if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return this.reject(env.seq, 'badTile');
          this.teleport(c.x, c.z);
        }
        return;
      }
    }
  }

  /** Advance the oldest job: start it if in reach, else walk next to it. Returns true if the step is used. */
  private workJob(): boolean {
    const st = this.state, p = st.player;
    const job = p.jobs[0]!;
    if (resolveVerb(st, job.tile) !== job.verb) { p.jobs.shift(); p.jobTile = -1; this.reject(job.seq, 'nothingToDo'); return false; }
    const here = this.playerTile();
    if (inReach(st.map, here, job.tile)) {
      p.jobs.shift(); p.jobTile = -1;
      if (job.verb === 'harvest') {
        const c = st.crops.get(job.tile)!;
        const def = CROPS[c.crop];
        if (!canAdd(st.bag, def.produce, def.yield)) { this.reject(job.seq, 'bagFull'); return false; }
      }
      const t = ACTIONS[job.verb];
      this.clearPath();
      const tx = (job.tile % st.map.width) + 0.5, tz = Math.floor(job.tile / st.map.width) + 0.5;
      p.facing = Math.atan2(tx - p.x, tz - p.z);
      p.action = { verb: job.verb, tile: job.tile, startTick: st.tick, impactTick: st.tick + t.impactTick, endTick: st.tick + t.durationTicks, seq: job.seq, chain: job.chain };
      this.emit({ e: 'actionStarted', actor: 'p1', verb: job.verb, tile: this.ref(job.tile), impactTick: p.action.impactTick });
      return true;
    }
    if (p.dir) { p.jobs.shift(); p.jobTile = -1; this.reject(job.seq, 'outOfReach'); return false; }
    if (p.jobTile !== job.tile) {
      const r = findPath(st.map, st.walk, here, job.tile, { adjacent: true, maxNodes: PLAYER_MOVE.maxNodes });
      if (!r.reached) { p.jobs.shift(); p.jobTile = -1; this.reject(job.seq, 'unreachable'); return false; }
      p.jobTile = job.tile;
      this.setPath(r.tiles);
      this.emit({ e: 'pathPlanned', actor: 'p1', goal: this.ref(job.tile), end: this.ref(r.tiles[r.tiles.length - 1]!), partial: false });
    }
    if (p.pathI < p.path.length) { this.followPath(); return true; }
    // Path used up but still not in reach (pushed off it): give up on this job.
    p.jobs.shift(); p.jobTile = -1; this.reject(job.seq, 'unreachable');
    return false;
  }

  /** A verb lands (its impact tick). The tile is re-checked: if it changed under the swing, nothing happens. */
  private impact(verb: Verb, i: number, seq: number): void {
    const st = this.state, f = st.map.flags, ref = this.ref(i);
    if (resolveVerb(st, i) !== verb) { this.reject(seq, 'nothingToDo'); return; }
    switch (verb) {
      case 'till':
        f[i] = f[i]! | TileFlag.Tilled;
        break;
      case 'plant': {
        const slot = st.player.selected, item = st.bag.slots[slot]?.id ?? null, crop = seedCrop(item);
        if (!crop || !removeAt(st.bag, slot, 1)) { this.reject(seq, 'badItem'); return; }
        const c = plantAt(st, i, crop);
        this.emit({ e: 'cropChanged', tile: ref, crop, stage: c.stage, paused: false });
        this.emit({ e: 'itemsChanged', inv: 'bag' });
        this.log1('firstPlanting', '');
        break;
      }
      case 'water': {
        waterAt(st, i);
        const c = st.crops.get(i);
        if (c) this.emit({ e: 'cropChanged', tile: ref, crop: c.crop, stage: c.stage, paused: c.paused });
        break;
      }
      case 'harvest': {
        const h = harvestAt(st, i);
        if (!h) return;
        add(st.bag, h.item, h.qty); // room was checked when the swing started; nothing else adds mid-swing
        this.emit({ e: 'cropRemoved', tile: ref, crop: h.crop, reason: 'harvested' });
        this.emit({ e: 'itemsGained', item: h.item, qty: h.qty, tile: ref });
        this.emit({ e: 'itemsChanged', inv: 'bag' });
        this.log1('firstHarvest', h.crop);
        if (CROPS[h.crop].magical) this.log1('firstMagicalCrop', h.crop);
        break;
      }
      case 'visit': {
        const s = spotAt(st.map, i);
        if (s) this.emit({ e: 'spotVisited', spot: s.id });
        return;
      }
    }
    this.emit({ e: 'tileChanged', tile: ref, flags: f[i]! });
    this.emit({ e: 'verbImpact', verb, tile: ref });
  }

  /**
   * The DailyTick (ARCHITECTURE §10), run by sleep or by the 02:00 doze (no penalty). Fixed order: (1) growth on
   * tonight's tags, (2) weather effects expire (none in round A), (3) the soil dries, (4) the sell box pays,
   * (5) calendar advance to 06:00 of the next day; the player wakes at the cottage.
   */
  private endDay(reason: 'sleep' | 'passOut'): void {
    const st = this.state;
    const day = st.clock.day;
    this.emit({ e: 'dayEnded', day, reason });
    const night = growNight(st);
    let grew = 0, ripened = 0, paused = 0;
    for (const r of night) {
      if (r.advanced > 0) grew++;
      if (r.ripened && r.advanced > 0) ripened++;
      if (r.crop.paused) paused++;
      this.emit({ e: 'cropChanged', tile: this.ref(r.i), crop: r.crop.crop, stage: r.crop.stage, paused: r.crop.paused });
    }
    for (const i of dryAll(st)) {
      this.emit({ e: 'tileChanged', tile: this.ref(i), flags: st.map.flags[i]! });
      const c = st.crops.get(i);
      if (c) this.emit({ e: 'cropChanged', tile: this.ref(i), crop: c.crop, stage: c.stage, paused: c.paused });
    }
    const hadBox = totalItems(st.sellBox) > 0;
    const paid = hadBox ? this.paySellBox() : 0;
    startNextDay(st.clock);
    const sd = seasonDay(st.clock.day);
    const bed = spotById('bed');
    this.teleport(bed.stand.x, bed.stand.z);
    st.player.facing = 0;
    const report: WakeReport = { grew, ripened, paused, paid, passedOut: reason === 'passOut', seasonDay: sd, seasonLooped: sd === 1 };
    this.emit({ e: 'dayStarted', day: st.clock.day, report });
  }

  private paySellBox(): number {
    const st = this.state;
    const v = sellBoxValue(st);
    st.coins += v;
    st.sellBox.slots.fill(null);
    this.emit({ e: 'itemsChanged', inv: 'sellBox' });
    if (v > 0) {
      this.emit({ e: 'sellBoxPaid', coins: v });
      this.emit({ e: 'coinsChanged', delta: v, coins: st.coins });
      this.log1('firstSale', '');
    }
    return v;
  }

  private near(id: 'bed' | 'stall' | 'sellBox'): boolean {
    const p = this.state.player;
    return nearSpot(spotById(id), p.x, p.z);
  }

  private followPath(): void {
    const st = this.state, p = st.player;
    const w = p.path[p.pathI]!;
    const tx = (w % st.map.width) + 0.5, tz = Math.floor(w / st.map.width) + 0.5;
    const ex = tx - p.x, ez = tz - p.z, d = Math.hypot(ex, ez);
    const sp = PLAYER_MOVE.walkSpeed / SIM_HZ;
    if (d < 1e-4) { p.pathI++; return; }
    const k = Math.min(1, sp / d);
    const moved = moveBody(st.map, st.walk, p, ex * k, ez * k, PLAYER_MOVE.radius);
    p.facing = Math.atan2(ex, ez);
    if (d <= sp && Math.abs(moved - d) < 1e-6) { p.x = tx; p.z = tz; p.pathI++; p.stuck = 0; return; }
    if (moved < 1e-4) {
      if (++p.stuck > PLAYER_MOVE.stuckTicks) this.clearPath();
    } else p.stuck = 0;
  }

  private setPath(tiles: number[]): void {
    const p = this.state.player;
    p.path = stringPull(this.state.map, this.state.walk, tiles, PLAYER_MOVE.radius);
    p.pathI = 1; p.stuck = 0;
    if (p.path.length === 1) {
      // Already on the end tile: walk to its centre so the body never rests across an edge.
      p.pathI = 0;
    }
  }

  private clearPath(): void { const p = this.state.player; p.path = []; p.pathI = 0; p.stuck = 0; }
  private dropJobs(): void { const p = this.state.player; p.jobs = []; p.jobTile = -1; }
  private validTile(t: TileRef, n: number): boolean { return t !== null && typeof t === 'object' && t.area === 'island' && Number.isInteger(t.i) && t.i >= 0 && t.i < n; }
  private ref(i: number): TileRef { return { area: 'island', i }; }
  private reject(seq: number, reason: RejectReason): void { this.emit({ e: 'commandRejected', seq, reason }); }

  private emit(e: GameEvent): void {
    this.events.push(e);
    if (e.e === 'clockNudge') this.log1('stayedUpLate', '');
  }

  /** Your Almanac (O4): append a first and tell the UI. */
  private log1(type: AlmanacType, ref: string): void {
    const entry = logFirst(this.state.almanac, this.state.clock.day, type, ref);
    if (entry) this.events.push({ e: 'almanacLogged', entry });
  }

  /** Put the player at (x, z) and drop what it was doing (the bed at dawn; the `dbg` teleport in tests). */
  teleport(x: number, z: number): void {
    const p = this.state.player;
    p.x = p.px = x; p.z = p.pz = z;
    p.dir = null; p.action = null;
    this.clearPath(); this.dropJobs();
  }

  // ── Selectors (read-only views for render, input and ui) ────────────────────────────────────────────────
  playerTile(): number { const p = this.state.player; return tileIndex(this.state.map, Math.floor(p.x), Math.floor(p.z)); }
  verbAt(i: number): Verb | null { return resolveVerb(this.state, i); }
  autoTarget(): number | null { return autoTarget(this.state, this.playerTile(), this.state.player.facing); }
  /** Nothing running or queued: no action, no job, no path. */
  get idle(): boolean { const p = this.state.player; return !p.action && p.jobs.length === 0 && p.pathI >= p.path.length; }
  /** Walking this step (for walk/idle clips). */
  get moving(): boolean { const p = this.state.player; return !p.action && (p.x !== p.px || p.z !== p.pz); }
  /** The clock is held (a sheet, card or menu is open, or the tab is hidden). */
  get clockHeld(): boolean { return this.state.clock.holds !== 0; }
  /** "The Lean Spring · Day 2 · 14:20". */
  clockLabel(): string { return clockLabel(this.state.clock, this.state.calendar); }
  seasonName(): string { return SEASONS.names[this.state.calendar.season]; }
  /** Crop on tile i (render glue and labels). */
  cropAt(i: number): { crop: CropState; ripe: boolean } | null {
    const c = this.state.crops.get(i);
    return c ? { crop: c, ripe: isRipe(c) } : null;
  }

  /** Deterministic digest of the whole mutable state (tests, replay checks, save round-trips). */
  hash(): string {
    const st = this.state, p = st.player;
    let h = 2166136261;
    const mix = (v: number): void => { h = Math.imul(h ^ (v >>> 0), 16777619) >>> 0; };
    const str = (s: string): void => { for (let k = 0; k < s.length; k++) mix(s.charCodeAt(k)); mix(0); };
    for (let i = 0; i < st.map.flags.length; i++) mix(st.map.flags[i]!);
    const f = new Float64Array([p.x, p.z, p.facing]), u = new Uint32Array(f.buffer);
    for (let i = 0; i < u.length; i++) mix(u[i]!);
    mix(st.tick); mix(p.selected);
    mix(st.clock.day); mix(st.clock.minute); mix(st.clock.sub);
    mix(st.calendar.year); str(st.calendar.season);
    mix(st.coins);
    for (const i of [...st.crops.keys()].sort((a, b) => a - b)) {
      const c = st.crops.get(i)!;
      mix(i); str(c.crop); mix(c.days); mix(c.stage); mix(c.paused ? 1 : 0);
    }
    for (const inv of [st.bag, st.sellBox]) for (const s of inv.slots) { if (s) { str(s.id); mix(s.qty); } else mix(0xffffffff); }
    for (const e of st.almanac) { mix(e.day); str(e.type); str(e.ref); }
    for (const k of Object.keys(st.flags).sort()) { str(k); str(String(st.flags[k])); }
    return h.toString(16);
  }
}
