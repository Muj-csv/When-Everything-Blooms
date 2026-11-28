/**
 * Animation timing table (ART_DIRECTION §10). Milliseconds here; ticks are derived at the sim's
 * fixed 60 Hz (ARCHITECTURE ADR-002). When data/actions.ts exists these rows move there as
 * {durationTicks, impactTick} and render reads them; render never decides when a tile changes.
 *
 * v2 motion craft (D-038): anticipation → release → settle on the hoe swing and the let-go gesture,
 * one secondary motion per character, poses on twos, small squash on contacts and landings.
 */
export const SIM_HZ = 60;
export const msToTicks = (ms: number): number => Math.round((ms * SIM_HZ) / 1000);

export const ANIM = {
  idle: { durationMs: 2400, loop: true },
  /**
   * Walk clip: authored as a 500 ms stride cycle (a cycle = left+right step). Above walking pace the
   * cadence follows ground speed (walkCycleHz); at gaitLift 1 the stride gains a hop (m), forward lean (deg),
   * +80% leg swing and +50% arm swing (strideBoost, armBoost).
   */
  walk: { durationMs: 500, loop: true, strideDeg: 34, armSwingDeg: 28, bob: 0.028, hop: 0.05, lean: 7, strideBoost: 0.8, armBoost: 0.5 },
  /**
   * Hoe: anticipation (wind-up, 120) → strike (release, 90; the tile changes at its end) →
   * recover 200 = overshoot past the impact pose (70) + settle back to rest (130).
   */
  swing: { anticipationMs: 120, strikeMs: 90, recoverMs: 200, overshootMs: 70, loop: false },
  /**
   * "Hold to let go" (jar, unkeep, finale). gather (anticipation: hands draw in to the chest, small dip)
   * → hold while the HoldRing fills (breathing, lean builds) → release (arms open up and out) → settle.
   */
  letGo: { gatherMs: 300, holdRingMs: 800, releaseMs: 220, settleMs: 520, loop: false },
  blink: { minGapMs: 2600, maxGapMs: 5200, closedMs: 110 },
  crossFadeMs: 180,
  /** Posture and tilt ease (dur.medium, ease.standard approximated by critically-damped follow). */
  postureEaseMs: 300,
  /**
   * Character poses on twos: a new pose every 1/15 s (twos at 30 fps), counted from each action's
   * start, and always on the action's key frames (wind-up end, impact). Root motion, the camera and
   * particles stay smooth. 0 = smooth poses.
   */
  poseHz: 15,
  /** Volume-preserving squash (root bone): y × (1 − s), xz × 1/√(1 − s). Spring settle after hits. */
  squash: { walkContact: 0.03, impact: 0.06, land: 0.09, springFreq: 26, springDamp: 11 },
} as const;

/**
 * Speed (m/s = tiles/s) → stride cycles per second. 2.0 Hz at 1.5 m/s (the authored clip), 2.6 Hz at
 * 3.5 m/s, clamped 1.6..2.9. The cadence is capped because the actor's legs are 0.19 m: matching a
 * 3.5 m/s ground speed with planted feet would need ~7 Hz, so the gait lifts instead (gaitLift).
 */
export const walkCycleHz = (mps: number): number => Math.min(2.9, Math.max(1.6, 1.4 + 0.34 * mps));
/** 0 at walking pace (<= 1.6 m/s) rising to 1 at 3.5 m/s and above: hop and lean weight. */
export const gaitLift = (mps: number): number => Math.min(1, Math.max(0, (mps - 1.6) / 1.9));

export const swingImpactMs = ANIM.swing.anticipationMs + ANIM.swing.strikeMs;
export const swingTotalMs = swingImpactMs + ANIM.swing.recoverMs;
export const letGoReleaseMs = ANIM.letGo.gatherMs + ANIM.letGo.holdRingMs;
export const letGoTotalMs = letGoReleaseMs + ANIM.letGo.releaseMs + ANIM.letGo.settleMs;

/** Key frames the on-twos sampler must always land on, per clip (ms from action start). */
export const POSE_KEYS: Record<string, number[]> = {
  swing: [ANIM.swing.anticipationMs, swingImpactMs, swingImpactMs + ANIM.swing.overshootMs, swingTotalMs],
  letGo: [ANIM.letGo.gatherMs, letGoReleaseMs, letGoReleaseMs + ANIM.letGo.releaseMs, letGoTotalMs],
};

export interface ActionTiming { durationTicks: number; impactTick: number }
/** What data/actions.ts would hold for the swing: 25 ticks, impact at tick 13. */
export const SWING_TICKS: ActionTiming = { durationTicks: msToTicks(swingTotalMs), impactTick: msToTicks(swingImpactMs) };
/** Let-go: the jar empties at the release key (ring full). */
export const LETGO_TICKS: ActionTiming = { durationTicks: msToTicks(letGoTotalMs), impactTick: msToTicks(letGoReleaseMs) };

/**
 * One secondary motion per character (data, not logic). The kit hangs the named piece on the `sway`
 * bone with its pivot at the attachment; the actor drives it as a pure function of time plus a
 * damped kick on impacts and landings.
 *  axis: 'x' pitches (bob / flap forward-back), 'z' rolls (side sway).
 */
export interface SecondarySpec {
  /** What swings (for docs and the lab). */
  what: string;
  axis: 'x' | 'z';
  /** Idle sway amplitude (deg) and period (ms). */
  idleAmpDeg: number;
  periodMs: number;
  /** Extra amplitude while walking, phase-locked to the stride, lagging by `lag` of a cycle. */
  walkAmpDeg: number;
  lag: number;
  /** Damped kick (deg) on swing impact / landing, and its spring. */
  kickDeg: number;
  kickFreq: number;
  kickDamp: number;
}
export const SECONDARY: Record<string, SecondarySpec> = {
  player: { what: 'scarf tail', axis: 'x', idleAmpDeg: 4, periodMs: 2400, walkAmpDeg: 14, lag: 0.22, kickDeg: 16, kickFreq: 16, kickDamp: 6 },
  wyn: { what: 'bun bob', axis: 'x', idleAmpDeg: 3, periodMs: 2400, walkAmpDeg: 9, lag: 0.18, kickDeg: 10, kickFreq: 20, kickDamp: 7 },
  corwin: { what: 'coat-tail flap', axis: 'x', idleAmpDeg: 2.5, periodMs: 3200, walkAmpDeg: 12, lag: 0.25, kickDeg: 10, kickFreq: 12, kickDamp: 5 },
  pell: { what: 'veil sway', axis: 'z', idleAmpDeg: 3.5, periodMs: 2800, walkAmpDeg: 8, lag: 0.3, kickDeg: 9, kickFreq: 12, kickDamp: 5 },
  fen: { what: 'brush-and-bun wobble', axis: 'z', idleAmpDeg: 4, periodMs: 2000, walkAmpDeg: 10, lag: 0.2, kickDeg: 12, kickFreq: 18, kickDamp: 6 },
  oswin: { what: 'apron sway', axis: 'x', idleAmpDeg: 2, periodMs: 2400, walkAmpDeg: 10, lag: 0.25, kickDeg: 8, kickFreq: 14, kickDamp: 6 },
};
