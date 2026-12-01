// Pure camera math for IsoCameraRig (ARCHITECTURE §7, ART_DIRECTION §5). No three.js, so it is unit-tested in Node.

export const DEG = Math.PI / 180;

export interface LensInput {
  /** Nominal vertical FOV in degrees (landscape/desktop). */
  fovDeg: number;
  aspect: number;          // width / height
  /** Visible tile width on the short screen axis (zoom step). */
  visibleTiles: number;
  /** Portrait vertical-FOV cap in degrees (ART §5: 26°). */
  portraitCapDeg?: number;
}

export interface Lens {
  vfovDeg: number;   // vertical FOV actually used
  hfovDeg: number;
  distance: number;  // camera → target distance along the view axis
}

/**
 * Landscape: the short axis is vertical, so the visible height at the target is `visibleTiles`.
 * Portrait: FOV is solved on the horizontal axis (horizontal FOV = nominal), the vertical FOV is capped,
 * and the camera moves back so the visible width is still `visibleTiles`.
 */
export function solveLens(i: LensInput): Lens {
  const cap = i.portraitCapDeg ?? 26;
  const half = (i.fovDeg * DEG) / 2;
  let vHalf: number;
  if (i.aspect >= 1) vHalf = half;
  else vHalf = Math.min(Math.atan(Math.tan(half) / i.aspect), (cap * DEG) / 2);
  const hHalf = Math.atan(Math.tan(vHalf) * i.aspect);
  const shortHalf = i.aspect >= 1 ? vHalf : hHalf;
  const distance = i.visibleTiles / 2 / Math.tan(shortHalf);
  return { vfovDeg: (vHalf * 2) / DEG, hfovDeg: (hHalf * 2) / DEG, distance };
}

/**
 * Tight near/far for a camera at `distance` looking down at `pitchDeg`, with geometry between
 * `minY` and `maxY` relative to the target's height. Uses the bottom and top frustum rays.
 */
export function solveClip(distance: number, pitchDeg: number, vfovDeg: number, minY: number, maxY: number): { near: number; far: number } {
  const p = pitchDeg * DEG, h = (vfovDeg * DEG) / 2;
  const camY = distance * Math.sin(p);
  const toTop = Math.max(0.5, camY - maxY);
  const near = Math.max(0.1, (0.8 * toTop * Math.cos(h)) / Math.sin(p + h));
  const lowAngle = Math.max(5 * DEG, p - h);
  const far = (1.25 * (camY - minY) * Math.cos(h)) / Math.sin(lowAngle);
  return { near, far };
}

/** Projected tile height at the top screen edge relative to the centre (ART §5 formula). */
export const topEdgeTileRatio = (pitchDeg: number, vfovDeg: number): number =>
  Math.sin((pitchDeg - vfovDeg / 2) * DEG) ** 2 / Math.sin(pitchDeg * DEG) ** 2;

export interface Spring1 { x: number; v: number }

/** Critically damped spring step (implicit Euler, stable for any dt); omega = stiffness in 1/s. Mutates s, no allocation. */
export function springStep(s: Spring1, target: number, omega: number, dt: number): void {
  const f = 1 + 2 * dt * omega, hoo = dt * omega * omega, hhoo = dt * hoo;
  const detInv = 1 / (f + hhoo);
  const nx = (f * s.x + dt * s.v + hhoo * target) * detInv;
  s.v = (s.v + hoo * (target - s.x)) * detInv;
  s.x = nx;
}

export const ZOOM_STEPS = { phone: [9, 12, 16], desktop: [14, 20, 28] } as const;

// ── Stardew-style top-down camera (D-041) ────────────────────────────────────────────────────────────────
// Oblique (cabinet-style) parallel projection, grid-aligned: screen x = world x, screen y (up, in tiles) =
// -(z - fz) + k·(y - fy). Every point on a line along (0, 1, k) lands on the same pixel, so (0, -1, -k) is the
// view direction, depth (nearer = larger) is y + k·z, and faces whose normal n has n·(0, 1, k) > 0 face the
// player (tops and south fronts; north faces are back faces). Equivalent three.js form, used by the rig: an
// orthographic camera pitched p = atan(1/k) down along that direction whose vertical extent is shrunk by sin p
// (ortho × shear in a world-aligned view = ortho × vertical scale in the pitched view; the image is identical).
// Pitching the camera keeps three's view-space lighting, rim, ray-casting and frustum culling on the true view
// direction.

/** The oblique view: focus (world), slope k, half extents of the view in screen tiles. */
export interface ObliqueView { fx: number; fy: number; fz: number; k: number; halfW: number; halfH: number }

/** Camera pitch (radians, down from horizontal) whose view direction is (0, -1, -k). */
export const obliquePitch = (k: number): number => Math.atan2(1, k);

/** World point → NDC (x right, y up, both -1..1 across the view). */
export function obliqueToNdc(v: ObliqueView, x: number, y: number, z: number): { x: number; y: number } {
  return { x: (x - v.fx) / v.halfW, y: (-(z - v.fz) + v.k * (y - v.fy)) / v.halfH };
}

/** Exact inverse at a known height: NDC → the world x, z of the point at height `y` under that pixel. */
export function obliqueFromNdc(v: ObliqueView, nx: number, ny: number, y: number): { x: number; z: number } {
  return { x: v.fx + nx * v.halfW, z: v.fz + v.k * (y - v.fy) - ny * v.halfH };
}

/** Unit view direction (into the screen) for slope k. */
export function obliqueDir(k: number): { x: number; y: number; z: number } {
  const l = Math.hypot(1, k);
  return { x: 0, y: -1 / l, z: -k / l };
}

/**
 * Half extents in screen tiles: `tilesWide` across the width, the height follows the aspect (tiles are square).
 */
export function obliqueExtent(tilesWide: number, aspect: number): { halfW: number; halfH: number } {
  return { halfW: tilesWide / 2, halfH: tilesWide / 2 / Math.max(1e-6, aspect) };
}

/** Clamp one focus axis so [f - lo, f + hi] stays inside [min, max]; if the view is wider, centre it. */
export function clampAxis(f: number, lo: number, hi: number, min: number, max: number): number {
  if (lo + hi >= max - min) return (min + max) / 2 - (hi - lo) / 2;
  return Math.min(max - hi, Math.max(min + lo, f));
}

/**
 * Clamp the focus so the visible ground (at height `groundY`, the lowest drawn surface) stays inside the map
 * rectangle: no void past the edge. Returns the clamped fx, fz (fy is unchanged).
 */
export function clampObliqueFocus(v: ObliqueView, groundY: number, b: { minX: number; minZ: number; maxX: number; maxZ: number }): { fx: number; fz: number } {
  const fx = clampAxis(v.fx, v.halfW, v.halfW, b.minX, b.maxX);
  // Visible ground z at the top edge (ny = 1) is fz + c - halfH; at the bottom edge (ny = -1) fz + c + halfH.
  const c = v.k * (groundY - v.fy);
  const zc = clampAxis(v.fz + c, v.halfH, v.halfH, b.minZ, b.maxZ);
  return { fx, fz: zc - c };
}

/** Screen-relative movement for keys: up = screen-up, right = screen-right, for a camera at `yawDeg`. */
export function keyDirFor(yawDeg: number, up: number, right: number): { dx: number; dz: number } {
  if (up === 0 && right === 0) return { dx: 0, dz: 0 };
  const y = (yawDeg * Math.PI) / 180;
  // Camera at yaw y (0 = looking north): screen-up = (-sin y, -cos y), screen-right = (cos y, -sin y).
  const dx = -Math.sin(y) * up + Math.cos(y) * right, dz = -Math.cos(y) * up - Math.sin(y) * right;
  const l = Math.hypot(dx, dz);
  const r = (n: number): number => { const v = Math.round((n / l) * 1e4) / 1e4; return v === 0 ? 0 : v; };
  return { dx: r(dx), dz: r(dz) };
}
