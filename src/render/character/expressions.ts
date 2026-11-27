/**
 * Expression set (ruling C6, ART_DIRECTION §6): eye-shape swaps, posture poses, head tilt.
 * Eyes are swapped by scaling eye-variant bones (children of the head bone) between 1 and ~0,
 * so a swap is free: no new draw, no new material, no geometry rebuild.
 * Postures are bone offsets (degrees / metres) layered on top of whatever clip is playing.
 */

export const BONES = [
  'root', 'hips', 'spine', 'head', 'armL', 'armR', 'legL', 'legR', 'prop',
  /** v2: the one secondary-motion piece per character (scarf tail, bun, coat tails, veil, apron). */
  'sway',
  'eyeOpen', 'eyeClosed', 'eyeHappy', 'eyeWide', 'eyeWet',
] as const;
export type BoneName = (typeof BONES)[number];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>;

export const EYES = ['open', 'closed', 'happy', 'wide', 'wet'] as const;
export type EyeState = (typeof EYES)[number];

/** Which eye-variant bone is visible per state. Each variant carries its own brows. Wet = open eyes with a doubled highlight, lower-lid sheen, tear and sad brows. */
export const EYE_BONES: Record<EyeState, BoneName[]> = {
  open: ['eyeOpen'],
  closed: ['eyeClosed'],
  happy: ['eyeHappy'],
  wide: ['eyeWide'],
  wet: ['eyeWet'],
};

export interface BoneOffset { rot?: [number, number, number]; pos?: [number, number, number] }
export type PoseOffset = Partial<Record<BoneName, BoneOffset>>;

/**
 * Task C6 names three postures: neutral, slumped, lifted. ART_DIRECTION §6 also stages a "lean-in"
 * for Moments; it is kept as a fourth row because the staging test needs it.
 * Signs: +X on spine/head = forward/down; armL +Z / armR −Z = outward.
 */
export const POSTURES = {
  neutral: {},
  slumped: {
    spine: { rot: [13, 0, 0] }, head: { rot: [12, 0, 0] },
    armL: { rot: [6, 0, -5] }, armR: { rot: [6, 0, 5] }, root: { pos: [0, -0.015, 0] },
  },
  lifted: {
    spine: { rot: [-7, 0, 0] }, head: { rot: [-14, 0, 0] },
    armL: { rot: [-4, 0, 12] }, armR: { rot: [-4, 0, -12] }, root: { pos: [0, 0.012, 0] },
  },
  leanIn: {
    spine: { rot: [11, 0, 0] }, head: { rot: [2, 0, 0] },
    armL: { rot: [-10, 0, -3] }, armR: { rot: [-16, 0, 6] },
  },
} satisfies Record<string, PoseOffset>;
export type Posture = keyof typeof POSTURES;
export const POSTURE_NAMES = Object.keys(POSTURES) as Posture[];

/** Head roll limits, degrees (ART_DIRECTION §6: ±12°). */
export const TILT_MAX = 12;

/**
 * The game camera looks down 40°, so a level head shows mostly hair. Every character carries a
 * small chin-up offset so the face plane turns toward the lens (a staging cheat, not a posture).
 */
export const FACE_CAMERA: PoseOffset = { head: { rot: [-8, 0, 0] } };
