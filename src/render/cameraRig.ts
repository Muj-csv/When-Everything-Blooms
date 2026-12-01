// Camera rigs (ARCHITECTURE §7). D-041: the default is the Stardew-style top-down rig (topDownRig.ts); the
// IsoCameraRig below is the previous 45° perspective diorama rig, kept behind `?cam=iso` / the Test menu for one
// comparison round, then removed. Both implement CameraRig, which is all s1App and main.ts use.
import { type OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { DEG, type Lens, solveClip, solveLens, type Spring1, springStep, ZOOM_STEPS } from './cameraMath';

export interface IsoCameraConfig {
  projection: 'persp';           // 'ortho' is reserved for the S1 fallback (not built)
  fovDeg: number;                // 22 default
  pitchDeg: number;              // 40 default, 35 option
  yawDeg: number;                // 45 fixed
  zoomSteps: readonly number[];  // visible tiles on the short axis
  zoomIndex: number;
  /** Player position on screen: 0.55 = 55% down from the top. */
  framing: number;
  deadzone: number;              // tiles
  lead: number;                  // tiles of look-ahead along the target's velocity
  omega: number;                 // follow stiffness (1/s)
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  heightRange: { min: number; max: number };  // world y range of geometry (for near/far)
}

export const defaultCameraConfig = (touch: boolean, bounds: IsoCameraConfig['bounds']): IsoCameraConfig => ({
  projection: 'persp', fovDeg: 22, pitchDeg: 40, yawDeg: 45,
  zoomSteps: touch ? ZOOM_STEPS.phone : ZOOM_STEPS.desktop, zoomIndex: 1,
  framing: 0.55, deadzone: 0.5, lead: 0.6, omega: 6,
  bounds, heightRange: { min: -3, max: 9 },
});

export type CameraMode = 'stardew' | 'iso';

/** What the island view needs from a camera rig. */
export interface CameraRig {
  readonly mode: CameraMode;
  readonly camera: PerspectiveCamera | OrthographicCamera;
  /** Smoothed focus point (world). */
  readonly focus: Vector3;
  /** Camera yaw in degrees (screen-relative keys): 0 = grid-aligned, 45 = the iso rig. */
  readonly yawDeg: number;
  readonly zoomIndex: number;
  readonly zoomSteps: readonly number[];
  /** Current (eased) zoom: visible tiles across the zoom axis. */
  readonly zoomVisibleTiles: number;
  /** View depth of the focus from the camera (distance fog starts past it). */
  readonly focusDepth: number;
  /** While true the follow goal stays put (a finger is painting tiles). */
  hold: boolean;
  /** Focus travel since the last shadow refit (world units). */
  readonly movedSinceRefit: number;
  setViewport(width: number, height: number): void;
  setZoomIndex(i: number): void;
  zoomBy(step: number): void;
  snapTo(x: number, y: number, z: number): void;
  update(dt: number, tx: number, ty: number, tz: number): void;
  markShadowRefit(): void;
  /** Numbers for bench/taptest/debug reports. */
  describe(): Record<string, unknown>;
}

export class IsoCameraRig implements CameraRig {
  readonly mode = 'iso' as const;
  readonly camera: PerspectiveCamera;
  readonly cfg: IsoCameraConfig;
  lens: Lens = { vfovDeg: 22, hfovDeg: 22, distance: 30 };
  /** Smoothed focus point (world). */
  readonly focus = new Vector3();
  private readonly sx: Spring1 = { x: 0, v: 0 };
  private readonly sz: Spring1 = { x: 0, v: 0 };
  private readonly sy: Spring1 = { x: 0, v: 0 };
  private zoomTiles: number;
  private aspect = 1;
  private readonly goal = new Vector3();
  private readonly lastTarget = new Vector3();
  private readonly offset = new Vector3();
  /** While true the follow goal stays put (a finger is painting tiles); the spring still settles. */
  hold = false;
  /** Moves since the last shadow refit (world units); the renderer resets it. */
  movedSinceRefit = Infinity;
  private readonly lastRefit = new Vector3(1e9, 0, 1e9);

  constructor(cfg: IsoCameraConfig) {
    this.cfg = cfg;
    this.camera = new PerspectiveCamera(cfg.fovDeg, 1, 0.5, 200);
    this.zoomTiles = cfg.zoomSteps[cfg.zoomIndex] ?? 12;
  }

  setViewport(width: number, height: number): void {
    const w = Math.max(1, width), h = Math.max(1, height);
    this.aspect = w / h;
    // Lens shift puts the focus `framing` down the screen (a shift keeps verticals; no extra tilt).
    // setViewOffset also sets camera.aspect = fullWidth / fullHeight.
    const shift = this.cfg.framing - 0.5;
    this.camera.setViewOffset(w, h, 0, -shift * h, w, h);
    this.applyLens();
  }

  setZoomIndex(i: number): void {
    this.cfg.zoomIndex = Math.max(0, Math.min(this.cfg.zoomSteps.length - 1, i));
  }
  zoomBy(step: number): void { this.setZoomIndex(this.cfg.zoomIndex + step); }

  /** Jump without easing (bench/taptest poses, area entry). */
  snapTo(x: number, y: number, z: number): void {
    this.sx.x = x; this.sz.x = z; this.sy.x = y; this.sx.v = this.sz.v = this.sy.v = 0;
    this.goal.set(x, y, z); this.lastTarget.set(x, y, z);
    this.zoomTiles = this.cfg.zoomSteps[this.cfg.zoomIndex] ?? this.zoomTiles;
    this.place();
  }

  /** Per-frame follow. `target` is the player position; zero allocation. */
  update(dt: number, tx: number, ty: number, tz: number): void {
    const c = this.cfg;
    const d = Math.min(dt, 0.1);
    const vx = d > 0 ? (tx - this.lastTarget.x) / d : 0, vz = d > 0 ? (tz - this.lastTarget.z) / d : 0;
    this.lastTarget.set(tx, ty, tz);
    const sp = Math.hypot(vx, vz);
    const lx = sp > 0.1 ? (vx / sp) * c.lead : 0, lz = sp > 0.1 ? (vz / sp) * c.lead : 0;
    const gx = tx + lx, gz = tz + lz;
    // Deadzone: the goal only moves once the target leaves a circle around it.
    const ex = gx - this.goal.x, ez = gz - this.goal.z, el = Math.hypot(ex, ez);
    if (el > c.deadzone && !this.hold) { const k = (el - c.deadzone) / el; this.goal.x += ex * k; this.goal.z += ez * k; }
    this.goal.y = ty;
    this.goal.x = Math.min(c.bounds.maxX, Math.max(c.bounds.minX, this.goal.x));
    this.goal.z = Math.min(c.bounds.maxZ, Math.max(c.bounds.minZ, this.goal.z));
    springStep(this.sx, this.goal.x, c.omega, d);
    springStep(this.sz, this.goal.z, c.omega, d);
    springStep(this.sy, this.goal.y, c.omega, d);
    const want = c.zoomSteps[c.zoomIndex] ?? this.zoomTiles;
    this.zoomTiles += (want - this.zoomTiles) * (1 - Math.exp(-d * 8));
    this.place();
  }

  private applyLens(): void {
    this.lens = solveLens({ fovDeg: this.cfg.fovDeg, aspect: this.aspect, visibleTiles: this.zoomTiles });
    const clip = solveClip(this.lens.distance, this.cfg.pitchDeg, this.lens.vfovDeg,
      this.cfg.heightRange.min - this.sy.x, this.cfg.heightRange.max - this.sy.x);
    const cam = this.camera;
    if (cam.fov !== this.lens.vfovDeg || cam.near !== clip.near || cam.far !== clip.far) {
      cam.fov = this.lens.vfovDeg; cam.near = clip.near; cam.far = clip.far;
    }
    cam.updateProjectionMatrix();
  }

  private place(): void {
    this.applyLens();
    const p = this.cfg.pitchDeg * DEG, y = this.cfg.yawDeg * DEG, dist = this.lens.distance;
    this.focus.set(this.sx.x, this.sy.x, this.sz.x);
    // Camera sits south-east of the focus (+x, +z) and looks north-west and down.
    this.offset.set(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist);
    this.camera.position.copy(this.focus).add(this.offset);
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
    this.movedSinceRefit = Math.hypot(this.focus.x - this.lastRefit.x, this.focus.z - this.lastRefit.z);
  }

  markShadowRefit(): void { this.lastRefit.copy(this.focus); this.movedSinceRefit = 0; }
  get zoomVisibleTiles(): number { return this.zoomTiles; }
  get yawDeg(): number { return this.cfg.yawDeg; }
  get zoomIndex(): number { return this.cfg.zoomIndex; }
  get zoomSteps(): readonly number[] { return this.cfg.zoomSteps; }
  get focusDepth(): number { return this.lens.distance; }
  describe(): Record<string, unknown> {
    return { cam: 'iso', fovDeg: this.cfg.fovDeg, pitchDeg: this.cfg.pitchDeg, yawDeg: this.cfg.yawDeg,
      vfovUsedDeg: Math.round(this.lens.vfovDeg * 100) / 100, zoomTiles: this.cfg.zoomSteps[this.cfg.zoomIndex], zoomAxis: 'short' };
  }
}
