/**
 * Animation timing table (ART_DIRECTION §10). Milliseconds here; ticks are derived at the sim's
 * fixed 60 Hz (ARCHITECTURE ADR-002). When data/actions.ts exists these rows move there as
 * {durationTicks, impactTick} and render reads them; render never decides when a tile changes.
 */
export const SIM_HZ = 60;
export const msToTicks = (ms: number): number => Math.round((ms * SIM_HZ) / 1000);

export const ANIM = {
  idle: { durationMs: 2400, loop: true },
  walk: { durationMs: 500, loop: true, strideDeg: 30, armSwingDeg: 24, bob: 0.028 },
  /** Hoe: anticipation → strike → recover. The tile changes at impact (end of strike). */
  swing: { anticipationMs: 120, strikeMs: 90, recoverMs: 200, loop: false },
  /** "Hold to let go" (jar, unkeep, finale): arms cup forward and breathe while the HoldRing fills (800 ms). */
  letGo: { enterMs: 300, durationMs: 2400, holdRingMs: 800, loop: true },
  blink: { minGapMs: 2600, maxGapMs: 5200, closedMs: 110 },
  crossFadeMs: 180,
  /** Posture and tilt ease (dur.medium, ease.standard approximated by critically-damped follow). */
  postureEaseMs: 300,
} as const;

export const swingImpactMs = ANIM.swing.anticipationMs + ANIM.swing.strikeMs;
export const swingTotalMs = swingImpactMs + ANIM.swing.recoverMs;

export interface ActionTiming { durationTicks: number; impactTick: number }
/** What data/actions.ts would hold for the swing: 25 ticks, impact at tick 13. */
export const SWING_TICKS: ActionTiming = { durationTicks: msToTicks(swingTotalMs), impactTick: msToTicks(swingImpactMs) };
