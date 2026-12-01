// S1 characters (D-038): the Artisan's v2 ChibiActor kit in the island scene, through its public API
// (render/character/index.ts) and IslaMaterial factories; nothing here edits the kit. The player walks/idles
// from its velocity and faces its heading; NPCs idle where content/maps/island-s1.ts places them. Corwin's
// lantern is the pack model (`lantern`, D-037) hung on his pole's `lantern` socket. One ink hull per actor
// (2 draws each) and a player silhouette that draws only where the player is hidden (GreaterDepth).
import {
  type BufferGeometry, type Camera, Frustum, Matrix4, Sphere, Vector3 as V3, Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial, type Object3D,
  SkinnedMesh, type Texture, type Vector3,
} from 'three';
import { ChibiActor, CHARACTERS } from './character';
import { createIslaMaterial, createIslaShared, createRampAtlas, GRADES, type IslaShared, updateIslaFrame } from './materials/IslaMaterial';
import { type ActorLayer, makeTargetRing } from './actors';
import { PLAYER_ORDER, SILHOUETTE_ORDER, silhouetteMaterial } from './occlusion';
import type { AssetLibrary } from './assetLibrary';

/** Default yaw for actors with no authored facing: toward the camera (top-down: 0 = facing south, +z, the kit's
 * forward; the iso rig sits at +x/+z, so π/4). */
const WALK_SPEED = 0.6; // m/s above which the player plays `walk`

export class CharacterActorsView implements ActorLayer {
  readonly kind = 'characters' as const;
  readonly group = new Group();
  readonly player: Object3D;
  readonly silhouette: SkinnedMesh;
  readonly clones: Object3D[] = [];
  readonly ring = makeTargetRing();
  readonly shared: IslaShared;
  private readonly actors: ChibiActor[] = [];
  private readonly playerActor: ChibiActor;
  private readonly mats: ConstructorParameters<typeof ChibiActor>[1];
  private lanternMaterial: MeshBasicMaterial | ReturnType<typeof createIslaMaterial> | null = null;

  constructor(private readonly lib: AssetLibrary | null, private readonly faceCamera = 0) {
    // The island is lit by three's lights; the characters keep their own ramp lighting. Distance fog is pushed
    // out to the S1 camera's range (its look target is ~30-50 m away), so only the far island fades.
    this.shared = createIslaShared({ ...GRADES.hubDay, fogDistStart: 40, fogDistEnd: 110 });
    const atlas = createRampAtlas(this.shared);
    this.mats = {
      atlas,
      body: createIslaMaterial({ shared: this.shared, ramps: atlas, variant: 'actor', rim: true, grain: false }),
      ink: createIslaMaterial({ shared: this.shared, ramps: atlas, ink: true, variant: 'actor-ink', haze: false }),
    };
    this.playerActor = this.spawn('player', 0);
    this.player = this.playerActor.root;
    this.player.name = 'player';
    // The player's meshes draw after its silhouette (occlusion.ts explains the order).
    this.playerActor.root.traverse((o) => { o.renderOrder = PLAYER_ORDER; });
    this.silhouette = new SkinnedMesh(this.playerActor.mesh.geometry, silhouetteMaterial());
    this.silhouette.bind(this.playerActor.mesh.skeleton, this.playerActor.mesh.bindMatrix);
    this.silhouette.frustumCulled = false;
    this.silhouette.renderOrder = SILHOUETTE_ORDER;
    this.silhouette.name = 'player-silhouette';
    this.playerActor.root.add(this.silhouette);
  }

  private spawn(id: string, seed: number): ChibiActor {
    const def = CHARACTERS[id];
    if (!def) throw new Error(`no character ${id}`);
    const a = new ChibiActor(def, this.mats, seed);
    for (const m of [a.mesh, a.ink]) if (m) { m.castShadow = false; m.receiveShadow = false; } // blob shadows later (ART §3.5)
    a.root.rotation.y = this.faceCamera;
    this.actors.push(a);
    this.group.add(a.root);
    return a;
  }

  placeClones(spots: readonly { id?: string; x: number; y: number; z: number; yaw?: number }[]): void {
    spots.forEach((s, i) => {
      const a = this.spawn(s.id ?? 'wyn', i + 1);
      a.root.position.set(s.x, s.y, s.z);
      a.root.rotation.y = s.yaw ?? this.faceCamera;
      a.root.name = `npc:${a.def.id}`;
      this.clones.push(a.root);
      if (a.def.id === 'corwin') this.hangLantern(a);
    });
  }

  /** Corwin's lantern: the curated pack model, its pivot (bottom centre) moved so it hangs from the hook. */
  private hangLantern(a: ChibiActor): void {
    const model = this.lib?.models.get('lantern');
    const sock = a.socket('lantern');
    if (!model || !sock) return;
    for (const part of model.parts) {
      const map: Texture | null = (part.material as MeshStandardMaterial).map ?? null;
      this.lanternMaterial ??= createIslaMaterial({ shared: this.shared, atlas: map, variant: 'pack-castle', rim: true, grain: false });
      const g: BufferGeometry = part.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const m = new Mesh(g, this.lanternMaterial);
      m.position.y = -g.boundingBox!.max.y;
      m.name = 'corwin-lantern';
      sock.add(m);
    }
  }

  private readonly frustum = new Frustum();
  private readonly pv = new Matrix4();
  private readonly sphere = new Sphere(new V3(), 1.1);
  /** Actors visible after the last cull (the kit's meshes are not frustum-culled by three). */
  visibleActors = 0;

  /** Hide NPCs whose bounding sphere is off screen; skinning and draws are skipped for them. */
  cull(camera: Camera): void {
    this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pv);
    let n = 0;
    for (const a of this.actors) {
      this.sphere.center.set(a.root.position.x, a.root.position.y + 0.7, a.root.position.z);
      // Toggle the meshes, not the root, so the bench's per-bucket visibility on roots stays in charge.
      const on = a === this.playerActor || this.frustum.intersectsSphere(this.sphere);
      a.mesh.visible = on;
      if (a.ink) a.ink.visible = on;
      if (on) n++;
    }
    this.visibleActors = n;
  }

  playAction(verb: 'till'): void {
    if (verb === 'till') this.playerActor.play('swing');
  }

  update(_t: number, dt: number, vx: number, vz: number, facing: number): void {
    const speed = Math.hypot(vx, vz);
    // Ground speed from the sim drives the walk cadence (kit API).
    this.playerActor.setSpeed(speed);
    const acting = this.playerActor.clip === 'swing';
    if (speed > WALK_SPEED && !acting) this.playerActor.play('walk');
    else if (this.playerActor.clip === 'walk') this.playerActor.play('idle');
    this.player.rotation.y = facing;
    for (const a of this.actors) if (a.mesh.visible) a.update(dt); // off-screen NPCs hold their pose
  }

  frame(t: number, focus: Vector3, bufferW: number, bufferH: number): void {
    updateIslaFrame(this.shared, t, focus, bufferW, bufferH);
  }
}
