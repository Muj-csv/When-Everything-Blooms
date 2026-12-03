// Player movement numbers (ARCHITECTURE §8). Data, not logic: tune here, never in systems/.
export const PLAYER_MOVE = {
  /** Walk speed in tiles (metres) per second. */
  walkSpeed: 4,
  /** Collision radius in metres (axis-separated, against the tile grid). */
  radius: 0.3,
  /** A* node cap per search (ARCHITECTURE §8). */
  maxNodes: 4096,
  /** Pending act targets the sim will queue (hold-to-repeat paints a row). */
  maxQueuedActs: 8,
  /** Ticks without progress before a path is given up. */
  stuckTicks: 30,
} as const;

/** New-game spawn: on the meadow between the Keeper's Cottage and the farm field, so the first view (desktop
 * 20 tiles across) shows the cottage front and the field's top rows (0.3 round A). */
export const PLAYER_SPAWN = { x: 32.5, z: 32.5 } as const;
