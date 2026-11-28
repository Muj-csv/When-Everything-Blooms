/**
 * ChibiActor: the ActorView candidate (ARCHITECTURE §16). SkinnedMesh + ink hull + AnimationMixer +
 * an expression layer (eyes, posture, head tilt) and the v2 motion layer (D-038):
 *  - poses on twos: bones update at ANIM.poseHz, counted from each action's start and always landing
 *    on the action's key frames (wind-up end, impact, release); the root transform the game sets and
 *    the camera stay smooth;
 *  - one secondary motion (SECONDARY table) on the `sway` bone: idle sway + stride-locked lag + a
 *    damped kick on impacts, releases and landings;
 *  - volume-preserving squash on walk contacts, the hoe impact and landings (stretch on the let-go
 *    release).
 * The sim would only ever hand it {pos, facing, action, actionStartTick}.
 */
import {
  AnimationMixer, type AnimationAction, Bone, Euler, Group, LoopOnce, LoopRepeat, type Material, Object3D, Quaternion,
  type ShaderMaterial, Skeleton, SkinnedMesh, Vector3,
} from 'three';
import { createInkHalo } from '../materials/IslaMaterial';
import type { RampAtlas } from '../materials/ramps';
import { type ClipName, getClips } from './clips';
import type { CharacterDef } from './defs';
import {
  B, BONES, type BoneName, EYE_BONES, FACE_CAMERA, type EyeState, POSTURE_NAMES, POSTURES, type PoseOffset, type Posture, TILT_MAX,
} from './expressions';
import { buildCharacter, type BuiltCharacter } from './kit';
import { ANIM, gaitLift, letGoReleaseMs, walkCycleHz, POSE_KEYS, SECONDARY, type SecondarySpec, swingImpactMs, swingTotalMs, letGoTotalMs } from './timings';

const D2R = Math.PI / 180;
const HIDDEN = 1e-4;
const EYE_VARIANTS: BoneName[] = ['eyeOpen', 'eyeClosed', 'eyeHappy', 'eyeWide', 'eyeWet'];
const ANIMATED = B.prop; // bones [0, prop) are driven by clips; prop/sway/eyes are set by code

export interface ActorMaterials { body: Material; ink?: Material | null; atlas: RampAtlas }

export class ChibiActor {
  readonly root = new Group();
  readonly mesh: SkinnedMesh;
  readonly ink: SkinnedMesh | null;
  /** Light halo hull behind the ink (def.halo and an ink material); null otherwise. */
  readonly halo: SkinnedMesh | null;
  readonly bones: Bone[];
  readonly built: BuiltCharacter;
  readonly mixer: AnimationMixer;
  readonly secondary: SecondarySpec;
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
  private readonly phase: number;
  /** Posed time (s) since construction, and since the current action started (real and shown). */
  private t = 0;
  private actionT = 0;
  private shownT = 0;
  /** Squash and sway kicks: start time (posed clock) and amplitude. */
  private squashKick = { at: -1e9, amp: 0 };
  private swayKick = { at: -1e9, amp: 0 };
  /**
   * Ground speed (m/s) driving the walk cadence, stride lift and pose rate. Estimated from the root's
   * movement between updates; setSpeed() overrides it (the sim's own velocity is better when known).
   */
  private speed = 0;
  private speedSet = false;
  private lastPos = new Vector3();
  private havePos = false;
  /** Freeze mode: no blinking, deterministic poses (screenshots). */
  frozen = false;
  /** Poses per second for bones (0 = smooth). Defaults to the table's on-twos rate. */
  poseHz: number = ANIM.poseHz;

  constructor(readonly def: CharacterDef, mats: ActorMaterials, seed = 0) {
    this.built = buildCharacter(def, mats.atlas);
    this.secondary = SECONDARY[def.id] ?? SECONDARY.player!;
    this.root.name = `actor:${def.id}`;
    this.bones = BONES.map((n) => {
      const b = new Bone();
      b.name = n;
      return b;
    });
    BONES.forEach((n, i) => {
      const p = this.built.parents[n];
      const world = this.built.bonePos[i]!;
      const bone = this.bones[i]!;
      if (p) {
        bone.position.copy(world).sub(this.built.bonePos[B[p]]!);
        this.bones[B[p]]!.add(bone);
      } else bone.position.copy(world);
    });
    this.animQ = this.bones.map(() => new Quaternion());
    this.animP = this.bones.map((b) => b.position.clone());
    this.mesh = new SkinnedMesh(this.built.geometry, mats.body);
    this.mesh.name = `chibi:${def.id}`;
    this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[0]!);
    this.mesh.updateMatrixWorld(true);
    const skeleton = new Skeleton(this.bones);
    this.mesh.bind(skeleton);
    this.root.add(this.mesh);
    this.halo = null;
    if (mats.ink) {
      this.ink = new SkinnedMesh(this.built.geometry, mats.ink);
      this.ink.name = `chibi-ink:${def.id}`;
      this.ink.frustumCulled = false;
      this.ink.bind(skeleton, this.mesh.bindMatrix);
      this.root.add(this.ink);
      if (def.halo) {
        this.halo = new SkinnedMesh(this.built.geometry, createInkHalo(mats.ink as ShaderMaterial));
        this.halo.name = `chibi-halo:${def.id}`;
        this.halo.frustumCulled = false;
        this.halo.bind(skeleton, this.mesh.bindMatrix);
        this.root.add(this.halo);
      }
    } else this.ink = null;
    this.mixer = new AnimationMixer(this.root);
    const clips = getClips();
    for (const [name, clip] of Object.entries(clips) as [ClipName, (typeof clips)[ClipName]][]) {
      const a = this.mixer.clipAction(clip);
      if (name === 'swing' || name === 'letGo') {
        a.setLoop(LoopOnce, 1);
        a.clampWhenFinished = true;
      } else a.setLoop(LoopRepeat, Infinity);
      this.actions.set(name, a);
    }
    this.postureW = Object.fromEntries(POSTURE_NAMES.map((p) => [p, p === 'neutral' ? 1 : 0])) as Record<Posture, number>;
    this.phase = ((seed * 0.618) % 1) * Math.PI * 2;
    this.blinkIn = 1.4 + ((seed * 0.618) % 1) * 2.6;
    this.setEyes('open');
    this.setPropVisible(!def.propOnlyInAction);
    this.play('idle', 0);
  }

  play(name: ClipName, fadeS: number = ANIM.crossFadeMs / 1000): void {
    if (name === this.current && name !== 'swing' && name !== 'letGo') return;
    const next = this.actions.get(name)!;
    const prev = this.current ? this.actions.get(this.current) : undefined;
    const wasWalking = this.current === 'walk';
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next && fadeS > 0) prev.crossFadeTo(next, fadeS, false);
    else if (prev && prev !== next) prev.stop();
    this.current = name;
    this.actionT = 0;
    this.shownT = 0;
    if (this.def.propOnlyInAction) this.setPropVisible(name === 'swing');
    if (wasWalking && name === 'idle') this.land(0.5); // settling stop
    if (this.poseHz > 0 && !this.frozen) this.applyPose(0); // the first pose of an action shows at once
  }

  get clip(): ClipName | null { return this.current; }

  /** Ground speed in m/s (tiles/s). Sets the walk cadence, stride lift and pose rate (timings.ts walkCycleHz). */
  setSpeed(mps: number): void {
    this.speed = Math.max(0, mps);
    this.speedSet = true;
  }
  get groundSpeed(): number { return this.speed; }

  /** A landing (step down, hop, arrival): small squash + secondary kick. strength 1 = ANIM.squash.land. */
  land(strength = 1): void {
    this.squashKick = { at: this.t, amp: ANIM.squash.land * strength };
    this.swayKick = { at: this.t, amp: strength };
  }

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
    this.actionT = t;
    this.shownT = t;
    this.squashKick = { at: -1e9, amp: 0 };
    this.swayKick = { at: -1e9, amp: 0 };
    this.t = 0;
    this.applyKeyEvents(0, t);
    this.t = t;
    this.applyPose(0);
  }

  setEyes(state: EyeState): void {
    this.eyes = state;
    this.showEyes(state);
  }
  get eyeState(): EyeState { return this.eyes; }

  setPosture(p: Posture): void { this.postureTarget = p; }
  setTilt(deg: number): void { this.tiltTarget = Math.max(-TILT_MAX, Math.min(TILT_MAX, deg)); }

  setPropVisible(v: boolean): void { this.bones[B.prop]!.scale.setScalar(v ? 1 : HIDDEN); }

  /** An Object3D riding a named socket (e.g. Corwin's lantern hook) for attaching pack models. */
  socket(name: string): Object3D | null {
    const s = this.built.sockets[name];
    if (!s) return null;
    const o = new Object3D();
    o.position.copy(s.pos).sub(this.built.bonePos[B[s.bone]]!);
    // bone-local = model-space offset, since bind poses carry no rotation
    this.bones[B[s.bone]]!.add(o);
    return o;
  }

  private showEyes(state: EyeState): void {
    const on = EYE_BONES[state];
    for (const n of EYE_VARIANTS) this.bones[B[n]]!.scale.setScalar(on.includes(n) ? 1 : HIDDEN);
  }

  /** Advance real time; bones re-pose only on the twos grid (and on action keys). */
  update(dt: number): void {
    if (dt > 0) {
      const p = this.root.position;
      if (this.havePos && !this.speedSet) {
        const v = Math.hypot(p.x - this.lastPos.x, p.z - this.lastPos.z) / dt;
        if (v < 12) this.speed += (v - this.speed) * (1 - Math.exp(-dt * 14)); // ignore teleports; ~70 ms smoothing
      }
      this.lastPos.copy(p);
      this.havePos = true;
      this.speedSet = false;
    }
    if (this.poseHz <= 0 || dt === 0) {
      this.applyKeyEvents(this.actionT, this.actionT + dt);
      this.actionT += dt;
      this.shownT = this.actionT;
      this.applyPose(dt);
      return;
    }
    this.actionT += dt;
    // walking: six poses per stride cycle at the speed-mapped cadence (contacts, passes and lifts stay even)
    const step = this.current === 'walk' ? 1 / Math.max(this.poseHz, 6 * walkCycleHz(this.speed)) : 1 / this.poseHz;
    const keys = (POSE_KEYS[this.current ?? ''] ?? []).map((k) => k / 1000);
    for (let guard = 0; guard < 8; guard++) {
      let next = this.shownT + step;
      // a key inside the next step (or just after it) replaces that grid pose, so keys never show late
      for (const k of keys) if (k > this.shownT + 1e-6 && k < next + step * 0.5) { next = k; break; }
      if (this.actionT + 1e-9 < next) break;
      const d = next - this.shownT;
      this.applyKeyEvents(this.shownT, next);
      this.shownT = next;
      this.applyPose(d);
    }
  }

  /** Fire kicks for action keys crossed in (a, b] (action-local seconds). */
  private applyKeyEvents(a: number, b: number): void {
    const crossed = (ms: number) => a < ms / 1000 + 1e-9 && b >= ms / 1000 - 1e-9;
    const atT = (ms: number) => this.t + (ms / 1000 - a);
    if (this.current === 'swing' && crossed(swingImpactMs)) {
      this.squashKick = { at: atT(swingImpactMs), amp: ANIM.squash.impact };
      this.swayKick = { at: atT(swingImpactMs), amp: 1 };
    }
    if (this.current === 'letGo' && crossed(letGoReleaseMs)) {
      this.squashKick = { at: atT(letGoReleaseMs), amp: -ANIM.squash.impact * 0.8 }; // stretch up on release
      this.swayKick = { at: atT(letGoReleaseMs), amp: -0.8 };
    }
  }

  private applyPose(dt: number): void {
    this.t += dt;
    // Restore last pose's *animated* values (without layered offsets) before the mixer runs.
    // three's PropertyMixer only writes a bone when its value changed, so resetting to rest would
    // lose held/frozen poses, and not resetting would accumulate offsets.
    for (let i = 0; i < ANIMATED; i++) {
      const b = this.bones[i]!;
      b.quaternion.copy(this.animQ[i]!);
      b.position.copy(this.animP[i]!);
    }
    const walkAct = this.actions.get('walk')!;
    walkAct.timeScale = walkCycleHz(this.speed) * (ANIM.walk.durationMs / 1000);
    this.mixer.update(dt);
    for (let i = 0; i < ANIMATED; i++) {
      this.animQ[i]!.copy(this.bones[i]!.quaternion);
      this.animP[i]!.copy(this.bones[i]!.position);
    }
    const once = this.current === 'swing' ? swingTotalMs : this.current === 'letGo' ? letGoTotalMs : 0;
    if (once && this.actions.get(this.current!)!.time >= once / 1000 - 1e-3 && !this.frozen) this.play('idle');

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
        this.blinkIn = (ANIM.blink.minGapMs + (ANIM.blink.maxGapMs - ANIM.blink.minGapMs) * ((this.t * 7.31) % 1)) / 1000;
      }
    }

    // expression layer: stance + weighted postures + tilt, post-multiplied in each bone's local frame
    this.applyOffset(FACE_CAMERA, 1);
    this.applyOffset(this.def.stance, 1);
    for (const p of POSTURE_NAMES) if (this.postureW[p] > 1e-3) this.applyOffset(POSTURES[p] as PoseOffset, this.postureW[p]);
    if (Math.abs(this.tilt) > 1e-3) this.applyOffset({ head: { rot: [0, 0, this.tilt] } }, 1);

    // gait lift: above walking pace the stride gains a hop and a lean, so feet read as running, not sliding
    const gw = this.actions.get('walk')!;
    const gl = gw.isRunning() ? gw.getEffectiveWeight() * gaitLift(this.speed) : 0;
    if (gl > 1e-3) {
      const gp = (gw.time / (ANIM.walk.durationMs / 1000)) * Math.PI * 2;
      this.bones[B.root]!.position.y += gl * ANIM.walk.hop * (0.5 + 0.5 * Math.cos(2 * gp));
      const sp = Math.sin(gp);
      const dl = gl * ANIM.walk.strideBoost * ANIM.walk.strideDeg * sp;
      const da = gl * ANIM.walk.armBoost * ANIM.walk.armSwingDeg * sp;
      this.applyOffset({
        spine: { rot: [gl * ANIM.walk.lean, 0, 0] },
        legL: { rot: [-dl, 0, 0] }, legR: { rot: [dl, 0, 0] }, armL: { rot: [da, 0, 0] }, armR: { rot: [-da, 0, 0] },
      }, 1);
    }

    // motion layer: squash (root scale) and the secondary piece (sway bone)
    const walk = this.actions.get('walk')!;
    const walkW = walk.isRunning() ? walk.getEffectiveWeight() : 0;
    const walkP = (walk.time / (ANIM.walk.durationMs / 1000)) * Math.PI * 2;
    const sq = ANIM.squash;
    const tk = this.t - this.squashKick.at;
    let s = walkW * sq.walkContact * Math.max(0, -Math.cos(2 * walkP)) ** 3;
    if (tk >= 0) s += this.squashKick.amp * Math.exp(-sq.springDamp * tk) * Math.cos(sq.springFreq * tk);
    const root = this.bones[B.root]!;
    root.scale.set(1 / Math.sqrt(1 - s), 1 - s, 1 / Math.sqrt(1 - s));

    const sp = this.secondary;
    const ts = this.t - this.swayKick.at;
    let ang = sp.idleAmpDeg * Math.sin((this.t * 1000 * Math.PI * 2) / sp.periodMs + this.phase);
    ang += walkW * sp.walkAmpDeg * Math.sin(2 * walkP - sp.lag * Math.PI * 2);
    if (ts >= 0) ang += this.swayKick.amp * sp.kickDeg * Math.exp(-sp.kickDamp * ts) * Math.sin(sp.kickFreq * ts);
    const sway = this.bones[B.sway]!;
    sway.quaternion.setFromEuler(ChibiActor.qe.set(sp.axis === 'x' ? ang * D2R : 0, 0, sp.axis === 'z' ? ang * D2R : 0));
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
