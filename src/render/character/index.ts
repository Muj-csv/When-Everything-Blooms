/** S2 character kit: public surface for render/actors (and the lab). */
export { ChibiActor } from './ChibiActor';
export { CHARACTERS, LINEUP, type CharacterDef } from './defs';
export { EYES, POSTURE_NAMES, POSTURES, TILT_MAX, type EyeState, type Posture } from './expressions';
export { CLIP_NAMES, getClips, type ClipName } from './clips';
export { ANIM, SWING_TICKS, swingImpactMs, swingTotalMs } from './timings';
export { buildCharacter, faceTriangleShare } from './kit';
