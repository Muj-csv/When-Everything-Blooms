/**
 * Keyframe clips in code. Character-agnostic: tracks address bones by name, and every character
 * shares the same skeleton layout, so one set of clips serves the whole cast (one AnimationClip
 * object each, shared across mixers).
 */
import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import type { BoneName } from './expressions';
import { ANIM } from './timings';

type Rot = [number, number, number];
const D2R = Math.PI / 180;
const TAU = Math.PI * 2;
const q = new Quaternion();
const e = new Euler();

function qTrack(bone: BoneName, times: number[], rots: Rot[]): QuaternionKeyframeTrack {
  const values: number[] = [];
  for (const r of rots) {
    q.setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'XYZ'));
    values.push(q.x, q.y, q.z, q.w);
  }
  return new QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
}

/** Sample a periodic rotation function at n+1 points over [0, dur] (last = first, seamless loop). */
function loopRot(bone: BoneName, dur: number, n: number, fn: (p: number) => Rot): QuaternionKeyframeTrack {
  const times: number[] = [];
  const rots: Rot[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    times.push(t * dur);
    rots.push(fn(i === n ? 0 : t * TAU));
  }
  return qTrack(bone, times, rots);
}

function loopBob(dur: number, n: number, fn: (p: number) => number): VectorKeyframeTrack {
  const times: number[] = [];
  const v: number[] = [];
  for (let i = 0; i <= n; i++) {
    times.push((i / n) * dur);
    v.push(0, fn(i === n ? 0 : (i / n) * TAU), 0);
  }
  return new VectorKeyframeTrack('root.position', times, v);
}

const s = Math.sin;
const c = Math.cos;

function idle(): AnimationClip {
  const d = ANIM.idle.durationMs / 1000;
  const n = 12;
  return new AnimationClip('idle', d, [
    loopBob(d, n, (p) => 0.006 * (0.5 - 0.5 * c(p))),
    loopRot('spine', d, n, (p) => [1.6 * s(p), 0, 0]),
    loopRot('head', d, n, (p) => [-1.2 * s(p + 0.6), 0, 1.4 * s(p + 1.1)]),
    loopRot('armL', d, n, (p) => [1.2 * s(p + 0.4), 0, 4 + 1.6 * s(p)]),
    loopRot('armR', d, n, (p) => [1.2 * s(p + 0.4), 0, -4 - 1.6 * s(p)]),
    loopRot('legL', d, n, () => [0, 0, 0]),
    loopRot('legR', d, n, () => [0, 0, 0]),
    loopRot('hips', d, n, () => [0, 0, 0]),
  ]);
}

function walk(): AnimationClip {
  const w = ANIM.walk;
  const d = w.durationMs / 1000;
  const n = 12;
  return new AnimationClip('walk', d, [
    loopBob(d, n, (p) => w.bob * (0.5 + 0.5 * c(2 * p))),
    loopRot('legL', d, n, (p) => [-w.strideDeg * s(p), 0, 0]),
    loopRot('legR', d, n, (p) => [w.strideDeg * s(p), 0, 0]),
    loopRot('armL', d, n, (p) => [w.armSwingDeg * s(p), 0, 7]),
    loopRot('armR', d, n, (p) => [-w.armSwingDeg * s(p), 0, -7]),
    loopRot('hips', d, n, (p) => [0, 7 * s(p), 3 * s(p)]),
    loopRot('spine', d, n, (p) => [6, -6 * s(p), -2 * s(p)]),
    loopRot('head', d, n, (p) => [-4 + 2 * c(2 * p), 0, 1.5 * s(p)]),
  ]);
}

type Pose = Partial<Record<BoneName, Rot>> & { y?: number };
const POSE_BONES: BoneName[] = ['hips', 'spine', 'head', 'armL', 'armR', 'legL', 'legR'];
type Ease = (q: number) => number;
const easeInOut: Ease = (q) => 0.5 - 0.5 * Math.cos(q * Math.PI);
const easeIn: Ease = (q) => q ** 2.4; // accelerating into the hit
const easeOut: Ease = (q) => 1 - (1 - q) ** 3;
/** Ease-out with a small overshoot (ease.pop-like): the release lands past the pose, then settles. */
const easeOutBack: Ease = (q) => { const k = 1.6; return 1 + (k + 1) * (q - 1) ** 3 + k * (q - 1) ** 2; };

interface Seg { to: Pose; ms: number; ease: Ease }
/**
 * Bake a key-pose sequence into dense tracks (one sample per 1/60 s plus every key), so each
 * segment keeps its own easing (anticipation slow-in, strike ease-in, release overshoot, settle).
 * `extra(tMs)` adds a per-sample offset (breathing while the ring fills).
 */
function bake(name: string, from: Pose, segs: Seg[], extra?: (tMs: number) => Pose): AnimationClip {
  const keys: { t: number; pose: Pose }[] = [{ t: 0, pose: from }];
  let t0 = 0;
  let prev = from;
  for (const sg of segs) {
    const n = Math.max(2, Math.ceil(sg.ms / (1000 / 60)));
    for (let i = 1; i <= n; i++) {
      const q = sg.ease(i / n);
      const pose: Pose = { y: (prev.y ?? 0) + ((sg.to.y ?? 0) - (prev.y ?? 0)) * q };
      for (const b of POSE_BONES) {
        const a = prev[b] ?? [0, 0, 0];
        const z = sg.to[b] ?? [0, 0, 0];
        pose[b] = [a[0] + (z[0] - a[0]) * q, a[1] + (z[1] - a[1]) * q, a[2] + (z[2] - a[2]) * q];
      }
      keys.push({ t: t0 + (sg.ms * i) / n, pose });
    }
    t0 += sg.ms;
    prev = sg.to;
  }
  const times = keys.map((k) => k.t / 1000);
  const tracks = POSE_BONES.map((b) => qTrack(b, times, keys.map((k) => {
    const r = k.pose[b] ?? [0, 0, 0];
    const e2 = extra?.(k.t)[b];
    return e2 ? [r[0] + e2[0], r[1] + e2[1], r[2] + e2[2]] as Rot : r;
  })));
  const ys: number[] = [];
  for (const k of keys) ys.push(0, (k.pose.y ?? 0) + (extra?.(k.t).y ?? 0), 0);
  return new AnimationClip(name, t0 / 1000, [new VectorKeyframeTrack('root.position', times, ys), ...tracks]);
}

const REST: Pose = { armL: [0, 0, 4], armR: [0, 0, -4], y: 0 };

/**
 * Hoe swing: anticipation (crouch + wind the hoe up behind the head, slow-in) → release (accelerating
 * strike; the blade lands at impact = the tile change) → overshoot past the impact pose → settle.
 */
function swing(): AnimationClip {
  const s = ANIM.swing;
  const wind: Pose = { armR: [-196, 0, -8], armL: [-190, 0, -12], spine: [-14, 14, 0], head: [-10, 0, 0], legL: [-14, 0, 0], legR: [10, 0, 0], hips: [0, 6, 0], y: -0.014 };
  const impact: Pose = { armR: [-40, 0, -4], armL: [-46, 0, -12], spine: [20, -5, 0], head: [9, 0, 0], legL: [-10, 0, 0], legR: [8, 0, 0], hips: [0, -3, 0], y: -0.02 };
  const follow: Pose = { armR: [-26, 0, -4], armL: [-32, 0, -10], spine: [25, -7, 0], head: [12, 0, 0], legL: [-8, 0, 0], legR: [6, 0, 0], hips: [0, -4, 0], y: -0.026 };
  return bake('swing', REST, [
    { to: wind, ms: s.anticipationMs, ease: easeInOut },
    { to: impact, ms: s.strikeMs, ease: easeIn },
    { to: follow, ms: s.overshootMs, ease: easeOut },
    { to: REST, ms: s.recoverMs - s.overshootMs, ease: easeOut },
  ]);
}

/**
 * "Hold to let go": gather (anticipation: hands draw in to the chest, small dip, eyes on the jar) →
 * hold while the HoldRing fills (breathing, the lean builds) → release (arms open up and out, chin
 * lifts, rise onto the toes, overshooting) → settle into an open, lighter stance.
 */
function letGo(): AnimationClip {
  const g = ANIM.letGo;
  const gather: Pose = { armL: [-62, 0, -30], armR: [-62, 0, 30], spine: [8, 0, 0], head: [16, 0, 0], y: -0.012 };
  const held: Pose = { armL: [-78, 0, -24], armR: [-78, 0, 24], spine: [12, 0, 0], head: [19, 0, 0], y: -0.016 };
  const release: Pose = { armL: [-128, 0, 34], armR: [-128, 0, -34], spine: [-10, 0, 0], head: [-18, 0, 0], y: 0.014 };
  const open: Pose = { armL: [-26, 0, 14], armR: [-26, 0, -14], spine: [-3, 0, 0], head: [-6, 0, 0], y: 0 };
  const breathe = (tMs: number): Pose => {
    if (tMs < g.gatherMs || tMs > g.gatherMs + g.holdRingMs) return {};
    const p = Math.sin(((tMs - g.gatherMs) / g.holdRingMs) * Math.PI * 2);
    return { armL: [2.5 * p, 0, 0], armR: [2.5 * p, 0, 0], spine: [1.2 * p, 0, 0], y: 0.003 * p };
  };
  return bake('letGo', REST, [
    { to: gather, ms: g.gatherMs, ease: easeInOut },
    { to: held, ms: g.holdRingMs, ease: easeInOut },
    { to: release, ms: g.releaseMs, ease: easeOutBack },
    { to: open, ms: g.settleMs, ease: easeOut },
  ], breathe);
}

export type ClipName = 'idle' | 'walk' | 'swing' | 'letGo';
export const CLIP_NAMES: ClipName[] = ['idle', 'walk', 'swing', 'letGo'];

let clips: Record<ClipName, AnimationClip> | null = null;
export function getClips(): Record<ClipName, AnimationClip> {
  clips ??= { idle: idle(), walk: walk(), swing: swing(), letGo: letGo() };
  return clips;
}
