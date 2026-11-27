// Occlusion (ARCHITECTURE §7, R-04; ART_DIRECTION §5): per-instance dither fade of occluders found by a fixed
// stencil of tile offsets toward the camera, looked up in TileMap.occ (no raycasts), plus a player silhouette
// (GreaterDepth, +1 draw). Fade to 35% visible over 200 ms, back over 300 ms. Shadows stay solid because the
// depth material ignores the fade.
import { type InstancedBufferAttribute, type Mesh, MeshBasicMaterial, GreaterDepth } from 'three';
import { type TileMap, tileIndex } from '../world/islandMap';
import type { Prop } from '../world/props';
import type { PropsView } from './props';

/** Offsets toward a camera at +x/+z (yaw 45°): 20 tiles. */
export const OCCLUSION_STENCIL: readonly (readonly [number, number])[] = (() => {
  const s: [number, number][] = [];
  for (let dz = 0; dz <= 4; dz++) for (let dx = 0; dx <= 4; dx++) { const k = dx + dz; if (k >= 1 && k <= 5) s.push([dx, dz]); }
  s.push([-1, 2], [2, -1]);
  return s;
})();

const FADE_MAX = 0.65;           // 65% of pixels discarded = 35% visible
const RATE_IN = FADE_MAX / 0.2, RATE_OUT = FADE_MAX / 0.3;

export class Occlusion {
  enabled = true;
  /** Last update's CPU time (ms). */
  lastMs = 0;
  private readonly fade = new Map<number, number>();
  private readonly want = new Set<number>();
  private lastTile = -1;

  constructor(private readonly map: TileMap, private readonly props: readonly Prop[], private readonly view: PropsView, private readonly now: () => number) {}

  update(dt: number, px: number, pz: number): void {
    const t0 = this.now();
    const tx = Math.floor(px), tz = Math.floor(pz);
    const ti = tz * this.map.width + tx;
    if (ti !== this.lastTile) {
      this.lastTile = ti;
      this.want.clear();
      if (this.enabled) for (const [dx, dz] of OCCLUSION_STENCIL) {
        const x = tx + dx, z = tz + dz;
        if (x < 0 || z < 0 || x >= this.map.width || z >= this.map.depth) continue;
        const o = this.map.occ[tileIndex(this.map, x, z)]!;
        if (o === 0) continue;
        const p = this.props[o - 1];
        if (p && p.occluder) { this.want.add(p.id); if (!this.fade.has(p.id)) this.fade.set(p.id, 0); }
      }
    }
    for (const [id, f] of this.fade) {
      const target = this.want.has(id) ? FADE_MAX : 0;
      const nf = target > f ? Math.min(target, f + RATE_IN * dt) : Math.max(target, f - RATE_OUT * dt);
      if (nf === f && target !== 0) continue;
      const h = this.view.handles[id];
      if (h) {
        const a = h.mesh.geometry.getAttribute('aIslaFade') as InstancedBufferAttribute;
        a.setX(h.index, nf);
        a.addUpdateRange(h.index, 1);
        a.needsUpdate = true;
      }
      if (nf === 0 && target === 0) this.fade.delete(id); else this.fade.set(id, nf);
    }
    this.lastMs = this.now() - t0;
  }

  get fadingCount(): number { return this.fade.size; }
}

/** The silhouette: same geometry as the player, drawn only where it is behind something. */
export function makeSilhouette(player: Mesh): Mesh {
  const m = new MeshBasicMaterial({ color: 0x3a2a3f, transparent: true, opacity: 0.55, depthWrite: false, depthFunc: GreaterDepth });
  const s = player.clone();
  s.material = m;
  s.castShadow = false; s.receiveShadow = false;
  s.renderOrder = 10;
  s.name = 'player-silhouette';
  return s;
}
