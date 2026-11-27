/**
 * ChibiActor: the ActorView candidate (ARCHITECTURE §16). SkinnedMesh + AnimationMixer + an
 * expression layer (eyes, posture, head tilt) applied after the mixer each frame.
 * The sim would only ever hand it {pos, facing, action, actionStartTick}.
 */
import {
  AnimationMixer, type AnimationAction, Bone, Euler, Group, LoopOnce, LoopRepeat, type Material, Quaternion,
  Skeleton, SkinnedMesh, Vector3,
} from 'three';
import { type ClipName, getClips } from './clips';
import type { CharacterDef } from './defs';
import {
  B, BONES, type BoneName, EYE_BONES, FACE_CAMERA, type EyeState, POSTURE_NAMES, POSTURES, type PoseOffset, type Posture, TILT_MAX,
} from './expressions';
import { buildCharacter, PARENT, type BuiltCharacter } from './kit';
import { ANIM, swingTotalMs } from './timings';

const D2R = Math.PI / 180;
const HIDDEN = 1e-4;
const EYE_VARIANTS: BoneName[] = ['eyeOpen', 'eyeClosed', 'eyeHappy', 'eyeWide', 'eyeWet'];

export class ChibiActor {
  readonly root = new Group();
  readonly mesh: SkinnedMesh;
  readonly bones: Bone[];
  readonly built: BuiltCharacter;
  readonly mixer: AnimationMixer;
  private actions = new Map<ClipName, AnimationAction>();
  private current: ClipName | null = null;
  private eyes: EyeState = 'open';
  private postureTarget: Posture = 'neutral';
  private postureW: Record<Posture, number>;
  private tiltTarget = 0;
  private tilt = 0;
  private animQ: Quaternion[];
  private animP: Vector3[];
  private blinkIn: number;
  private blinkLeft = 0;
  /** Freeze mode: no blinking, deterministic poses (screenshots). */
  frozen = false;

  constructor(readonly def: CharacterDef, material: Material, seed = 0) {
    this.built = buildCharacter(def);
    this.root.name = `actor:${def.id}`;
    this.bones = BONES.map((n) => {
      const b = new Bone();
      b.name = n;
      return b;
    });
    BONES.forEach((n, i) => {
      const p = PARENT[n];
      const world = this.built.bonePos[i]!;
      const bone = this.bones[i]!;
      if (p) {
        bone.position.copy(world).sub(this.built.bonePos[B[p]]!);
        this.bones[B[p]]!.add(bone);
      } else bone.position.copy(world);
    });
    this.animQ = this.bones.map(() => new Quaternion());
    this.animP = this.bones.map((b) => b.position.clone());
    this.mesh = new SkinnedMesh(this.built.geometry, material);
    this.mesh.name = `chibi:${def.id}`;
    this.mesh.add(this.bones[0]!);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new Skeleton(this.bones));
    this.root.add(this.mesh);
    this.mixer = new AnimationMixer(this.root);
    const clips = getClips();
    for (const [name, clip] of Object.entries(clips) as [ClipName, (typeof clips)[ClipName]][]) {
      const a = this.mixer.clipAction(clip);
      if (name === 'swing') {
        a.setLoop(LoopOnce, 1);
        a.clampWhenFinished = true;
      } else a.setLoop(LoopRepeat, Infinity);
      this.actions.set(name, a);
    }
    this.postureW = Object.fromEntries(POSTURE_NAMES.map((p) => [p, p === 'neutral' ? 1 : 0])) as Record<Posture, number>;
    this.blinkIn = 1.4 + ((seed * 0.618) % 1) * 2.6;
    this.setEyes('open');
    this.setPropVisible(!def.propOnlyInAction);
    this.play('idle', 0);
  }

  play(name: ClipName, fadeS: number = ANIM.crossFadeMs / 1000): void {
    if (name === this.current && name !== 'swing') return;
    const next = this.actions.get(name)!;
    const prev = this.current ? this.actions.get(this.current) : undefined;
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next && fadeS > 0) prev.crossFadeTo(next, fadeS, false);
    else if (prev && prev !== next) prev.stop();
    this.current = name;
    if (this.def.propOnlyInAction) this.setPropVisible(name === 'swing');
  }

  get clip(): ClipName | null { return this.current; }

  /** Jump the current clip to a time (seconds) and settle all eases: for stills and tests. */
  pose(t: number): void {
    this.frozen = true;
    for (const [n, a] of this.actions) {
      if (n === this.current) {
        a.reset().play();
        a.time = t;
        a.setEffectiveWeight(1);
      } else a.stop();
    }
    for (const p of POSTURE_NAMES) this.postureW[p] = p === this.postureTarget ? 1 : 0;
    this.tilt = this.tiltTarget;
    this.update(0);
  }

  setEyes(state: EyeState): void {
    this.eyes = state;
    this.showEyes(state);
  }
  get eyeState(): EyeState { return this.eyes; }

  setPosture(p: Posture): void { this.postureTarget = p; }
  setTilt(deg: number): void { this.tiltTarget = Math.max(-TILT_MAX, Math.min(TILT_MAX, deg)); }

  setPropVisible(v: boolean): void { this.bones[B.prop]!.scale.setScalar(v ? 1 : HIDDEN); }

  private showEyes(state: EyeState): void {
    const on = EYE_BONES[state];
    for (const n of EYE_VARIANTS) this.bones[B[n]]!.scale.setScalar(on.includes(n) ? 1 : HIDDEN);
  }

  update(dt: number): void {
    // Restore last frame's *animated* pose (without expression offsets) before the mixer runs.
    // three's PropertyMixer only writes a bone when its value changed, so resetting to rest would
    // lose held/frozen poses, and not resetting would accumulate offsets.
    for (let i = 0; i < B.prop; i++) {
      const b = this.bones[i]!;
      b.quaternion.copy(this.animQ[i]!);
      b.position.copy(this.animP[i]!);
    }
    this.mixer.update(dt);
    for (let i = 0; i < B.prop; i++) {
      this.animQ[i]!.copy(this.bones[i]!.quaternion);
      this.animP[i]!.copy(this.bones[i]!.position);
    }
    if (this.current === 'swing' && this.actions.get('swing')!.time >= swingTotalMs / 1000 - 1e-3 && !this.frozen) this.play('idle');

    // eases (critically-damped style follow; ~300 ms to settle)
    const k = dt > 0 ? 1 - Math.exp(-dt * (1000 / ANIM.postureEaseMs) * 3) : 0;
    for (const p of POSTURE_NAMES) {
      const target = p === this.postureTarget ? 1 : 0;
      this.postureW[p] += (target - this.postureW[p]) * k;
    }
    this.tilt += (this.tiltTarget - this.tilt) * k;

    // blink
    if (!this.frozen && this.eyes === 'open' && dt > 0) {
      if (this.blinkLeft > 0) {
        this.blinkLeft -= dt;
        if (this.blinkLeft <= 0) this.showEyes('open');
      } else if ((this.blinkIn -= dt) <= 0) {
        this.showEyes('closed');
        this.blinkLeft = ANIM.blink.closedMs / 1000;
        this.blinkIn = (ANIM.blink.minGapMs + (ANIM.blink.maxGapMs - ANIM.blink.minGapMs) * ((this.mixer.time * 7.31) % 1)) / 1000;
      }
    }

    // expression layer: stance + weighted postures + tilt, post-multiplied in each bone's local frame
    this.applyOffset(FACE_CAMERA, 1);
    this.applyOffset(this.def.stance, 1);
    for (const p of POSTURE_NAMES) if (this.postureW[p] > 1e-3) this.applyOffset(POSTURES[p] as PoseOffset, this.postureW[p]);
    if (Math.abs(this.tilt) > 1e-3) this.applyOffset({ head: { rot: [0, 0, this.tilt] } }, 1);
  }

  private static qe = new Euler();
  private static qq = new Quaternion();
  private applyOffset(o: PoseOffset, w: number): void {
    for (const k in o) {
      const off = o[k as BoneName]!;
      const bone = this.bones[B[k as BoneName]]!;
      if (off.rot) {
        ChibiActor.qe.set(off.rot[0] * D2R * w, off.rot[1] * D2R * w, off.rot[2] * D2R * w, 'XYZ');
        bone.quaternion.multiply(ChibiActor.qq.setFromEuler(ChibiActor.qe));
      }
      if (off.pos) bone.position.add(new Vector3(off.pos[0] * w, off.pos[1] * w, off.pos[2] * w));
    }
  }
}
