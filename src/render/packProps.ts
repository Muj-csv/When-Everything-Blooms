// Pack prop view (D-037): the real pack models as one InstancedMesh per model part for the whole island, with
// per-instance frustum culling. Each frame the camera moved, visible instances are compacted to the front of
// the instance buffers and `count` is set, so a model costs one draw (plus one in the shadow pass if it casts)
// and only visible instances cost triangles. Shadow casters get a margin for their shadow's reach. On a shadow
// refit frame the margin also covers the distance the view may travel before the next refit, so the cached
// shadow map holds every caster that can shade the view until then (ARCHITECTURE §7, §17).
import {
  BufferAttribute, BufferGeometry, type Camera, Frustum, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  type OrthographicCamera, Quaternion, Sphere, Vector3,
} from 'three';
import { createRng } from '../core/rng';
import type { AssetManifest } from '../data/assetManifest';
import type { Prop, PropKind } from '../world/props';
import type { AssetLibrary } from './assetLibrary';

/** Never drawn in the main pass (layer 1); the shadow pass uses its own depth material. */
const PROXY_MATERIAL = new MeshBasicMaterial({ colorWrite: false });

/** Horizontal reach of a caster's shadow per metre of height (sun direction in s1App). */
export const SHADOW_REACH = 0.6;

interface ModelBatch {
  id: string;
  kind: PropKind;
  casts: boolean;
  /** Its shadow is in the merged static caster (main meshes never need a shadow-reach margin). */
  mergedShadow: boolean;
  meshes: InstancedMesh[];
  /** Shadow-only proxy (layer 1) with its own compacted instance set. */
  proxy: InstancedMesh | null;
  fadeAttrs: InstancedBufferAttribute[];
  n: number;
  centers: Float32Array;  // xyz per instance (bounding-sphere centre)
  radii: Float32Array;    // view radius per instance
  reach: Float32Array;    // extra radius for the shadow reach
  matrices: Float32Array; // 16 per instance (source)
  colors: Float32Array;   // 3 per instance (source)
  fades: Float32Array;    // 1 per instance (source)
  slot: Int32Array;       // instance → compacted slot, -1 if culled
  visible: number;
}

export class PackPropsView {
  readonly group = new Group();
  readonly meshes: InstancedMesh[] = [];
  readonly byKind = new Map<PropKind, InstancedMesh[]>();
  readonly shadowProxies: InstancedMesh[] = [];
  /**
   * All static casters' decimated proxies baked into ONE world-space mesh on layer 1 (0.2 draw-call pass): the
   * island has ~80 casters / ~12k proxy triangles, so a refit costs one shadow draw instead of one per caster
   * model. (Splitting it into 32-tile cells was measured: the shadow box touches nearly every cell, so it only
   * added draws.)
   */
  readonly mergedShadow: Mesh[] = [];
  private readonly batches: ModelBatch[] = [];
  private readonly handles: { b: ModelBatch; i: number }[] = [];
  private readonly frustum = new Frustum();
  private readonly shadowFrustum = new Frustum();
  private readonly lastView = new Matrix4();
  private readonly pv = new Matrix4();
  private readonly sphere = new Sphere();
  private forceCull = true;
  /** Last cull: CPU ms, instances tested, instances visible. */
  lastCullMs = 0;
  lastVisible = 0;
  culls = 0;

  constructor(props: readonly Prop[], lib: AssetLibrary, manifest: AssetManifest) {
    const lists = new Map<string, Prop[]>();
    for (const p of props) {
      if (!p.asset) continue;
      let l = lists.get(p.asset);
      if (!l) { l = []; lists.set(p.asset, l); }
      l.push(p);
    }
    const rnd = createRng(99);
    const shadowPos: number[] = [];
    const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), scl = new Vector3(), up = new Vector3(0, 1, 0);
    for (const [id, list] of [...lists].sort((a, b) => a[0].localeCompare(b[0]))) {
      const model = lib.models.get(id), info = manifest.models[id];
      if (!model || !info) throw new Error(`asset ${id} not loaded`);
      const n = list.length;
      const b: ModelBatch = {
        id, kind: list[0]!.kind, casts: info.castsShadow, mergedShadow: info.castsShadow && model.shadow !== null, meshes: [], proxy: null, fadeAttrs: [], n,
        centers: new Float32Array(n * 3), radii: new Float32Array(n), reach: new Float32Array(n),
        matrices: new Float32Array(n * 16), colors: new Float32Array(n * 3), fades: new Float32Array(n),
        slot: new Int32Array(n).fill(-1), visible: 0,
      };
      const [sx, sy, sz] = info.size;
      list.forEach((p, i) => {
        q.setFromAxisAngle(up, p.yaw);
        pos.set(p.x, p.y, p.z);
        scl.setScalar(p.scale);
        m4.compose(pos, q, scl).toArray(b.matrices, i * 16);
        const v = 0.94 + rnd() * 0.12;
        b.colors[i * 3] = v; b.colors[i * 3 + 1] = v; b.colors[i * 3 + 2] = v;
        b.centers[i * 3] = p.x; b.centers[i * 3 + 1] = p.y + (sy * p.scale) / 2; b.centers[i * 3 + 2] = p.z;
        b.radii[i] = 0.5 * Math.hypot(sx, sy, sz) * p.scale;
        b.reach[i] = info.castsShadow ? sy * p.scale * SHADOW_REACH : 0;
        this.handles[p.id] = { b, i };
      });
      for (const part of model.parts) {
        const g = part.geometry; // each model geometry backs exactly one InstancedMesh
        const fade = new InstancedBufferAttribute(new Float32Array(n), 1);
        g.setAttribute('aIslaFade', fade);
        const mesh = new InstancedMesh(g, part.material, n);
        mesh.name = `pack-${id}`;
        mesh.castShadow = info.castsShadow && !model.shadow; mesh.receiveShadow = true;
        mesh.frustumCulled = false; // culled per instance below
        mesh.matrixAutoUpdate = false;
        mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
        mesh.count = 0;
        b.meshes.push(mesh); b.fadeAttrs.push(fade);
        this.meshes.push(mesh);
        const k = this.byKind.get(b.kind) ?? [];
        k.push(mesh); this.byKind.set(b.kind, k);
        this.group.add(mesh);
      }
      if (b.mergedShadow) {
        const g = model.shadow!.index ? model.shadow!.toNonIndexed() : model.shadow!;
        const src = g.getAttribute('position');
        const v = new Vector3(), mi = new Matrix4();
        for (let i = 0; i < n; i++) {
          mi.fromArray(b.matrices, i * 16);
          for (let k = 0; k < src.count; k++) { v.fromBufferAttribute(src, k).applyMatrix4(mi); shadowPos.push(v.x, v.y, v.z); }
        }
      }
      this.batches.push(b);
    }
    if (shadowPos.length > 0) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(shadowPos), 3));
      g.computeBoundingSphere();
      const m = new Mesh(g, PROXY_MATERIAL);
      m.name = 'pack-shadow-merged';
      m.layers.set(1); // only the shadow camera renders layer 1
      m.castShadow = true; m.receiveShadow = false; m.matrixAutoUpdate = false;
      this.mergedShadow.push(m);
      this.group.add(m);
    }
  }

  /** Total instances placed. */
  get instances(): number { return this.batches.reduce((a, b) => a + b.n, 0); }

  setFade(propId: number, f: number): void {
    const h = this.handles[propId];
    if (!h) return;
    h.b.fades[h.i] = f;
    const s = h.b.slot[h.i]!;
    if (s < 0) return;
    for (const a of h.b.fadeAttrs) { a.setX(s, f); a.addUpdateRange(s, 1); a.needsUpdate = true; }
  }

  has(propId: number): boolean { return this.handles[propId] !== undefined; }

  /**
   * Compact visible instances. `refitMargin` set = shadow refit frame: casters are kept if within the view
   * expanded by their shadow reach + refitMargin metres (the travel allowed before the next refit) and inside the
   * shadow camera's box. Skips work when the view did not change.
   */
  cull(camera: Camera, now: () => number, shadowCam: OrthographicCamera | null = null, refitMargin = 0): void {
    camera.updateMatrixWorld();
    this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!shadowCam && !this.forceCull && this.pv.equals(this.lastView)) return;
    const t0 = now();
    this.lastView.copy(this.pv);
    this.forceCull = shadowCam !== null; // after a refit-frame cull, the next view cull must run
    this.frustum.setFromProjectionMatrix(this.pv);
    if (shadowCam) {
      shadowCam.updateMatrixWorld();
      this.shadowFrustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse));
    }
    let total = 0;
    const sp = this.sphere;
    for (const b of this.batches) {
      let k = 0;
      const refit = shadowCam !== null && b.casts;
      // Shadow proxies have their own instance set: casters whose shadow can reach the view (plus, on a refit
      // frame, the travel allowed before the next refit). Main meshes draw only what is in view.
      let ks = 0;
      if (b.proxy) {
        const pm = b.proxy.instanceMatrix;
        for (let i = 0; i < b.n; i++) {
          sp.center.set(b.centers[i * 3]!, b.centers[i * 3 + 1]!, b.centers[i * 3 + 2]!);
          sp.radius = b.radii[i]! + b.reach[i]! + (refit ? refitMargin : 0);
          let keep = this.frustum.intersectsSphere(sp);
          if (keep && refit) { sp.radius = b.radii[i]!; keep = this.shadowFrustum.intersectsSphere(sp); }
          if (!keep) continue;
          pm.array.set(b.matrices.subarray(i * 16, i * 16 + 16), ks * 16);
          ks++;
        }
        b.proxy.count = ks;
        if (ks > 0) { pm.clearUpdateRanges(); pm.addUpdateRange(0, ks * 16); pm.needsUpdate = true; }
      }
      const mainReach = b.proxy || b.mergedShadow ? 0 : 1; // without a proxy, the main mesh is the caster
      for (let i = 0; i < b.n; i++) {
        sp.center.set(b.centers[i * 3]!, b.centers[i * 3 + 1]!, b.centers[i * 3 + 2]!);
        sp.radius = b.radii[i]! + mainReach * (b.reach[i]! + (refit ? refitMargin : 0));
        let keep = this.frustum.intersectsSphere(sp);
        if (keep && refit && !b.proxy && !b.mergedShadow) { sp.radius = b.radii[i]!; keep = this.shadowFrustum.intersectsSphere(sp); }
        if (!keep) { b.slot[i] = -1; continue; }
        b.slot[i] = k;
        for (const mesh of b.meshes) {
          mesh.instanceMatrix.array.set(b.matrices.subarray(i * 16, i * 16 + 16), k * 16);
          mesh.instanceColor!.array.set(b.colors.subarray(i * 3, i * 3 + 3), k * 3);
        }
        for (const a of b.fadeAttrs) a.array[k] = b.fades[i]!;
        k++;
      }
      b.visible = k;
      total += k;
      for (const mesh of b.meshes) {
        mesh.count = k;
        if (k > 0) {
          mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, k * 16); mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor!.clearUpdateRanges(); mesh.instanceColor!.addUpdateRange(0, k * 3); mesh.instanceColor!.needsUpdate = true;
        }
      }
      for (const a of b.fadeAttrs) if (k > 0) { a.clearUpdateRanges(); a.addUpdateRange(0, k); a.needsUpdate = true; }
    }
    this.lastVisible = total;
    this.lastCullMs = now() - t0;
    this.culls++;
  }

  /** Visible triangles per model at the last cull (for the report). */
  visibleTris(manifest: AssetManifest): Record<string, { instances: number; tris: number }> {
    const out: Record<string, { instances: number; tris: number }> = {};
    for (const b of this.batches) if (b.visible > 0) out[b.id] = { instances: b.visible, tris: b.visible * (manifest.models[b.id]?.tris ?? 0) };
    return out;
  }
}
