// Occlusion (ARCHITECTURE §7, R-04; ART_DIRECTION §5): per-instance dither fade of occluders found from
// TileMap.occ (no raycasts), plus a player silhouette (GreaterDepth, +1 draw). Fade to 35% visible over 200 ms,
// back over 300 ms. Shadows stay solid because the depth material ignores the fade.
// Top-down camera (D-041, the default): Stardew-style, whatever stands south of the player and is tall and wide
// enough to reach over the player's screen footprint fades (tree canopies, roofs, tall props). The iso rig keeps
// its fixed stencil toward a camera at +x/+z until it is removed.
import { AddEquation, CustomBlending, GreaterDepth, type Mesh, MeshBasicMaterial, OneMinusSrcAlphaFactor, SrcAlphaFactor } from 'three';
import { type TileMap, tileIndex } from '../world/islandMap';
import type { Prop } from '../world/props';
import type { FadeSink } from './props';

/** Offsets toward a camera at +x/+z (yaw 45°): 20 tiles. */
export const OCCLUSION_STENCIL: readonly (readonly [number, number])[] = (() => {
  const s: [number, number][] = [];
  for (let dz = 0; dz <= 4; dz++) for (let dx = 0; dx <= 4; dx++) { const k = dx + dz; if (k >= 1 && k <= 5) s.push([dx, dz]); }
  s.push([-1, 2], [2, -1]);
  return s;
})();

/** Top-down candidate window: tiles beside (±dx) and south of (0..dz) the player that may hold a cover. */
const TD_DX = 3, TD_DZ = 9;
/** Player screen footprint used by the top-down test: half width and height (metres). */
const PLAYER_HALF_W = 0.35, PLAYER_H = 1.1;

/** A prop's visual extent: width across x (metres, after yaw) and height. */
export type PropExtent = (p: Prop) => { w: number; h: number };

/**
 * Top-down cover test (pure): does prop `p` draw over any part of a player standing at (px, pz) under an oblique
 * view with slope k? The prop must stand south of the player (nearer the viewer), overlap in x, and reach high
 * enough that its top (k·h tiles up the screen from its back edge) passes the player's feet.
 */
export function coversPlayer(p: Prop, e: { w: number; h: number }, px: number, pz: number, k: number): boolean {
  if (p.z <= pz + 0.05) return false;
  if (Math.abs(p.x - px) >= e.w / 2 + PLAYER_HALF_W) return false;
  const back = p.z - p.d / 2;
  // Screen-up coordinates (tiles): prop spans [-(p.z + d/2), -back + k·h], player [-pz, -pz + k·PLAYER_H].
  return -back + k * e.h > -pz && -(p.z + p.d / 2) < -pz + k * PLAYER_H;
}

const FADE_MAX = 0.65;           // 65% of pixels discarded = 35% visible
const RATE_IN = FADE_MAX / 0.2, RATE_OUT = FADE_MAX / 0.3;

export class Occlusion {
  enabled = true;
  /** Last update's CPU time (ms). */
  lastMs = 0;
  private readonly fade = new Map<number, number>();
  private readonly want = new Set<number>();
  private lastTile = -1;

  private lastX = -1e9;
  private lastZ = -1e9;

  /** `topDown` = the D-041 camera (k = its slope, extent = prop sizes); null = the iso rig's stencil. */
  constructor(private readonly map: TileMap, private readonly props: readonly Prop[], private readonly sinks: readonly FadeSink[], private readonly now: () => number,
    private readonly topDown: { k: number; extent: PropExtent } | null = null) {}

  update(dt: number, px: number, pz: number): void {
    const t0 = this.now();
    const tx = Math.floor(px), tz = Math.floor(pz);
    const ti = tz * this.map.width + tx;
    if (this.topDown) {
      // Re-test when the player has moved a quarter tile (the x overlap is continuous, not per tile).
      if (Math.abs(px - this.lastX) > 0.25 || Math.abs(pz - this.lastZ) > 0.25) { this.lastX = px; this.lastZ = pz; this.collectTopDown(px, pz); }
    } else if (ti !== this.lastTile) {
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
      for (const s of this.sinks) if (s.has(id)) s.setFade(id, nf);
      if (nf === 0 && target === 0) this.fade.delete(id); else this.fade.set(id, nf);
    }
    this.lastMs = this.now() - t0;
  }

  private collectTopDown(px: number, pz: number): void {
    this.want.clear();
    const td = this.topDown;
    if (!this.enabled || !td) return;
    const tx = Math.floor(px), tz = Math.floor(pz), m = this.map;
    for (let dz = 0; dz <= TD_DZ; dz++) for (let dx = -TD_DX; dx <= TD_DX; dx++) {
      const x = tx + dx, z = tz + dz;
      if (x < 0 || z < 0 || x >= m.width || z >= m.depth) continue;
      const o = m.occ[tileIndex(m, x, z)]!;
      if (o === 0) continue;
      const p = this.props[o - 1];
      if (!p || !p.occluder || this.want.has(p.id)) continue;
      if (!coversPlayer(p, td.extent(p), px, pz, td.k)) continue;
      this.want.add(p.id);
      if (!this.fade.has(p.id)) this.fade.set(p.id, 0);
    }
  }

  /** Prop ids currently wanted faded (tests, debug). */
  get fadingIds(): readonly number[] { return [...this.want]; }

  get fadingCount(): number { return this.fade.size; }
}

/**
 * Silhouette material. It is drawn in the opaque pass after the scene (renderOrder SILHOUETTE_ORDER) and before the
 * player's own meshes (PLAYER_ORDER), so its GreaterDepth test sees only the scene: the player's head covering its
 * own torso (most of the body in the top-down view) never darkens the player. Blended without being `transparent`
 * so it stays in the opaque list.
 */
export const SILHOUETTE_ORDER = 10, PLAYER_ORDER = 11;
export function silhouetteMaterial(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: 0x3a2a3f, opacity: 0.55, transparent: false, depthWrite: false, depthFunc: GreaterDepth,
    blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendEquation: AddEquation,
  });
}

/** The silhouette: same geometry as the player, drawn only where it is behind something. */
export function makeSilhouette(player: Mesh): Mesh {
  const s = player.clone();
  s.material = silhouetteMaterial();
  s.castShadow = false; s.receiveShadow = false;
  s.renderOrder = SILHOUETTE_ORDER;
  player.renderOrder = PLAYER_ORDER;
  s.name = 'player-silhouette';
  return s;
}
