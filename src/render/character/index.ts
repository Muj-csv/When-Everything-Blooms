/** Character kit v2: public surface for render/actors (and the lab). */
export { ChibiActor, type ActorMaterials } from './ChibiActor';
export { CHARACTERS, LINEUP, type CharacterDef } from './defs';
export { EYES, POSTURE_NAMES, POSTURES, TILT_MAX, type EyeState, type Posture } from './expressions';
export { CLIP_NAMES, getClips, type ClipName } from './clips';
export {
  ANIM, gaitLift, LETGO_TICKS, letGoReleaseMs, letGoTotalMs, POSE_KEYS, SECONDARY, SWING_TICKS, swingImpactMs, swingTotalMs, walkCycleHz,
} from './timings';
export { buildCharacter, faceTriangleShare, hiddenEyeTriangles } from './kit';
