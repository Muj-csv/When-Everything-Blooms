/* eslint-disable no-restricted-globals, no-restricted-syntax --
 * The save module's browser edge (ARCHITECTURE §14): IndexedDB, localStorage, timestamps and file download/upload.
 * It runs between sim steps, never inside one, and nothing here feeds the sim except a validated SaveFile. */
// Storage: IndexedDB `isla` / store `slots`. One readwrite transaction rotates current → bak0 → bak1 → bak2 and writes
// the new current (3 rolling backups). Every write is validated first (serialize → parse → shape check). If
// IndexedDB is missing or fails to open (private modes, blocked storage), the same keys go to localStorage. A suspend
// snapshot (`suspend`) is written on pagehide / visibilitychange: hidden, resumable once, cleared by the next
// canonical save. A save from a newer build opens read-only: nothing is ever written over it.
import type { GameState } from '../core/state';
import { parseSave, saveToJson, toSave } from './serialize';
import { SAVE_EXT, SaveError, type SaveFile } from './schema';

const DB = 'isla', STORE = 'slots', LS_PREFIX = 'isla:save:';
type Key = 'current' | 'bak0' | 'bak1' | 'bak2' | 'suspend';

export interface SlotStore {
  readonly kind: 'idb' | 'local' | 'none';
  get(key: Key): Promise<string | null>;
  /** Write `current`, rotating the backups, in one transaction where the backend has them. */
  putCurrent(json: string): Promise<void>;
  put(key: Key, json: string): Promise<void>;
  del(key: Key): Promise<void>;
}

const req = <T>(r: IDBRequest<T>): Promise<T> => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    return await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('IndexedDB blocked'));
    });
  } catch (e) {
    console.warn('[isla] IndexedDB unavailable, using localStorage', e);
    return null;
  }
}

function idbStore(db: IDBDatabase): SlotStore {
  const tx = (mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);
  const done = (t: IDBTransaction): Promise<void> => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
  return {
    kind: 'idb',
    async get(key) { const v = await req(tx('readonly').get(key)); return typeof v === 'string' ? v : null; },
    async putCurrent(json) {
      const t = db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE);
      const [cur, b0, b1] = await Promise.all([req(s.get('current')), req(s.get('bak0')), req(s.get('bak1'))]);
      if (typeof b1 === 'string') s.put(b1, 'bak2');
      if (typeof b0 === 'string') s.put(b0, 'bak1');
      if (typeof cur === 'string') s.put(cur, 'bak0');
      s.put(json, 'current');
      await done(t);
    },
    async put(key, json) { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(json, key); await done(t); },
    async del(key) { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(key); await done(t); },
  };
}

function localStore(): SlotStore | null {
  let ls: Storage;
  try { ls = window.localStorage; ls.setItem(`${LS_PREFIX}probe`, '1'); ls.removeItem(`${LS_PREFIX}probe`); } catch { return null; }
  const k = (key: Key) => LS_PREFIX + key;
  return {
    kind: 'local',
    async get(key) { return ls.getItem(k(key)); },
    async putCurrent(json) {
      for (const [from, to] of [['bak1', 'bak2'], ['bak0', 'bak1'], ['current', 'bak0']] as const) {
        const v = ls.getItem(k(from));
        if (v !== null) ls.setItem(k(to), v);
      }
      ls.setItem(k('current'), json);
    },
    async put(key, json) { ls.setItem(k(key), json); },
    async del(key) { ls.removeItem(k(key)); },
  };
}

/** Writes nothing (storage blocked, or `?fresh=1` smoke runs). */
export const noStore: SlotStore = { kind: 'none', get: async () => null, putCurrent: async () => {}, put: async () => {}, del: async () => {} };

export async function openSlotStore(prefer: 'idb' | 'local' = 'idb'): Promise<SlotStore> {
  if (prefer === 'idb') { const db = await openIdb(); if (db) return idbStore(db); }
  return localStore() ?? noStore;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed' | 'readOnly' | 'noStorage';

export interface LoadResult {
  save: SaveFile | null;
  /** Where it came from. */
  source: 'suspend' | 'current' | 'none';
  /** A save exists but could not be used (newer build, damaged); the session must not overwrite it. */
  blocked: SaveError | null;
}

/**
 * Owns when and where the game is written (ARCHITECTURE §14): canonical saves (sleep, every N game hours, import),
 * the suspend snapshot (tab hidden), export/import. Always called between sim steps.
 */
export class SaveManager {
  status: SaveStatus = 'idle';
  readOnly = false;
  lastError: string | null = null;
  lastSavedAt: string | null = null;
  canonicalSaves = 0;
  private createdAt = new Date().toISOString();
  private writing: Promise<void> = Promise.resolve();
  private persistAsked = false;
  onStatus: ((s: SaveStatus) => void) | null = null;

  constructor(readonly store: SlotStore, private readonly tiles: number, private readonly build: { version: string; sha: string }) {
    if (store.kind === 'none') this.setStatus('noStorage');
  }

  /** Boot: the suspend snapshot if there is one (then it is spent), else the canonical save, else the newest
   * readable backup. A newer build's save blocks the session (read-only); so does a damaged save with no backup. */
  async load(): Promise<LoadResult> {
    let damaged: SaveError | null = null;
    for (const source of ['suspend', 'current', 'bak0', 'bak1', 'bak2'] as const) {
      const text = await this.store.get(source);
      if (text === null) continue;
      try {
        const save = parseSave(text, this.tiles);
        this.createdAt = save.createdAt;
        if (source === 'suspend') await this.store.del('suspend');
        if (source.startsWith('bak')) console.warn(`[isla] canonical save unreadable (${damaged?.message}); loaded ${source}`);
        return { save, source: source === 'suspend' ? 'suspend' : 'current', blocked: null };
      } catch (e) {
        const err = e instanceof SaveError ? e : new SaveError('badShape', String(e));
        if (err.code === 'newerSchema') return this.block(err);
        if (source === 'suspend') { console.warn('[isla] suspend snapshot unusable', err); await this.store.del('suspend'); continue; }
        damaged ??= err;
      }
    }
    return damaged ? this.block(damaged) : { save: null, source: 'none', blocked: null };
  }

  /** Never write over a save this build cannot read (a newer build's, or a damaged one with no usable backup). */
  private block(err: SaveError): LoadResult {
    this.readOnly = true;
    this.lastError = err.message;
    this.setStatus('readOnly');
    return { save: null, source: 'none', blocked: err };
  }

  snapshot(st: GameState): SaveFile {
    return toSave(st, { createdAt: this.createdAt, savedAt: new Date().toISOString(), build: this.build });
  }

  /** Canonical save: validated, written with backup rotation; clears the suspend snapshot. */
  saveCanonical(st: GameState): Promise<void> {
    if (this.readOnly || this.store.kind === 'none') return Promise.resolve();
    const json = this.checked(st);
    if (json === null) return Promise.resolve();
    this.setStatus('saving');
    this.writing = this.writing.then(async () => {
      try {
        await this.store.putCurrent(json);
        await this.store.del('suspend');
        this.canonicalSaves++;
        this.lastSavedAt = new Date().toISOString();
        this.setStatus('saved');
      } catch (e) {
        this.lastError = String(e);
        this.setStatus('failed');
      }
    });
    return this.writing;
  }

  /** Suspend snapshot (tab hidden / pagehide): best effort, resumable once. */
  saveSuspend(st: GameState): Promise<void> {
    if (this.readOnly || this.store.kind === 'none') return Promise.resolve();
    const json = this.checked(st);
    if (json === null) return Promise.resolve();
    this.writing = this.writing.then(() => this.store.put('suspend', json)).catch((e) => { this.lastError = String(e); });
    return this.writing;
  }

  /** After the first sleep (ARCHITECTURE §14 durability); the answer goes into bug reports. */
  async askPersist(): Promise<boolean | null> {
    if (this.persistAsked) return null;
    this.persistAsked = true;
    try { return (await navigator.storage?.persist?.()) ?? null; } catch { return null; }
  }

  /** Export: a plain-JSON `.islasave` download. Returns the file name. */
  exportFile(st: GameState): string {
    const json = saveToJson(this.snapshot(st));
    const name = `isla-current-${new Date().toISOString().slice(0, 10)}${SAVE_EXT}`;
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return name;
  }

  /** Import: parse + validate + migrate (throws SaveError); the caller applies it, then saves canonically. */
  parseImport(text: string): SaveFile {
    const save = parseSave(text, this.tiles);
    this.createdAt = save.createdAt;
    return save;
  }

  /** Validate before writing: serialize → parse → shape check. A failure is reported, never written. */
  private checked(st: GameState): string | null {
    const json = saveToJson(this.snapshot(st));
    try {
      parseSave(json, this.tiles);
      return json;
    } catch (e) {
      this.lastError = `refused to write an invalid save: ${String(e)}`;
      this.setStatus('failed');
      console.error('[isla]', this.lastError);
      return null;
    }
  }

  private setStatus(s: SaveStatus): void { this.status = s; this.onStatus?.(s); }
}

/** Read a picked file as text (import). */
export function readFileText(file: File): Promise<string> {
  if (file.size > 2_000_000) return Promise.reject(new SaveError('notASave', 'That file is too big to be a save.'));
  return file.text();
}
