// S1 capsule actors: the `?grey=1` stand-ins (a capsule player plus 7 bobbing capsule clones). The default
// build uses the Artisan's v2 characters (characterActors.ts); both implement ActorLayer.
import { type Camera, CapsuleGeometry, Group, Mesh, MeshStandardMaterial, type Object3D, RingGeometry, MeshBasicMaterial, type Vector3 } from 'three';
import { makeSilhouette } from './occlusion';

/** What s1App needs from an actor set (capsules or characters). */
export interface ActorLayer {
  readonly group: Group;
  readonly player: Object3D;
  readonly silhouette: Object3D;
  readonly clones: Object3D[];
  readonly ring: Mesh;
  /** Place NPCs (capsules ignore ids). */
  placeClones(spots: readonly { id?: string; x: number; y: number; z: number; yaw?: number }[]): void;
  /** t = seconds since start; vx/vz = player velocity (m/s) from the sim; facing = the sim's heading (rad). */
  update(t: number, dt: number, vx: number, vz: number, facing: number): void;
  /** The sim started an action (actionStarted): play its clip. Timing is the sim's, never the clip's. */
  playAction(verb: 'till'): void;
  /** Hide off-screen actors (characters); capsules rely on three's own culling. */
  cull(camera: Camera): void;
  /** Per-frame shared-uniform upkeep (character materials); capsules do nothing. */
  frame(t: number, focus: Vector3, bufferW: number, bufferH: number): void;
  readonly kind: 'capsules' | 'characters';
}

export function makeTargetRing(opacity = 0.95): Mesh {
  const rg = new RingGeometry(0.36, 0.48, 32);
  rg.rotateX(-Math.PI / 2);
  // D-021: the target ring always draws on top, in every occlusion mode.
  const ring = new Mesh(rg, new MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity, depthTest: false, depthWrite: false }));
  ring.renderOrder = 1000;
  ring.name = 'target-ring';
  ring.visible = false;
  return ring;
}

export class ActorsView implements ActorLayer {
  readonly kind = 'capsules' as const;
  readonly group = new Group();
  readonly player: Mesh;
  readonly silhouette: Mesh;
  readonly clones: Mesh[] = [];
  readonly ring: Mesh;
  private readonly base: { x: number; y: number; z: number; phase: number }[] = [];

  constructor() {
    const geo = new CapsuleGeometry(0.3, 0.5, 6, 12);
    geo.translate(0, 0.55, 0); // 1.1 m tall, feet at y = 0
    const mat = new MeshStandardMaterial({ color: 0xd98c5f, roughness: 0.7 });
    this.player = new Mesh(geo, mat);
    this.player.name = 'player';
    this.player.castShadow = false; // held light: actors use blob/contact shadows (ART §3.5)
    this.silhouette = makeSilhouette(this.player);
    this.silhouette.position.set(0, 0, 0);
    this.player.add(this.silhouette);
    this.group.add(this.player);
    const cmat = new MeshStandardMaterial({ color: 0x8fa7c9, roughness: 0.7 });
    for (let i = 0; i < 7; i++) {
      const c = new Mesh(geo, cmat);
      c.name = `clone-${i}`;
      this.clones.push(c);
      this.group.add(c);
    }
    this.ring = makeTargetRing();
  }

  placeClones(spots: readonly { x: number; y: number; z: number }[]): void {
    this.base.length = 0;
    this.clones.forEach((c, i) => {
      const s = spots[i % spots.length]!;
      this.base.push({ ...s, phase: i * 0.9 });
      c.position.set(s.x, s.y, s.z);
    });
  }

  frame(): void { /* capsules use the stock lights */ }

  cull(): void { /* three culls the capsules */ }

  private swingUntil = -1;
  playAction(): void { this.swingUntil = -2; }

  update(t: number, _dt: number, _vx: number, _vz: number, facing: number): void {
    this.player.rotation.y = facing;
    if (this.swingUntil === -2) this.swingUntil = t + 0.41;
    // capsule stand-in for the hoe swing: a quick forward dip
    this.player.rotation.x = t < this.swingUntil ? Math.sin(((this.swingUntil - t) / 0.41) * Math.PI) * 0.35 : 0;
    this.clones.forEach((c, i) => {
      const b = this.base[i];
      if (!b) return;
      c.position.y = b.y + Math.abs(Math.sin(t * 3 + b.phase)) * 0.12;
      c.rotation.y = t * 0.6 + b.phase;
    });
  }
}
