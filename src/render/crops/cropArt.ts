/**
 * Crop art (ART_DIRECTION §7, GAME_DESIGN §6): Turnip and Moonbean keyframes, built silhouette-first in code
 * (no pack has crops, D-037). Origin = tile centre on the soil surface, +Y up, +Z toward the viewer (south).
 * The view is the top-down oblique camera (D-041), so leaves are tilted to show both their top and their front.
 *
 * Silhouette families (ART §7 rule 1): Turnip = low wide rosette; Moonbean = tall staked vine. They differ in
 * greyscale at every stage after the seed mound (the Moonbean mound already carries its stake).
 * Ready cue that works without colour (rule 3): the tallest silhouette + the bulb/split pods + a sparkle glyph
 * and a small hop (static glyph, no hop, under reduced motion). Magic tell for Moonbean (rule 2): glow only.
 */
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { ellipsePts, lathe, mirrorX, place, type Pt } from '../character/shapes';
import { CropKind, type CropPiece, decal, sheet } from './cropShapes';

/** Crop tokens: the item kit's colours (render/character/items.ts ITEM_TOKENS) so the field matches the icons. */
export const CROP_TOKENS = {
  mound: '#a5724a', dimple: '#5a3a24', seed: '#efe2bf', sprout: '#8dbb52', leafWarm: '#6f9e48', leafDeep: '#4f7a3a', leafLight: '#86b356',
  turnipWhite: '#efe6d6', turnipViolet: '#9a6fb0',
  stake: '#a8754a', vine: '#6f8a6a', moonleaf: '#a9b4c8', moonleafDeep: '#7f8cab', moonpod: '#7b7fb6', wonder: '#c8f0e0',
  /** The ready sparkle: warm cream-gold, never interact.cream (reserved for the ring) or glow.wonder (magic). */
  sparkle: '#fbe7a1',
} as const;
const T = CROP_TOKENS;

export type CropId = 'turnip' | 'moonbean';
export interface CropArt {
  id: CropId;
  keyframes: string[];
  pieces: () => CropPiece[];
  /** Height (m) at which sway reaches full weight. */
  swayHeight: number;
  /** Sway amplitude at full weight (m). */
  sway: number;
  /** Instance scale: the pieces are modelled in metres, then sized to read at the phone zoom (D-041). */
  scale: number;
  /** Sparkle pivot (object space) for the twinkle. */
  sparkle: [number, number, number];
  /** Night glow anchors (object space), ready keyframe only: the halo card sits at their mean. */
  glows: [number, number, number][];
}

// Design note (D-041 oblique view): screen-up = −z + y. A leaf pointing north (away) and raised reads TALL; one
// pointing south (toward the viewer) reads SHORT and face-on; east/west leaves give the width. So rosettes spread
// their width with side leaves, perked-up leaves fan to the back, and fruit sits in front where nothing hides it.

// ── shared pieces ──
const leaf7 = (len: number, w: number): Pt[] => mirrorX([[0, 0], [w, len * 0.4], [w * 0.55, len * 0.78], [0, len, 's']]);
const leafRound = (len: number, w: number): Pt[] => mirrorX([[0, 0], [w * 0.8, len * 0.25], [w, len * 0.6], [0, len]]);
/** Bean leaf: a broad heart, notched at the stalk, pointed at the tip. */
const leafHeart = (len: number, w: number): Pt[] => mirrorX([[0, len * 0.06], [w * 0.7, -len * 0.02], [w, len * 0.42], [0, len, 's']]);

/** A leaf pointing out at `yaw` (deg, 0 = toward the viewer/south, 90 = east), lifted `tilt` deg from flat. */
function leaf(outline: Pt[], yaw: number, tilt: number, at: [number, number, number], token: string, kf: number, sway = 1): CropPiece {
  const g = place(place(sheet(outline), { rot: [90 - tilt, 0, 0] }), { rot: [0, yaw, 0], pos: at });
  return { g, token, kf, sway };
}

function mound(kf: number, s = 1): CropPiece {
  const g = lathe([[0.17 * s, -0.01, 's'], [0.14 * s, 0.022 * s], [0.07 * s, 0.05 * s], [0.001, 0.058 * s]], 8);
  return { g, token: T.mound, kf, sway: 0, ink: false, crease: 0 };
}

/** A flat mark lying on the mound top (the turnip's dimple, the moonbean's crescent), facing up. */
function mark(kf: number, pts: Pt[], token: string, y: number, z = 0): CropPiece {
  return { g: place(decal(pts), { rot: [-90, 0, 0], pos: [0, y, z] }), token, kf, sway: 0, ink: false, unlit: true };
}
/** A crescent: the circle r minus a circle 0.85r offset 0.35r to +x (opening to the east). */
const crescent = (r: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= 7; i++) { const a = 0.96 + (i / 7) * (2 * Math.PI - 1.92); out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 1; i < 6; i++) { const a = 2 * Math.PI - 1.31 - (i / 6) * (2 * Math.PI - 2.62); out.push([0.35 * r + Math.cos(a) * 0.85 * r, Math.sin(a) * 0.85 * r]); }
  return out;
};

/** 4-point star glyph facing the camera (the oblique view looks down 45°). */
function sparkle(kf: number, at: [number, number, number], R = 0.1): CropPiece {
  const r = R * 0.33;
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 === 0 ? R : r;
    pts.push(i % 2 === 0 ? [Math.cos(a) * rr, Math.sin(a) * rr, 's'] : [Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return { g: place(decal(pts), { rot: [-45, 0, 0], pos: at }), token: T.sparkle, kf, sway: 0, kind: CropKind.sparkle, unlit: true };
}

// ── Turnip: low, wide, warm green. seed mound (dimple) → two round leaves → low rosette → full rosette with the
//    violet shoulder → READY: the white-to-violet bulb half out of the soil in front, leaves perked up behind ──
const TURNIP_SPARKLE: [number, number, number] = [0.2, 0.5, 0.12];

function turnipPieces(): CropPiece[] {
  const P: CropPiece[] = [];
  // 0 seed mound with a dimple and two seeds
  P.push(mound(0), mark(0, ellipsePts(0, 0, 0.04, 0.03, 6), T.dimple, 0.059), mark(0, ellipsePts(0.07, 0.03, 0.016, 0.011, 5), T.seed, 0.045));
  // 1 sprout: two round seed leaves east/west on a short stem
  P.push(mound(1, 0.85));
  P.push({ g: lathe([[0.016, 0.02], [0.011, 0.1], [0.001, 0.115]], 4), token: T.sprout, kf: 1 });
  for (const yaw of [90, -90]) P.push(leaf(leafRound(0.15, 0.07), yaw, 28, [0, 0.1, 0], T.sprout, 1));
  // 2 low rosette: wide side leaves, two to the back, one small in front
  P.push(
    leaf(leaf7(0.26, 0.075), 95, 20, [0, 0.01, 0], T.leafWarm, 2), leaf(leaf7(0.26, 0.075), -95, 20, [0, 0.01, 0], T.leafWarm, 2),
    leaf(leaf7(0.22, 0.07), 150, 32, [0, 0.01, 0], T.leafDeep, 2), leaf(leaf7(0.22, 0.07), -150, 32, [0, 0.01, 0], T.leafDeep, 2),
    leaf(leaf7(0.16, 0.06), 10, 18, [0, 0.01, 0], T.leafLight, 2),
  );
  // 3 full rosette, more upright, the violet shoulder showing in front
  P.push({ g: lathe([[0.1, -0.004, 's'], [0.085, 0.03], [0.045, 0.052], [0.001, 0.056]], 8), token: T.turnipViolet, kf: 3, sway: 0, crease: 0 });
  P.push(
    leaf(leaf7(0.3, 0.08), 100, 30, [0, 0.03, -0.02], T.leafWarm, 3), leaf(leaf7(0.3, 0.08), -100, 30, [0, 0.03, -0.02], T.leafWarm, 3),
    leaf(leaf7(0.3, 0.08), 145, 42, [0, 0.03, -0.02], T.leafDeep, 3), leaf(leaf7(0.3, 0.08), -145, 42, [0, 0.03, -0.02], T.leafDeep, 3),
    leaf(leaf7(0.26, 0.075), 180, 50, [0, 0.03, -0.02], T.leafLight, 3),
  );
  // 4 ready: the bulb half out of the soil (white below, violet shoulder), leaves perked up and fanned to the back
  const B = 0.13;
  P.push({ g: place(lathe([[0.001, -0.1, 's'], [0.07, -0.07], [B, -0.006], [B * 1.02, 0.025, 's']], 8), { pos: [0, 0.075, 0.03] }), token: T.turnipWhite, kf: 4, sway: 0.2 });
  P.push({ g: place(lathe([[B * 1.02, 0.025, 's'], [B * 0.82, 0.075], [B * 0.4, 0.105], [0.001, 0.11]], 8), { pos: [0, 0.075, 0.03] }), token: T.turnipViolet, kf: 4, sway: 0.2 });
  P.push(
    leaf(leaf7(0.32, 0.085), 110, 48, [0, 0.16, 0.0], T.leafWarm, 4), leaf(leaf7(0.32, 0.085), -110, 48, [0, 0.16, 0.0], T.leafWarm, 4),
    leaf(leaf7(0.34, 0.085), 150, 66, [0, 0.16, 0.0], T.leafDeep, 4), leaf(leaf7(0.34, 0.085), -150, 66, [0, 0.16, 0.0], T.leafDeep, 4),
    leaf(leaf7(0.36, 0.09), 180, 74, [0, 0.16, 0.0], T.leafLight, 4),
  );
  P.push(sparkle(4, TURNIP_SPARKLE));
  return P;
}

// ── Moonbean: tall, staked, cool silver-lilac. mound with a crescent + stake → a curled tendril → vine twined up
//    the stake, pods closed → full vine, pods swelling → READY: pods split, pale luminous beans (glow at night) ──
const STAKE: [number, number] = [0, -0.06];
const STAKE_H = 0.78;
const MOON_SPARKLE: [number, number, number] = [0.2, 0.86, 0.04];

function stake(kf: number): CropPiece[] {
  const g = lathe([[0.03, -0.02, 's'], [0.026, STAKE_H - 0.03, 's'], [0.001, STAKE_H + 0.02]], 4);
  place(g, { rot: [0, 45, 0], pos: [STAKE[0], 0, STAKE[1]] });
  return [{ g, token: T.stake, kf, sway: 0 }];
}

function vine(kf: number, y1: number, turns: number, seg: number): CropPiece {
  const pts: Vector3[] = [];
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = turns * Math.PI * 2 * t + 0.6;
    const r = 0.045 + 0.02 * (1 - t);
    pts.push(new Vector3(STAKE[0] + Math.sin(a) * r, 0.03 + (y1 - 0.03) * t, STAKE[1] + Math.cos(a) * r));
  }
  const g = new TubeGeometry(new CatmullRomCurve3(pts), seg, 0.014, 3, false);
  return { g, token: T.vine, kf, sway: 0.35 };
}

/** A pod hanging from the vine: a lathed spindle, tilted. `split` opens it: pale beans (glow) facing the camera. */
function pod(kf: number, at: [number, number, number], tilt: number, s: number, split: boolean): CropPiece[] {
  const g = lathe([[0.001, -0.09], [0.036, -0.005], [0.001, 0.08]], 4);
  place(g, { rot: [0, 36, tilt], scale: s, pos: at });
  // a split (ripe) pod's shell also breathes a little moonlight at night (soft glow)
  const out: CropPiece[] = [{ g, token: T.moonpod, kf, sway: 0.8, ...(split ? { kind: CropKind.softGlow } : {}) }];
  if (split) {
    const beans = place(decal(mirrorX([[0, -0.07], [0.026, -0.03], [0.024, 0.03], [0, 0.065]])), { rot: [-35, 0, tilt], scale: s, pos: [at[0], at[1], at[2] + 0.034 * s] });
    out.push({ g: beans, token: T.wonder, kf, sway: 0.8, kind: CropKind.glow, unlit: true, ink: false });
  }
  return out;
}

const MOON_PODS: { at: [number, number, number]; tilt: number }[] = [
  { at: [0.13, 0.36, 0.04], tilt: 16 }, { at: [-0.14, 0.5, 0.03], tilt: -20 }, { at: [0.12, 0.64, 0.02], tilt: 22 },
];

function moonbeanPieces(): CropPiece[] {
  const P: CropPiece[] = [];
  const S = (x: number, y: number, z: number): [number, number, number] => [STAKE[0] + x, y, STAKE[1] + z];
  // 0 seed mound (pale crescent) with its stake already in
  P.push(mound(0), ...stake(0), mark(0, crescent(0.05), T.wonder, 0.059, 0.03));
  // 1 tendril: two heart leaves low on the stake, a first curl round it
  P.push(mound(1, 0.8), ...stake(1), vine(1, 0.26, 1.0, 6));
  P.push(leaf(leafHeart(0.15, 0.08), 80, 28, S(0.03, 0.08, 0.03), T.moonleaf, 1), leaf(leafHeart(0.14, 0.075), -75, 30, S(-0.03, 0.15, 0.03), T.moonleafDeep, 1));
  // 2 vine twined up the stake, two small closed pods
  P.push(...stake(2), vine(2, 0.56, 2.0, 5));
  P.push(
    leaf(leafHeart(0.19, 0.1), 75, 26, S(0.04, 0.14, 0.03), T.moonleaf, 2), leaf(leafHeart(0.19, 0.1), -85, 28, S(-0.04, 0.27, 0.03), T.moonleafDeep, 2),
    leaf(leafHeart(0.17, 0.09), 60, 34, S(0.04, 0.42, 0.02), T.moonleaf, 2), leaf(leafHeart(0.15, 0.08), -40, 40, S(-0.02, 0.54, 0.03), T.moonleafDeep, 2),
  );
  P.push(...pod(2, MOON_PODS[0]!.at, MOON_PODS[0]!.tilt, 0.7, false), ...pod(2, MOON_PODS[1]!.at, MOON_PODS[1]!.tilt, 0.6, false));
  // 3 full vine to the stake top, pods swelling
  const fullLeaves = (kf: number) => [
    leaf(leafHeart(0.2, 0.105), 75, 24, S(0.04, 0.12, 0.03), T.moonleaf, kf), leaf(leafHeart(0.2, 0.105), -85, 26, S(-0.04, 0.26, 0.03), T.moonleafDeep, kf),
    leaf(leafHeart(0.19, 0.1), 65, 32, S(0.04, 0.44, 0.02), T.moonleaf, kf), leaf(leafHeart(0.18, 0.095), -55, 40, S(-0.03, 0.62, 0.03), T.moonleafDeep, kf),
  ];
  P.push(...stake(3), vine(3, 0.74, 2.6, 6), ...fullLeaves(3));
  for (const p of MOON_PODS) P.push(...pod(3, p.at, p.tilt, 0.95, false));
  // 4 ripe: the pods split open on pale luminous beans; sparkle above
  P.push(...stake(4), vine(4, 0.74, 2.6, 6), ...fullLeaves(4));
  for (const p of MOON_PODS) P.push(...pod(4, p.at, p.tilt, 1.15, true));
  P.push(sparkle(4, MOON_SPARKLE));
  return P;
}

export const CROP_ART: Record<CropId, CropArt> = {
  turnip: {
    id: 'turnip', keyframes: ['seed mound', 'sprout', 'leafy', 'shoulder', 'ready'], pieces: turnipPieces,
    swayHeight: 0.35, sway: 0.024, scale: 1.35, sparkle: TURNIP_SPARKLE, glows: [],
  },
  moonbean: {
    id: 'moonbean', keyframes: ['mound + stake', 'tendril', 'vine', 'swelling', 'ripe'], pieces: moonbeanPieces,
    swayHeight: 0.75, sway: 0.028, scale: 1.15, sparkle: MOON_SPARKLE,
    glows: MOON_PODS.map((p) => [p.at[0], p.at[1], p.at[2] + 0.05] as [number, number, number]),
  },
};

/** Data stage names (src/data/crops.ts) that have their own keyframe (GAME_DESIGN §6 non-colour cues). */
const NAMED_KEYFRAMES: Record<CropId, Record<string, number>> = {
  // seed mound → two round leaves → (leafy, shoulder: for longer stage lists) → bulb half out
  turnip: { seed: 0, sprout: 1, ripe: 4 },
  // mound + stake → one curled tendril → vine twined on the stake, pods closed → pods split (tallest)
  moonbean: { seed: 0, sprout: 1, vine: 2, ripe: 4 },
};

/**
 * Data stage → keyframe. A stage whose data name has a keyframe uses it (so "sprout" always shows the two-leaf
 * sprout); otherwise (ART_DIRECTION §7) stage i maps to the keyframe nearest i/(n−1), middle keys dropping first.
 * The last stage is always the ready keyframe.
 */
export function keyframeFor(crop: CropId, stage: number, stageCount: number, stageName?: string): number {
  const k = CROP_ART[crop].keyframes.length;
  if (stageCount <= 1) return k - 1;
  const s = Math.max(0, Math.min(stageCount - 1, stage));
  if (s === stageCount - 1) return k - 1;
  const named = stageName !== undefined ? NAMED_KEYFRAMES[crop][stageName] : undefined;
  if (named !== undefined) return named;
  return Math.round((s / (stageCount - 1)) * (k - 1));
}
