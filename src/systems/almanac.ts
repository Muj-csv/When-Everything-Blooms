// Your Almanac (O4; ARCHITECTURE §14): append-only log of the player's real firsts with day numbers. Each type logs
// once ever ('once') or once per ref ('ref'). Never edited, never removed; past the cap new entries are dropped
// (the caller is told), old ones never. Pure.
import { ALMANAC_CAP, ALMANAC_TYPES, type AlmanacType } from '../data/almanac';
import type { AlmanacEntry } from '../core/commands';

export function hasLogged(log: readonly AlmanacEntry[], type: AlmanacType, ref = ''): boolean {
  const per = ALMANAC_TYPES[type].per;
  return log.some((e) => e.type === type && (per === 'once' || e.ref === ref));
}

/** Append a first if it is new. Returns the entry, or null (already logged, or the log is full). */
export function logFirst(log: AlmanacEntry[], day: number, type: AlmanacType, ref = ''): AlmanacEntry | null {
  if (hasLogged(log, type, ref) || log.length >= ALMANAC_CAP) return null;
  const entry: AlmanacEntry = { day, type, ref };
  log.push(entry);
  return entry;
}

/** "Day 3 · First harvest: turnip." (plain dated fact; the Journal page owns final wording). */
export function almanacLine(e: AlmanacEntry): string {
  const def = (ALMANAC_TYPES as Record<string, { text: string } | undefined>)[e.type];
  return def ? `Day ${e.day} · ${def.text.replace('{ref}', e.ref)}` : '';
}
