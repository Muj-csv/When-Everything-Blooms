// Build feature flags (data). The sim reads them through GameState.features, set once at new game, so a run is
// reproducible from its save. ROADMAP 0.3: Moonbean is a Should; its crop entry is always present and works
// without jars (open sky + the 2 natural frost-bed tiles), the flag only decides whether seeds are handed out.
export interface Features {
  /** Hand the player 4 Moonbean seeds at a new game (stand-in for the Telltale Repair unlock, not built yet). */
  moonbean: boolean;
}

export const DEFAULT_FEATURES: Features = { moonbean: false };
