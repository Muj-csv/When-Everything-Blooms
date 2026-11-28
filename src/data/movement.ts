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

/** Spawn tile (the farm's north-east corner, by the Keeper's Cottage). */
export const PLAYER_SPAWN = { x: 33.5, z: 39.5 } as const;
