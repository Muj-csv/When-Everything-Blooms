// S1 actors (throwaway): a capsule player plus 7 bobbing capsule clones. Skinned clones are S2's job.
// 8 separate meshes so draw calls match "≤8 animated actors" (R-07); the silhouette adds 1.
import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, RingGeometry, MeshBasicMaterial } from 'three';
import { makeSilhouette } from './occlusion';

export class ActorsView {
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
    const rg = new RingGeometry(0.36, 0.48, 32);
    rg.rotateX(-Math.PI / 2);
    // D-021: the target ring always draws on top, in every occlusion mode.
    this.ring = new Mesh(rg, new MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }));
    this.ring.renderOrder = 1000;
    this.ring.name = 'target-ring';
    this.ring.visible = false;
  }

  placeClones(spots: readonly { x: number; y: number; z: number }[]): void {
    this.base.length = 0;
    this.clones.forEach((c, i) => {
      const s = spots[i % spots.length]!;
      this.base.push({ ...s, phase: i * 0.9 });
      c.position.set(s.x, s.y, s.z);
    });
  }

  update(t: number): void {
    this.clones.forEach((c, i) => {
      const b = this.base[i];
      if (!b) return;
      c.position.y = b.y + Math.abs(Math.sin(t * 3 + b.phase)) * 0.12;
      c.rotation.y = t * 0.6 + b.phase;
    });
  }
}
