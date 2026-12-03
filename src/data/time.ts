// Day clock numbers (GAME_DESIGN §3, ARCHITECTURE §10). Data, not logic: tune here, never in systems/.
// Game time is integer minutes since 00:00 of the day's date; a day runs 06:00 → 02:00 next morning (1560).

export const CLOCK = {
  /** Real minutes for one whole day span (06:00 → 02:00) at the Normal pace. 10 → 30 real s per game hour. */
  dayLengthRealMin: 10,
  /** Day 1 starts in golden light at 15:00 (arrival, planting, dusk and sleep fit in ~5 real minutes). */
  firstDayStartMinute: 15 * 60,
  /** Every later day starts (wake) at 06:00. */
  dayStartMinute: 6 * 60,
  /** The soft nudge (world dims, one line). */
  nudgeMinute: 24 * 60,
  /** The character dozes off and wakes at home at 06:00. No penalty. */
  passOutMinute: 26 * 60,
  /** Sleeping before this hour adds "It's still early." to the sleep sheet. */
  earlyBedMinute: 18 * 60,
  /** Canonical autosave every N game hours while playing (also on sleep). */
  autosaveEveryGameHours: 2,
} as const;

/** The hub calendar (ARCHITECTURE §10). 0.3 = the Lean Spring only, a 7-day loop; no season change yet. */
export const SEASONS = {
  order: ['leanSpring', 'spring', 'summer', 'autumn', 'winter'] as const,
  start: 'leanSpring' as const,
  lengthDays: 7,
  names: { leanSpring: 'The Lean Spring', spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
} as const;

export type SeasonId = (typeof SEASONS.order)[number];

/** Day span in game minutes (06:00 → 02:00 = 1200). */
export const DAY_SPAN_MIN = CLOCK.passOutMinute - CLOCK.dayStartMinute;
