// The Command/Event contract (ARCHITECTURE §5). Commands are intents from input/ui; Events are what the sim reports
// back, flushed once per frame. Pure types: no three.js, no DOM.
import type { AlmanacType } from '../data/almanac';
import type { CropId } from '../data/crops';
import type { ItemId } from '../data/items';
import type { SpotId } from '../../content/maps/island-s1';

export type AreaId = 'island';
export type PlayerId = 'p1';
/** i = z * width + x (ARCHITECTURE §5). */
export interface TileRef { area: AreaId; i: number }

/** Verbs the auto-tool can resolve (GAME_DESIGN §6, §11). `visit` = walk to a spot (bed, stall, sell box) and use it. */
export type Verb = 'till' | 'plant' | 'water' | 'harvest' | 'visit';

/** Why the clock is held (a bit each; the clock runs only when none is set). Not saved. */
export type HoldReason = 'sheet' | 'card' | 'menu' | 'hidden';

export type Command =
  | { t: 'moveDir'; dx: number; dz: number }                  // keys / drag, held; {0,0} = stop
  | { t: 'moveTo'; tile: TileRef }                            // tap/click on ground
  | { t: 'act'; tile: TileRef; hold?: 'repeat' | 'release' }  // auto-tool: the sim resolves the verb (§9)
  | { t: 'selectSlot'; slot: number }                         // hotbar choice (seeds, items; never tools)
  | { t: 'buy'; item: ItemId; qty: number }                   // at the seed stall
  | { t: 'sell'; slot: number; qty: number; to: 'stall' | 'sellBox' } // stall pays now; the sell box pays at dawn
  | { t: 'sleep' }                                            // at the bed: DailyTick, then dawn
  | { t: 'clockHold'; on: boolean; reason: HoldReason }       // modal UI / hidden tab pause the clock
  | { t: 'dbg'; op: 'give'; item: ItemId; qty: number }       // dev/test builds only; rejected otherwise
  | { t: 'dbg'; op: 'setMinute'; minute: number }
  | { t: 'dbg'; op: 'coins'; coins: number }
  | { t: 'dbg'; op: 'teleport'; x: number; z: number };

export interface Envelope { seq: number; tick: number; actor: PlayerId; cmd: Command }

export type RejectReason =
  | 'badTile' | 'nothingToDo' | 'unreachable' | 'busy' | 'outOfReach'
  | 'badSlot' | 'badItem' | 'badQty' | 'notHere' | 'cantAfford' | 'bagFull' | 'cantSell' | 'devOnly';

/** What the wake card can say about the night (GAME_DESIGN §3 overnight tick). */
export interface WakeReport {
  /** Crops that advanced at least one stage. */
  grew: number;
  /** Crops that became ripe tonight. */
  ripened: number;
  /** Crops whose rule failed (paused, never dead). */
  paused: number;
  /** Coins the sell box paid at dawn. */
  paid: number;
  passedOut: boolean;
  /** 1-based day within the current season (the Lean Spring is a 7-day loop). */
  seasonDay: number;
  /** The season looped back to day 1 ("The Lean Spring again."). */
  seasonLooped: boolean;
}

export interface AlmanacEntry { day: number; type: AlmanacType | string; ref: string }

export type GameEvent =
  | { e: 'actionStarted'; actor: PlayerId; verb: Verb; tile: TileRef; impactTick: number }
  | { e: 'tileChanged'; tile: TileRef; flags: number }
  /** A verb landed on its tile (the impact tick): render plays its one-shot beat (dust, splash, pop). */
  | { e: 'verbImpact'; verb: Verb; tile: TileRef }
  | { e: 'cropChanged'; tile: TileRef; crop: CropId; stage: number; paused: boolean }
  | { e: 'cropRemoved'; tile: TileRef; crop: CropId; reason: 'harvested' }
  /** A pickup pill ("+1 Turnip"). */
  | { e: 'itemsGained'; item: ItemId; qty: number; tile: TileRef | null }
  | { e: 'itemsChanged'; inv: 'bag' | 'sellBox' }
  | { e: 'slotSelected'; slot: number }
  | { e: 'coinsChanged'; delta: number; coins: number }
  | { e: 'sold'; item: ItemId; qty: number; to: 'stall' | 'sellBox'; coins: number }
  | { e: 'bought'; item: ItemId; qty: number; coins: number }
  /** Dawn: the sell box paid what was left in it yesterday. */
  | { e: 'sellBoxPaid'; coins: number }
  /** The player reached a spot and used it: the UI opens its sheet (sleep sheet, seed stall, sell box). */
  | { e: 'spotVisited'; spot: SpotId }
  /** One game minute passed (clock running). */
  | { e: 'timeTick'; day: number; minute: number }
  /** 00:00: the soft nudge (world dims, one line, footprints home). */
  | { e: 'clockNudge'; day: number; minute: number }
  | { e: 'dayEnded'; day: number; reason: 'sleep' | 'passOut' }
  | { e: 'dayStarted'; day: number; report: WakeReport }
  | { e: 'almanacLogged'; entry: AlmanacEntry }
  | { e: 'commandRejected'; seq: number; reason: RejectReason }
  /** A moveTo or an out-of-reach act got a path. `partial` = the goal was unreachable, so the path ends at the
   * nearest reachable tile (GAME_DESIGN §14: walk to the nearest point, the marker shakes). */
  | { e: 'pathPlanned'; actor: PlayerId; goal: TileRef; end: TileRef; partial: boolean };
