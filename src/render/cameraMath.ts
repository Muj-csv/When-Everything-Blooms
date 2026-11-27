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
