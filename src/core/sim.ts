// The sim core (ARCHITECTURE §3, §5, ADR-002): a fixed 60 Hz step, Commands in, Events out. It owns all mutable
// game state; render and input only read it through the selectors at the bottom. No three.js, no DOM, no wall
// clock, no Math.random: the same Commands on the same ticks always give the same state.
import type { AssetLookup } from '../data/assetManifest';
import { ACTIONS } from '../data/actions';
import { PLAYER_MOVE } from '../data/movement';
import { TileFlag, type TileMap, tileIndex } from '../world/islandMap';
import type { Prop } from '../world/props';
import { buildWalkGrid } from '../world/walk';
import { applyVerb, autoTarget, inReach, resolveVerb } from '../systems/interaction';
import { moveBody } from '../systems/movement';
import { findPath, stringPull } from '../systems/pathfind';
import type { Command, Envelope, GameEvent, PlayerId, RejectReason, TileRef, Verb } from './commands';

export const SIM_HZ = 60;
export const STEP_MS = 1000 / SIM_HZ;
const ENVELOPE_LOG = 200;

export interface ActionState { verb: Verb; tile: number; startTick: number; impactTick: number; endTick: number }
export interface ActJob { tile: number; verb: Verb; seq: number }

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
}

export interface GameState { tick: number; map: TileMap; walk: Uint8Array; player: PlayerState }

/** Build the initial state: walk grid from the map + curated collision, crops mark their tiles as planted. */
export function createGameState(map: TileMap, props: readonly Prop[], assets: AssetLookup, spawn: { x: number; z: number }): GameState {
  for (const p of props) if (p.asset === null) {
    const i = tileIndex(map, Math.floor(p.x), Math.floor(p.z));
    map.flags[i] = map.flags[i]! | TileFlag.Planted;
  }
  const walk = buildWalkGrid(map, props, assets);
  for (let i = 0; i < walk.length; i++) if (!walk[i]) map.flags[i] = map.flags[i]! | TileFlag.Blocked;
  const s = nearestWalkable(map, walk, spawn.x, spawn.z);
  return {
    tick: 0, map, walk,
    player: { id: 'p1', x: s.x, z: s.z, px: s.x, pz: s.z, facing: Math.PI / 4, dir: null, path: [], pathI: 0, jobs: [], jobTile: -1, action: null, stuck: 0 },
  };
}

function nearestWalkable(m: TileMap, walk: Uint8Array, x: number, z: number): { x: number; z: number } {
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

export class Sim {
  readonly state: GameState;
  /** The last 200 Command envelopes (bug-report replay, ARCHITECTURE §5). */
  readonly log: Envelope[] = [];
  private pending: Envelope[] = [];
  private events: GameEvent[] = [];
  private seq = 0;

  constructor(state: GameState) { this.state = state; }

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

  /** One fixed 1/60 s step. */
  step(): void {
    const st = this.state, p = st.player;
    st.tick++;
    p.px = p.x; p.pz = p.z;
    const cmds = this.pending;
    this.pending = [];
    for (const env of cmds) this.apply(env);

    if (p.action) {
      const a = p.action;
      if (st.tick === a.impactTick) this.emit({ e: 'tileChanged', tile: this.ref(a.tile), flags: applyVerb(st.map, a.verb, a.tile) });
      if (st.tick >= a.endTick) p.action = null;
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
        const verb = resolveVerb(st.map, c.tile.i);
        if (!verb) return this.reject(env.seq, 'nothingToDo');
        if (c.hold !== 'repeat') this.dropJobs(); // a fresh tap replaces what was queued; repeat appends
        if (p.jobs.some((j) => j.tile === c.tile.i) || p.action?.tile === c.tile.i) return;
        if (p.jobs.length >= PLAYER_MOVE.maxQueuedActs) return this.reject(env.seq, 'busy');
        p.jobs.push({ tile: c.tile.i, verb, seq: env.seq });
        return;
      }
    }
  }

  /** Advance the oldest job: start it if in reach, else walk next to it. Returns true if the step is used. */
  private workJob(): boolean {
    const st = this.state, p = st.player;
    const job = p.jobs[0]!;
    if (resolveVerb(st.map, job.tile) !== job.verb) { p.jobs.shift(); p.jobTile = -1; this.reject(job.seq, 'nothingToDo'); return false; }
    const here = this.playerTile();
    if (inReach(st.map, here, job.tile)) {
      const t = ACTIONS[job.verb];
      p.jobs.shift(); p.jobTile = -1;
      this.clearPath();
      const tx = (job.tile % st.map.width) + 0.5, tz = Math.floor(job.tile / st.map.width) + 0.5;
      p.facing = Math.atan2(tx - p.x, tz - p.z);
      p.action = { verb: job.verb, tile: job.tile, startTick: st.tick, impactTick: st.tick + t.impactTick, endTick: st.tick + t.durationTicks };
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
  private validTile(t: TileRef, n: number): boolean { return t.area === 'island' && Number.isInteger(t.i) && t.i >= 0 && t.i < n; }
  private ref(i: number): TileRef { return { area: 'island', i }; }
  private emit(e: GameEvent): void { this.events.push(e); }
  private reject(seq: number, reason: RejectReason): void { this.emit({ e: 'commandRejected', seq, reason }); }

  /** Test hook (the `dbg` seam, dev/test builds only): put the player at (x, z) and drop what it was doing. */
  teleport(x: number, z: number): void {
    const p = this.state.player;
    p.x = p.px = x; p.z = p.pz = z;
    p.dir = null; p.action = null;
    this.clearPath(); this.dropJobs();
  }

  // ── Selectors (read-only views for render, input and ui) ────────────────────────────────────────────────
  playerTile(): number { const p = this.state.player; return tileIndex(this.state.map, Math.floor(p.x), Math.floor(p.z)); }
  verbAt(i: number): Verb | null { return resolveVerb(this.state.map, i); }
  autoTarget(): number | null { return autoTarget(this.state.map, this.playerTile(), this.state.player.facing); }
  /** Nothing running or queued: no action, no job, no path. */
  get idle(): boolean { const p = this.state.player; return !p.action && p.jobs.length === 0 && p.pathI >= p.path.length; }
  /** Walking this step (for walk/idle clips). */
  get moving(): boolean { const p = this.state.player; return !p.action && (p.x !== p.px || p.z !== p.pz); }
  /** Deterministic digest of the mutable state (tests and replay checks). */
  hash(): string {
    const st = this.state, p = st.player;
    let h = 2166136261;
    const mix = (v: number): void => { h = Math.imul(h ^ v, 16777619) >>> 0; };
    for (let i = 0; i < st.map.flags.length; i++) mix(st.map.flags[i]!);
    const f = new Float64Array([p.x, p.z, p.facing]), u = new Uint32Array(f.buffer);
    for (let i = 0; i < u.length; i++) mix(u[i]!);
    mix(st.tick);
    return h.toString(16);
  }
}
