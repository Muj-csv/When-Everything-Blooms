// Input (ARCHITECTURE §5, §9; GAME_DESIGN §11): pointer, touch and keyboard → Commands. Never mutates state:
// it reads selectors through the host and sends Commands. Pointer Events only (no click/touchend pairs), one
// commit per pointerId, so a phone tap cannot fire twice.
//  - Tap/click ground → moveTo. Tap/click an actionable tile → act (the sim walks next to it first).
//  - Press on an actionable tile and hold (or drag across tiles) → act {hold:'repeat'} on each tile (paint a row);
//    the camera holds still until the finger lifts.
//  - Press on ground and drag → follow the finger/cursor (moveDir toward the point under it).
//  - Two fingers → pinch zoom (snapped steps); a pinch never ends in a tap or a walk.
//  - WASD/arrows → moveDir, screen-relative. E/Space → act on the auto-target; hold E/Space → repeat.
//  - Mouse hover / touch-down highlights an actionable tile before anything happens.
import type { Command } from '../core/commands';

export interface ControlsHost {
  el: HTMLElement;
  /** Tile index under a client point, or null. */
  pick(clientX: number, clientY: number): number | null;
  /** World XZ of the ground under a client point, or null. */
  ground(clientX: number, clientY: number): { x: number; z: number } | null;
  canAct(i: number): boolean;
  player(): { x: number; z: number };
  idle(): boolean;
  autoTarget(): number | null;
  send(cmd: Command): void;
  zoomBy(step: number): void;
  /** Highlight-before-commit marker; null hides it. */
  highlight(i: number | null): void;
  /** Hold the camera still while a finger paints tiles, so the ground under it does not slide away. */
  holdCamera(on: boolean): void;
  /** Camera yaw in degrees (screen-relative keys). */
  yawDeg: number;
}

const TAP_PX = 12;          // a press that moves more than this is a drag, not a tap
const TAP_MAX_MS = 600;     // longer presses on ground are not taps
const HOLD_MS = 350;        // press on an actionable tile this long = hold-to-repeat
const PINCH_IN = 1.3, PINCH_OUT = 1 / 1.3;
const FOLLOW_STOP_M = 0.35; // finger this close to the player = stand still
const SECTORS = 16;         // drag-follow direction resolution (fewer Commands)

type Mode = 'pending' | 'paint' | 'follow' | 'cancelled';
interface Gesture { id: number; type: string; x0: number; y0: number; x: number; y: number; t0: number; tile0: number | null; mode: Mode; painted: Set<number> }

const area = 'island' as const;

export class Controls {
  private readonly gestures = new Map<number, Gesture>();
  private pinchBase = 0;
  private readonly keys = new Set<string>();
  private actHeld = false;
  private lastDir = { dx: 0, dz: 0 };
  private now = 0;
  /** Commands sent (tests / debug). */
  sent = 0;

  constructor(private readonly host: ControlsHost) {
    const el = host.el;
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e, true));
    el.addEventListener('pointercancel', (e) => this.up(e, false));
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.gestures.has(e.pointerId)) host.highlight(null); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { host.zoomBy(e.deltaY > 0 ? 1 : -1); e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); this.actHeld = false; this.cancelAll(); this.updateDir(); });
  }

  private send(cmd: Command): void { this.sent++; this.host.send(cmd); }

  // ── Pointer ────────────────────────────────────────────────────────────────────────────────────────────
  private down(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.gestures.has(e.pointerId)) return;
    // A primary pointer means no other pointer of its kind is down: forget any gesture whose up/cancel was lost.
    if (e.isPrimary) for (const [id, o] of this.gestures) if (o.type === e.pointerType) { if (o.mode === 'follow') this.stopFollow(); if (o.mode === 'paint') this.host.holdCamera(false); this.gestures.delete(id); }
    this.host.el.setPointerCapture?.(e.pointerId);
    const tile = this.host.pick(e.clientX, e.clientY);
    const g: Gesture = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: this.now, tile0: tile, mode: 'pending', painted: new Set() };
    this.gestures.set(e.pointerId, g);
    if (this.gestures.size >= 2) {
      // Second finger: this is a pinch. Nothing that was in progress may commit.
      for (const o of this.gestures.values()) { if (o.mode === 'follow') this.stopFollow(); if (o.mode === 'paint') this.host.holdCamera(false); o.mode = 'cancelled'; }
      this.pinchBase = this.pinchDist();
      this.host.highlight(null);
      return;
    }
    this.host.highlight(tile !== null && this.host.canAct(tile) ? tile : null);
  }

  private move(e: PointerEvent): void {
    const g = this.gestures.get(e.pointerId);
    if (!g) {
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        const t = this.host.pick(e.clientX, e.clientY);
        this.host.highlight(t !== null && this.host.canAct(t) ? t : null);
      }
      return;
    }
    g.x = e.clientX; g.y = e.clientY;
    if (this.gestures.size >= 2) { this.pinch(); return; }
    if (g.mode === 'pending' && Math.hypot(g.x - g.x0, g.y - g.y0) > TAP_PX) {
      if (g.tile0 !== null && this.host.canAct(g.tile0)) this.startPaint(g);
      else g.mode = 'follow';
    }
    if (g.mode === 'paint') this.paintAt(g, this.host.pick(g.x, g.y));
  }

  private up(e: PointerEvent, commit: boolean): void {
    const g = this.gestures.get(e.pointerId);
    if (!g) return;
    this.gestures.delete(e.pointerId);
    if (this.gestures.size === 1) for (const o of this.gestures.values()) o.mode = 'cancelled'; // pinch ended: the other finger is spent
    if (g.mode === 'follow') this.stopFollow();
    if (g.mode === 'paint') this.host.holdCamera(false);
    if (g.type !== 'mouse') this.host.highlight(null);
    if (!commit || g.mode !== 'pending') return;
    if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > TAP_PX) return;
    const tile = this.host.pick(e.clientX, e.clientY) ?? g.tile0;
    if (tile === null) return;
    if (this.host.canAct(tile)) this.send({ t: 'act', tile: { area, i: tile } });
    else if (this.now - g.t0 <= TAP_MAX_MS) this.send({ t: 'moveTo', tile: { area, i: tile } });
  }

  private startPaint(g: Gesture): void {
    g.mode = 'paint';
    this.host.holdCamera(true);
    if (g.tile0 !== null) this.paintAt(g, g.tile0);
  }

  private paintAt(g: Gesture, tile: number | null): void {
    if (tile === null || g.painted.has(tile) || !this.host.canAct(tile)) return;
    g.painted.add(tile);
    this.host.highlight(tile);
    this.send({ t: 'act', tile: { area, i: tile }, hold: 'repeat' });
  }

  private pinchDist(): number {
    const [a, b] = [...this.gestures.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private pinch(): void {
    const d = this.pinchDist();
    if (this.pinchBase <= 0) { this.pinchBase = d; return; }
    const r = d / this.pinchBase;
    if (r > PINCH_IN) { this.host.zoomBy(-1); this.pinchBase = d; } else if (r < PINCH_OUT) { this.host.zoomBy(1); this.pinchBase = d; }
  }

  private cancelAll(): void {
    for (const g of this.gestures.values()) { if (g.mode === 'follow') this.stopFollow(); if (g.mode === 'paint') this.host.holdCamera(false); g.mode = 'cancelled'; }
  }

  private followDir = { dx: 0, dz: 0 };
  private stopFollow(): void { this.followDir = { dx: 0, dz: 0 }; this.updateDir(); }

  // ── Keyboard ───────────────────────────────────────────────────────────────────────────────────────────
  private key(e: KeyboardEvent, isDown: boolean): void {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (isDown) {
      if (k === '-' && !e.repeat) this.host.zoomBy(1);
      if ((k === '=' || k === '+') && !e.repeat) this.host.zoomBy(-1);
      if ((k === 'e' || k === ' ') && !e.repeat) {
        this.actHeld = true;
        const tgt = this.host.autoTarget();
        if (tgt !== null) this.send({ t: 'act', tile: { area, i: tgt } });
      }
      this.keys.add(k);
    } else {
      this.keys.delete(k);
      if (k === 'e' || k === ' ') this.actHeld = this.keys.has('e') || this.keys.has(' ');
    }
    this.updateDir();
  }

  private keyDir(): { dx: number; dz: number } {
    const has = (...ks: string[]) => ks.some((k) => this.keys.has(k));
    const up = (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0);
    const right = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0);
    if (up === 0 && right === 0) return { dx: 0, dz: 0 };
    const y = (this.host.yawDeg * Math.PI) / 180;
    // Camera sits at +x/+z looking down-north-west: screen-up = (-sin y, -cos y), screen-right = (cos y, -sin y).
    const dx = -Math.sin(y) * up + Math.cos(y) * right, dz = -Math.cos(y) * up - Math.sin(y) * right;
    const l = Math.hypot(dx, dz);
    return { dx: Math.round((dx / l) * 1e4) / 1e4, dz: Math.round((dz / l) * 1e4) / 1e4 };
  }

  /** Send moveDir when the wanted direction changes (drag-follow wins over keys while a finger is down). */
  private updateDir(): void {
    const f = this.followDir;
    const d = f.dx !== 0 || f.dz !== 0 ? f : this.keyDir();
    if (d.dx === this.lastDir.dx && d.dz === this.lastDir.dz) return;
    this.lastDir = d;
    this.send({ t: 'moveDir', dx: d.dx, dz: d.dz });
  }

  // ── Per frame ──────────────────────────────────────────────────────────────────────────────────────────
  /** Call once per frame before the sim steps; `nowMs` is the frame clock. */
  tick(nowMs: number): void {
    this.now = nowMs;
    if (this.gestures.size === 1) {
      const g = this.gestures.values().next().value as Gesture;
      if (g.mode === 'pending' && g.tile0 !== null && this.now - g.t0 >= HOLD_MS && this.host.canAct(g.tile0)) this.startPaint(g);
      if (g.mode === 'follow') {
        const p = this.host.player(), w = this.host.ground(g.x, g.y);
        let dir = { dx: 0, dz: 0 };
        if (w) {
          const vx = w.x - p.x, vz = w.z - p.z;
          if (Math.hypot(vx, vz) > FOLLOW_STOP_M) {
            const a = Math.round((Math.atan2(vx, vz) / (Math.PI * 2)) * SECTORS) * ((Math.PI * 2) / SECTORS);
            dir = { dx: Math.round(Math.sin(a) * 1e4) / 1e4, dz: Math.round(Math.cos(a) * 1e4) / 1e4 };
          }
        }
        this.followDir = dir;
        this.updateDir();
      }
    }
    if (this.actHeld && this.host.idle()) {
      const tgt = this.host.autoTarget();
      if (tgt !== null) this.send({ t: 'act', tile: { area, i: tgt }, hold: 'repeat' });
    }
  }
}
