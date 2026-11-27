/**
 * Keyframe clips in code. Character-agnostic: tracks address bones by name, and every character
 * shares the same skeleton layout, so one set of clips serves the whole cast (one AnimationClip
 * object each, shared across mixers).
 */
import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import type { BoneName } from './expressions';
import { ANIM, swingImpactMs, swingTotalMs } from './timings';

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

function swing(): AnimationClip {
  const a = ANIM.swing.anticipationMs / 1000;
  const hit = swingImpactMs / 1000;
  const end = swingTotalMs / 1000;
  const t = [0, a * 0.5, a, a + (hit - a) * 0.5, hit, hit + (end - hit) * 0.35, end];
  const arm = (x: number, z: number): Rot => [x, 0, z];
  return new AnimationClip('swing', end, [
    new VectorKeyframeTrack('root.position', [0, a, hit, end], [0, 0, 0, 0, 0.018, 0, 0, -0.022, 0, 0, 0, 0]),
    qTrack('armR', t, [arm(0, -4), arm(-100, -6), arm(-192, -8), arm(-125, -6), arm(-42, -4), arm(-34, -4), arm(0, -4)]),
    qTrack('armL', t, [arm(0, 4), arm(-100, -6), arm(-192, -10), arm(-125, -8), arm(-46, -12), arm(-36, -8), arm(0, 4)]),
    qTrack('spine', t, [[0, 0, 0], [-6, 8, 0], [-12, 12, 0], [2, 4, 0], [18, -4, 0], [14, -2, 0], [0, 0, 0]]),
    qTrack('head', t, [[0, 0, 0], [-6, 0, 0], [-10, 0, 0], [0, 0, 0], [8, 0, 0], [6, 0, 0], [0, 0, 0]]),
    qTrack('legL', [0, a, end], [[0, 0, 0], [-12, 0, 0], [0, 0, 0]]),
    qTrack('legR', [0, a, end], [[0, 0, 0], [8, 0, 0], [0, 0, 0]]),
    qTrack('hips', [0, end], [[0, 0, 0], [0, 0, 0]]),
  ]);
}

/** "Hold to let go": arms cup forward at chest height, gaze on the hands, slow breath. */
function letGo(): AnimationClip {
  const d = ANIM.letGo.durationMs / 1000;
  const n = 12;
  return new AnimationClip('letGo', d, [
    loopBob(d, n, (p) => 0.005 * (0.5 - 0.5 * c(p))),
    loopRot('armL', d, n, (p) => [-74 + 3 * s(p), 0, -24]),
    loopRot('armR', d, n, (p) => [-74 + 3 * s(p), 0, 24]),
    loopRot('spine', d, n, (p) => [5 + 1.5 * s(p), 0, 0]),
    loopRot('head', d, n, (p) => [14 + 1 * s(p + 0.5), 0, 0]),
    loopRot('legL', d, n, () => [0, 0, 0]),
    loopRot('legR', d, n, () => [0, 0, 0]),
    loopRot('hips', d, n, () => [0, 0, 0]),
  ]);
}

export type ClipName = 'idle' | 'walk' | 'swing' | 'letGo';
export const CLIP_NAMES: ClipName[] = ['idle', 'walk', 'swing', 'letGo'];

let clips: Record<ClipName, AnimationClip> | null = null;
export function getClips(): Record<ClipName, AnimationClip> {
  clips ??= { idle: idle(), walk: walk(), swing: swing(), letGo: letGo() };
  return clips;
}
