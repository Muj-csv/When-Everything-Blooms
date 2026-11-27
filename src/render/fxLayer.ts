// Jar fx layer (ARCHITECTURE §12, ART_DIRECTION §3.4): tag bits written into the R8 fx texture tint tiles via
// uFxTable (0 extra draws), plus at most one pooled particle emitter (1 draw, ambient bucket). S1 drives it
// from a timer instead of the sim; start and expiry are timed for the hitch check.
import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { type TileMap, tileIndex } from '../world/islandMap';
import type { WorldUniforms } from './regionTint';

export const POOL = 120;

export interface FxEvent { kind: 'start' | 'expire'; at: number; ms: number }

export class FxLayer {
  readonly emitter: Points;
  readonly events: FxEvent[] = [];
  private readonly pos = new Float32Array(POOL * 3);
  private readonly vel = new Float32Array(POOL);
  private active = false;
  private fadeOut = -1;
  private cx = 0; private cz = 0; private half = 2; private y = 1;
  private seed = 1;

  constructor(private readonly map: TileMap, private readonly u: WorldUniforms, private readonly now: () => number) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    this.emitter = new Points(g, new PointsMaterial({ color: 0xe8f4ff, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
    this.emitter.name = 'fx-emitter';
    this.emitter.frustumCulled = false;
    this.emitter.visible = false;
    u.uFxTable.value[0]!.set(0.82, 0.9, 1.0, 0); // frost-like tint, bit 0
  }

  private rand(): number { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }

  /** Start a 5×5 (half = 2) effect centred on a tile. */
  start(cx: number, cz: number, half = 2): void {
    const t0 = this.now();
    this.cx = cx; this.cz = cz; this.half = half;
    this.y = (this.map.height[tileIndex(this.map, cx, cz)] ?? 0);
    const data = this.u.uFxMap.value.image.data as Uint8Array;
    for (let z = cz - half; z <= cz + half; z++) for (let x = cx - half; x <= cx + half; x++) {
      if (x < 0 || z < 0 || x >= this.map.width || z >= this.map.depth) continue;
      data[tileIndex(this.map, x, z)] = 1;
    }
    this.u.uFxMap.value.needsUpdate = true;
    this.u.uFxTable.value[0]!.w = 0.6;
    for (let i = 0; i < POOL; i++) this.respawn(i, true);
    (this.emitter.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
    this.emitter.visible = true;
    this.active = true; this.fadeOut = -1;
    this.events.push({ kind: 'start', at: t0, ms: this.now() - t0 });
  }

  /** Day-end expiry: the emitter stops and the tint fades over ~1 s, then the bits clear. */
  expire(): void {
    const t0 = this.now();
    this.active = false; this.emitter.visible = false; this.fadeOut = 1;
    this.events.push({ kind: 'expire', at: t0, ms: this.now() - t0 });
  }

  private respawn(i: number, anyHeight: boolean): void {
    const s = this.half + 0.5;
    this.pos[i * 3] = this.cx + 0.5 + (this.rand() * 2 - 1) * s;
    this.pos[i * 3 + 1] = this.y + (anyHeight ? this.rand() * 2.2 : 2.2);
    this.pos[i * 3 + 2] = this.cz + 0.5 + (this.rand() * 2 - 1) * s;
    this.vel[i] = 0.35 + this.rand() * 0.4;
  }

  update(dt: number): void {
    if (this.active) {
      for (let i = 0; i < POOL; i++) {
        const y = (this.pos[i * 3 + 1] ?? 0) - (this.vel[i] ?? 0) * dt;
        this.pos[i * 3 + 1] = y;
        if (y < this.y) this.respawn(i, false);
      }
      (this.emitter.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
    } else if (this.fadeOut > 0) {
      this.fadeOut = Math.max(0, this.fadeOut - dt);
      this.u.uFxTable.value[0]!.w = 0.6 * this.fadeOut;
      if (this.fadeOut === 0) {
        (this.u.uFxMap.value.image.data as Uint8Array).fill(0);
        this.u.uFxMap.value.needsUpdate = true;
        this.fadeOut = -1;
      }
    }
  }

  get isActive(): boolean { return this.active; }
}
