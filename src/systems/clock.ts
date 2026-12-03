// Day clock (GAME_DESIGN §3, ARCHITECTURE §10). Integer game minutes, advanced by an integer accumulator from the
// fixed sim step, so the clock is exact and deterministic: each step adds DAY_SPAN_MIN to `sub`; a game minute passes
// every time `sub` reaches the real ticks of one day span (10 real min × 60 s × 60 Hz = 36000 → 30 steps a minute).
// The clock is held while any HoldReason bit is set (sheets, cards, menus, hidden tab). Pure.
import type { HoldReason } from '../core/commands';
import { CLOCK, DAY_SPAN_MIN, SEASONS, type SeasonId } from '../data/time';

export interface ClockState {
  /** Day number, 1-based (total days on the island). */
  day: number;
  /** Minutes since 00:00 of the day's date (06:00 = 360 … 02:00 next morning = 1560). */
  minute: number;
  /** Sub-minute accumulator (see header). Saved, so a reload resumes on the exact step. */
  sub: number;
  /** HoldReason bits; transient (never saved). */
  holds: number;
}

export interface Calendar { year: number; season: SeasonId; released: SeasonId[] }

const HOLD_BIT: Record<HoldReason, number> = { sheet: 1, card: 2, menu: 4, hidden: 8 };

export const newClock = (): ClockState => ({ day: 1, minute: CLOCK.firstDayStartMinute, sub: 0, holds: 0 });
export const newCalendar = (): Calendar => ({ year: 1, season: SEASONS.start, released: [SEASONS.start] });

export function setHold(c: ClockState, reason: HoldReason, on: boolean): void {
  c.holds = on ? c.holds | HOLD_BIT[reason] : c.holds & ~HOLD_BIT[reason];
}

/** Real sim steps in one day span at `simHz` (integer). */
export const stepsPerDaySpan = (simHz: number): number => Math.round(CLOCK.dayLengthRealMin * 60 * simHz);

/** Steps per game minute as a float (render interpolation only). */
export const stepsPerMinute = (simHz: number): number => stepsPerDaySpan(simHz) / DAY_SPAN_MIN;

export type ClockMark = 'minute' | 'nudge' | 'passOut';

/**
 * Advance one sim step. Calls `mark` for each whole minute that passed, then 'nudge' at 00:00 and 'passOut' at 02:00
 * (the caller runs the DailyTick on passOut and stops). Returns true while the clock is running.
 */
export function stepClock(c: ClockState, simHz: number, mark: (m: ClockMark) => void): boolean {
  if (c.holds !== 0) return false;
  const span = stepsPerDaySpan(simHz);
  c.sub += DAY_SPAN_MIN;
  while (c.sub >= span) {
    c.sub -= span;
    c.minute++;
    mark('minute');
    if (c.minute === CLOCK.nudgeMinute) mark('nudge');
    if (c.minute >= CLOCK.passOutMinute) { c.sub = 0; mark('passOut'); return true; }
  }
  return true;
}

/** Dawn: the next day starts at 06:00. */
export function startNextDay(c: ClockState): void {
  c.day++;
  c.minute = CLOCK.dayStartMinute;
  c.sub = 0;
}

/** 1-based day within the season loop (7 days for the Lean Spring). */
export const seasonDay = (day: number): number => ((day - 1) % SEASONS.lengthDays) + 1;

/** "15:00" for a minute count (wraps past midnight). */
export function formatTime(minute: number): string {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "The Lean Spring · Day 2 · 14:20" (GAME_DESIGN §12 clock pill text). */
export function clockLabel(c: ClockState, cal: Calendar): string {
  return `${SEASONS.names[cal.season]} · Day ${seasonDay(c.day)} · ${formatTime(c.minute)}`;
}
