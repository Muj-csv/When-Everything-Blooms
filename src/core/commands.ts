// The Command/Event contract (ARCHITECTURE §5), the 0.2 subset. Commands are intents from input/ui; Events are
// what the sim reports back, flushed once per frame. Pure types: no three.js, no DOM.

export type AreaId = 'island';
export type PlayerId = 'p1';
/** i = z * width + x (ARCHITECTURE §5). */
export interface TileRef { area: AreaId; i: number }

/** Verbs the interaction table can resolve (0.2: till only; 0.3 adds plant, water, harvest, chop...). */
export type Verb = 'till';

export type Command =
  | { t: 'moveDir'; dx: number; dz: number }                  // keys / drag, held; {0,0} = stop
  | { t: 'moveTo'; tile: TileRef }                            // tap/click on ground
  | { t: 'act'; tile: TileRef; hold?: 'repeat' | 'release' }; // auto-tool: the sim resolves the verb (§9)

export interface Envelope { seq: number; tick: number; actor: PlayerId; cmd: Command }

export type RejectReason = 'badTile' | 'nothingToDo' | 'unreachable' | 'busy' | 'outOfReach';

export type GameEvent =
  | { e: 'actionStarted'; actor: PlayerId; verb: Verb; tile: TileRef; impactTick: number }
  | { e: 'tileChanged'; tile: TileRef; flags: number }
  | { e: 'commandRejected'; seq: number; reason: RejectReason }
  /** A moveTo or an out-of-reach act got a path. `partial` = the goal was unreachable, so the path ends at the
   * nearest reachable tile (GAME_DESIGN §14: walk to the nearest point, the marker shakes). */
  | { e: 'pathPlanned'; actor: PlayerId; goal: TileRef; end: TileRef; partial: boolean };
