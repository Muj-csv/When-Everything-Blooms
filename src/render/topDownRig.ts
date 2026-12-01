// Stardew-style top-down camera rig (D-041, ARCHITECTURE §7). Grid-aligned (yaw 0: +x right, +z down the
// screen), orthographic, oblique: ground tiles are squares on screen and height maps to screen-up at k tiles per
// metre (cameraMath.ts explains the projection). The camera is a three OrthographicCamera pitched atan(1/k) along
// the oblique view direction with a custom projection matrix whose vertical extent is shrunk by sin(pitch), so
// three's frustum culling, ray-casting, lighting and shadows all work from the true view direction.
// Zoom = visible tiles across the screen width (data/camera.ts). Follow = critically damped spring with a small
// deadzone, then a hard clamp so the view never shows past the map rectangle.
import { OrthographicCamera, Vector3 } from 'three';
import { type CameraRig } from './cameraRig';
import { clampObliqueFocus, obliqueExtent, obliqueFromNdc, obliquePitch, type ObliqueView, type Spring1, springStep } from './cameraMath';
import { TOPDOWN_CAMERA, type ZoomClass, zoomClass } from '../data/camera';

export interface TopDownConfig {
  k: number;
  touch: boolean;
  /** Map rectangle the view must stay inside (world x/z). */
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  /** Lowest drawn surface (the sea plane): the clamp keeps it on screen, so nothing past it shows. */
  groundY: number;
  zoomIndex: number;
}

/** Distance from the focus to the camera along the view axis; near/far are set around it. */
const CAM_DIST = 60;
const NEAR = 1, FAR = CAM_DIST + 90;

export class TopDownCameraRig implements CameraRig {
  readonly mode = 'stardew' as const;
  readonly yawDeg = 0;
  readonly camera: OrthographicCamera;
  readonly focus = new Vector3();
  readonly k: number;
  readonly pitch: number;
  hold = false;
  movedSinceRefit = Infinity;
  private readonly cfg: TopDownConfig;
  private zoomCls: ZoomClass = 'desktop';
  private steps: readonly number[] = TOPDOWN_CAMERA.zoomTilesWide.desktop;
  private zi: number;
  private tilesWide: number;
  private aspect = 1;
  private readonly sx: Spring1 = { x: 0, v: 0 };
  private readonly sz: Spring1 = { x: 0, v: 0 };
  private readonly goal = { x: 0, z: 0 };
  private readonly lastTarget = { x: 0, z: 0 };
  private readonly lastRefit = { x: 1e9, z: 1e9 };
  /** Current view in screen tiles (the pure-math description of what the camera shows). */
  readonly view: ObliqueView = { fx: 0, fy: 0, fz: 0, k: 1, halfW: 10, halfH: 5 };

  constructor(cfg: TopDownConfig) {
    this.cfg = cfg;
    this.k = cfg.k;
    this.pitch = obliquePitch(cfg.k);
    this.view.k = cfg.k;
    this.camera = new OrthographicCamera(-10, 10, 5, -5, NEAR, FAR);
    this.zi = cfg.zoomIndex;
    this.tilesWide = this.steps[this.zi] ?? 20;
  }

  get zoomIndex(): number { return this.zi; }
  get zoomSteps(): readonly number[] { return this.steps; }
  get zoomVisibleTiles(): number { return this.tilesWide; }
  get focusDepth(): number { return CAM_DIST; }
  get zoomClass(): ZoomClass { return this.zoomCls; }

  setViewport(width: number, height: number): void {
    const w = Math.max(1, width), h = Math.max(1, height);
    this.aspect = w / h;
    this.zoomCls = zoomClass(this.cfg.touch, w, h);
    this.steps = this.stepsFor(this.zoomCls, w);
    this.setZoomIndex(this.zi);
    this.place();
  }

  private stepsFor(c: ZoomClass, w: number): readonly number[] {
    const base = TOPDOWN_CAMERA.zoomTilesWide[c];
    if (c !== 'desktop') return base;
    const s = Math.min(TOPDOWN_CAMERA.desktopScale.max, Math.max(TOPDOWN_CAMERA.desktopScale.min, w / TOPDOWN_CAMERA.desktopRefWidth));
    return base.map((t) => Math.round(t * s * 10) / 10);
  }

  setZoomIndex(i: number): void { this.zi = Math.max(0, Math.min(this.steps.length - 1, i)); }
  zoomBy(step: number): void { this.setZoomIndex(this.zi + step); }

  /** The camera centres the body: focus z sits k·(y + lift) north of the feet (focus height stays 0). */
  private goalFor(tx: number, ty: number, tz: number): { x: number; z: number } {
    return { x: tx, z: tz - this.k * (ty + TOPDOWN_CAMERA.bodyLift) };
  }

  snapTo(x: number, y: number, z: number): void {
    const g = this.goalFor(x, y, z);
    this.goal.x = g.x; this.goal.z = g.z;
    this.sx.x = g.x; this.sz.x = g.z; this.sx.v = this.sz.v = 0;
    this.lastTarget.x = x; this.lastTarget.z = z;
    this.tilesWide = this.steps[this.zi] ?? this.tilesWide;
    this.place();
    // A snap lands exactly on the clamped focus (no spring travel toward a goal past the edge).
    this.sx.x = this.focus.x; this.sz.x = this.focus.z;
  }

  update(dt: number, tx: number, ty: number, tz: number): void {
    const d = Math.min(dt, 0.1);
    const C = TOPDOWN_CAMERA;
    const vx = d > 0 ? (tx - this.lastTarget.x) / d : 0, vz = d > 0 ? (tz - this.lastTarget.z) / d : 0;
    this.lastTarget.x = tx; this.lastTarget.z = tz;
    const sp = Math.hypot(vx, vz);
    const g = this.goalFor(tx + (sp > 0.1 ? (vx / sp) * C.lead : 0), ty, tz + (sp > 0.1 ? (vz / sp) * C.lead : 0));
    const ex = g.x - this.goal.x, ez = g.z - this.goal.z, el = Math.hypot(ex, ez);
    if (el > C.deadzone && !this.hold) { const s = (el - C.deadzone) / el; this.goal.x += ex * s; this.goal.z += ez * s; }
    // Clamp the goal too, so the spring never chases a point the view cannot reach (no lag at the edges).
    const cl = this.clamp(this.goal.x, this.goal.z);
    this.goal.x = cl.fx; this.goal.z = cl.fz;
    springStep(this.sx, this.goal.x, C.omega, d);
    springStep(this.sz, this.goal.z, C.omega, d);
    const want = this.steps[this.zi] ?? this.tilesWide;
    this.tilesWide += (want - this.tilesWide) * (1 - Math.exp(-d * 8));
    if (Math.abs(want - this.tilesWide) < 1e-3) this.tilesWide = want;
    this.place();
  }

  private clamp(fx: number, fz: number): { fx: number; fz: number } {
    const e = obliqueExtent(this.tilesWide, this.aspect);
    return clampObliqueFocus({ fx, fy: 0, fz, k: this.k, halfW: e.halfW, halfH: e.halfH }, this.cfg.groundY, this.cfg.bounds);
  }

  private place(): void {
    const e = obliqueExtent(this.tilesWide, this.aspect);
    // Hard clamp every frame (zoom easing changes the extent): the map edge is never crossed.
    const c = this.clamp(this.sx.x, this.sz.x);
    const v = this.view;
    v.fx = c.fx; v.fy = 0; v.fz = c.fz; v.halfW = e.halfW; v.halfH = e.halfH;
    this.focus.set(c.fx, 0, c.fz);
    const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
    const cam = this.camera;
    cam.position.set(c.fx, CAM_DIST * sp, c.fz + CAM_DIST * cp);
    cam.lookAt(this.focus);
    // Custom projection: ortho with the vertical extent shrunk by sin(pitch), i.e. one screen tile per metre of
    // ground depth and k per metre of height (screen_y = -z + k·y). Set directly (updateProjectionMatrix would
    // rebuild a plain ortho from left/right/top/bottom; we keep those fields consistent anyway).
    const hw = e.halfW, hh = e.halfH * sp;
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.near = NEAR; cam.far = FAR;
    const m = cam.projectionMatrix;
    m.set(
      1 / hw, 0, 0, 0,
      0, 1 / hh, 0, 0,
      0, 0, -2 / (FAR - NEAR), -(FAR + NEAR) / (FAR - NEAR),
      0, 0, 0, 1,
    );
    cam.projectionMatrixInverse.copy(m).invert();
    cam.updateMatrixWorld();
    this.movedSinceRefit = Math.hypot(this.focus.x - this.lastRefit.x, this.focus.z - this.lastRefit.z);
  }

  markShadowRefit(): void { this.lastRefit.x = this.focus.x; this.lastRefit.z = this.focus.z; this.movedSinceRefit = 0; }

  /** Exact inverse of the projection at height y: client NDC → world x, z. */
  groundAt(nx: number, ny: number, y: number): { x: number; z: number } { return obliqueFromNdc(this.view, nx, ny, y); }

  describe(): Record<string, unknown> {
    return { cam: 'stardew', k: this.k, pitchDeg: Math.round((this.pitch * 180 / Math.PI) * 100) / 100, yawDeg: 0,
      zoomClass: this.zoomCls, zoomTiles: this.steps[this.zi], zoomAxis: 'width', zoomSteps: this.steps };
  }
}
