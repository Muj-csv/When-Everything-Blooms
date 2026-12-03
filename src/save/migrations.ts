// Save migrations (ARCHITECTURE §14): `MIGRATIONS[n]` turns a schema-n save into schema n+1. They run in sequence
// on load and import; migrations are never deleted; each one gets a fixture in tests/fixtures/saves/ and a test.
// A save from a newer build (schema > CURRENT_SCHEMA) is refused here; the caller opens it read-only and never
// overwrites it. Pure.
import { CURRENT_SCHEMA, SAVE_FORMAT, SaveError } from './schema';

type Raw = Record<string, unknown>;

/** n → n+1. Schema 1 is the first shipped schema, so there is nothing to migrate yet. Example for the next bump:
 *  `1: (s) => ({ ...s, schema: 2, newField: default })`. */
export const MIGRATIONS: Readonly<Record<number, (s: Raw) => Raw>> = {};

/** Bring a parsed save up to CURRENT_SCHEMA. Returns the migrated object and the schema it started at. */
export function migrate(raw: unknown, migrations: Readonly<Record<number, (s: Raw) => Raw>> = MIGRATIONS, current = CURRENT_SCHEMA): { save: Raw; from: number } {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new SaveError('notASave', 'Not a save file.');
  const s0 = raw as Raw;
  if (s0.format !== SAVE_FORMAT) throw new SaveError('notASave', 'Not a save file.');
  const from = s0.schema;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) throw new SaveError('olderSchema', 'This save has no schema version this build knows.');
  if (from > current) throw new SaveError('newerSchema', `This save is from a newer build (schema ${from}; this build reads up to ${current}).`);
  let s = s0;
  for (let n = from; n < current; n++) {
    const step = migrations[n];
    if (!step) throw new SaveError('olderSchema', `No migration from schema ${n}.`);
    s = step(s);
    if (s.schema !== n + 1) throw new SaveError('badShape', `Migration ${n} did not produce schema ${n + 1}.`);
  }
  return { save: s, from };
}
