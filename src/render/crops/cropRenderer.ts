/**
 * CropRenderer (render contract farm.ts): Turnip and Moonbean drawn from the silhouette-first keyframe geometry
 * (cropArt.ts, cropShapes.ts) through IslaMaterial ISLA_CROP.
 *
 * Draws: ONE InstancedMesh per crop type per 16×16 chunk, every stage in it (the shader collapses the other
 * keyframes), the ink hull baked into the same geometry. Plus one shared additive halo-card mesh for ripe
 * Moonbeans, drawn only at night (ART_DIRECTION §7: ≤24 halos). Rebuilds happen once per update() after a burst
 * of setCrop/removeCrop calls, and only for the dirty chunks.
 *
 * Motion: sway on twos (15 poses/s) from the shared clock; the ready hop + sparkle; thirsty droop; the harvest pop
 * (a removed crop's instance lives 0.6 s more on the ripe keyframe while the shader plays the pop). Reduced
 * motion: wind 30%, no hop (static sparkle glyph), pop = a 200 ms shrink.
 */
import {
  AdditiveBlending, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Matrix4, PlaneGeometry, Quaternion, ShaderMaterial, type ShaderMaterial as SM, Vector2, Vector3,
} from 'three';
import type { CreateCropRenderer, CropRenderer, CropTile, FarmRenderContext } from '../contracts/farm';
import { createIslaMaterial, createIslaShared, createRampAtlas, GRADES, type IslaShared } from '../materials/IslaMaterial';
import type { RampAtlas } from '../materials/ramps';
import { buildCropGeometry, type BuiltCrop } from './cropShapes';
import { CROP_ART, CROP_TOKENS, type CropId, keyframeFor } from './cropArt';

export const CROP_CHUNK = 16;
/** Pop length (s): anticipation 0.1 + release 0.22 + settle 0.28. */
export const POP_SEC = 0.6;
const POP_SEC_CALM = 0.2;
/** The top-down key light (matches the characters' KEY_TOPDOWN in s1App). */
const KEY_TOPDOWN: [number, number, number] = [-0.45, 0.75, 0.55];

/** Per-instance flags in iCrop.z (IslaMaterial ISLA_CROP). */
export const CropFlag = { thirsty: 1, ready: 2, glow: 4 } as const;

interface Slot { c: CropTile; kf: number; pop: number }
interface ChunkMesh { mesh: InstancedMesh; attr: InstancedBufferAttribute; cap: number }

/** Deterministic 0..1 hash of a tile, for jitter and phase. */
export function tileHash(x: number, z: number, salt = 0): number {
  const h = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

/** Built geometry per (crop id, ramp atlas): built once, shared by every chunk mesh. */
const geoCache = new WeakMap<RampAtlas, Map<CropId, BuiltCrop>>();
export function cropGeometry(id: CropId, atlas: RampAtlas): BuiltCrop {
  let m = geoCache.get(atlas);
  if (!m) { m = new Map(); geoCache.set(atlas, m); }
  let b = m.get(id);
  if (!b) {
    const art = CROP_ART[id];
    b = buildCropGeometry(art.pieces(), atlas, art.swayHeight);
    m.set(id, b);
  }
  return b;
}

export function cropMaterial(id: CropId, shared: IslaShared, atlas: RampAtlas): SM {
  const art = CROP_ART[id];
  return createIslaMaterial({
    shared, ramps: atlas, variant: `crop-${id}`, rim: true, grain: false, haze: false,
    defines: { ISLA_CROP: 1 }, cacheKey: id,
    uniforms: {
      uSparkle: { value: new Vector3(...art.sparkle) }, uSway: { value: art.sway },
      uGlowColor: { value: new Color('#e8fff6') }, uSparkColor: { value: new Color(CROP_TOKENS.sparkle) },
    },
  });
}

/** The IslaShared every crop material reads: hub grade, the top-down key, no distance fog (ortho view). */
export function createCropShared(): { shared: IslaShared; atlas: RampAtlas } {
  const grade = { ...GRADES.hubDay, keyDir: KEY_TOPDOWN, fogDistStart: 1e4, fogDistEnd: 2e4 };
  const shared = createIslaShared(grade);
  const atlas = createRampAtlas(shared, grade);
  return { shared, atlas };
}

// Ripe Moonbean halos (glow.wonder), additive, at night only.
const HALO_MAX = 24;
const HALO_VERT = /* glsl */ `
attribute float iPhase; varying vec2 vUv; varying float vPhase;
void main() {
  vUv = uv; vPhase = iPhase;
  // camera-facing card: offset in view space
  vec4 c = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float s = length(instanceMatrix[0].xyz);
  c.xy += position.xy * s;
  gl_Position = projectionMatrix * c;
}`;
const HALO_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uNightGlow; uniform float uTime; uniform float uMotion;
varying vec2 vUv; varying float vPhase;
void main() {
  float r = length(vUv * 2.0 - 1.0);
  float a = pow(max(0.0, 1.0 - r), 2.4);
  float pulse = uMotion > 0.5 ? 0.8 + 0.2 * sin(uTime * 1.5708 + vPhase * 6.2832) : 0.9;
  gl_FragColor = vec4(uColor * a * 0.8 * pulse * uNightGlow, 1.0);
}`;

export class InstancedCropRenderer implements CropRenderer {
  readonly object = new Group();
  readonly shared: IslaShared;
  readonly atlas: RampAtlas;
  private readonly crops = new Map<number, Slot>();
  private readonly popping = new Map<number, Slot>();
  private readonly chunks = new Map<string, ChunkMesh>();
  private readonly dirty = new Set<string>();
  private readonly halo: InstancedMesh;
  private readonly haloPhase: InstancedBufferAttribute;
  private readonly haloMat: ShaderMaterial;
  private haloDirty = true;
  private clock = 1; // uTwos time base; starts at 1 so a pop start is never 0
  private readonly res = new Vector2();
  private readonly m4 = new Matrix4();
  private readonly q = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  /** Stats for the lab / bench. */
  readonly stats = { draws: 0, instances: 0, chunkMeshes: 0, rebuilds: 0 };

  constructor(private readonly ctx: Pick<FarmRenderContext, 'reducedMotion'>) {
    this.object.name = 'farm-crops';
    const { shared, atlas } = createCropShared();
    this.shared = shared; this.atlas = atlas;
    shared.uniforms.uMotion.value = ctx.reducedMotion ? 0 : 1;
    const hg = new PlaneGeometry(1, 1);
    this.haloPhase = new InstancedBufferAttribute(new Float32Array(HALO_MAX), 1);
    hg.setAttribute('iPhase', this.haloPhase);
    this.haloMat = new ShaderMaterial({
      name: 'isla-moonbean-halo', vertexShader: HALO_VERT, fragmentShader: HALO_FRAG,
      uniforms: { uColor: { value: new Color('#c8f0e0') }, uNightGlow: shared.uniforms.uNightGlow, uTime: shared.uniforms.uTime, uMotion: shared.uniforms.uMotion },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    this.halo = new InstancedMesh(hg, this.haloMat, HALO_MAX);
    this.halo.name = 'farm-crop-halos';
    this.halo.frustumCulled = false;
    this.halo.count = 0;
    this.halo.renderOrder = 2;
    this.object.add(this.halo);
  }

  private key(crop: string, x: number, z: number): string { return `${crop}|${Math.floor(x / CROP_CHUNK)}|${Math.floor(z / CROP_CHUNK)}`; }

  setCrop(c: CropTile): void {
    if (!(c.crop in CROP_ART)) { console.warn(`[isla] no crop art for '${c.crop}'`); return; }
    const old = this.crops.get(c.i);
    if (old && old.c.crop !== c.crop) this.dirty.add(this.key(old.c.crop, old.c.x, old.c.z));
    const kf = keyframeFor(c.crop as CropId, c.stage, c.stageCount, c.stageName);
    this.crops.set(c.i, { c, kf, pop: 0 });
    if (this.popping.delete(c.i)) this.dirty.add(this.key(c.crop, c.x, c.z));
    this.dirty.add(this.key(c.crop, c.x, c.z));
    this.haloDirty = true;
  }

  removeCrop(i: number, reason: 'harvested' | 'cleared'): void {
    const s = this.crops.get(i);
    if (!s) return;
    this.crops.delete(i);
    if (reason === 'harvested') {
      const art = CROP_ART[s.c.crop as CropId];
      this.popping.set(i, { c: s.c, kf: art.keyframes.length - 1, pop: this.clock });
    }
    this.dirty.add(this.key(s.c.crop, s.c.x, s.c.z));
    this.haloDirty = true;
  }

  // No onVerb: the harvest pop plays from removeCrop('harvested'), which arrives on the same impact tick.

  private chunkMesh(k: string, crop: CropId, need: number): ChunkMesh {
    let cm = this.chunks.get(k);
    if (cm && cm.cap >= need) return cm;
    const cap = Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(1, need))));
    if (cm) { cm.mesh.removeFromParent(); cm.mesh.geometry.dispose(); cm.mesh.dispose(); }
    const built = cropGeometry(crop, this.atlas);
    // Each chunk mesh needs its own iCrop attribute, so it gets a geometry wrapper sharing the built buffers.
    const g = new BufferGeometry();
    for (const name of Object.keys(built.geometry.attributes)) g.setAttribute(name, built.geometry.getAttribute(name));
    g.setIndex(built.geometry.index);
    g.boundingSphere = built.geometry.boundingSphere; g.boundingBox = built.geometry.boundingBox;
    const attr = new InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    attr.setUsage(DynamicDrawUsage);
    g.setAttribute('iCrop', attr);
    const mesh = new InstancedMesh(g, cropMaterial(crop, this.shared, this.atlas), cap);
    mesh.name = `farm-crop-${k}`;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.count = 0;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.onBeforeRender = (renderer) => { renderer.getDrawingBufferSize(this.res); this.shared.uniforms.uResolution.value.copy(this.res); };
    this.object.add(mesh);
    cm = { mesh, attr, cap };
    this.chunks.set(k, cm);
    this.stats.chunkMeshes = this.chunks.size;
    return cm;
  }

  private rebuild(k: string): void {
    const [crop, cxs, czs] = k.split('|') as [CropId, string, string];
    const cx = Number(cxs), cz = Number(czs);
    const list: Slot[] = [];
    const inChunk = (s: Slot) => s.c.crop === crop && Math.floor(s.c.x / CROP_CHUNK) === cx && Math.floor(s.c.z / CROP_CHUNK) === cz;
    for (const s of this.crops.values()) if (inChunk(s)) list.push(s);
    for (const s of this.popping.values()) if (inChunk(s)) list.push(s);
    const existing = this.chunks.get(k);
    if (!list.length) { if (existing) existing.mesh.count = 0; return; }
    const cm = this.chunkMesh(k, crop, list.length);
    const a = cm.attr.array as Float32Array;
    list.forEach((s, n) => {
      const { c } = s;
      const h0 = tileHash(c.x, c.z), h1 = tileHash(c.x, c.z, 1), h2 = tileHash(c.x, c.z, 2);
      // A little hand-planted irregularity: ±12° yaw, ±3 cm, ±5% size. Moonbean stakes stay upright.
      this.q.setFromAxisAngle(this.up, (h0 - 0.5) * 0.42);
      this.v.set(c.x + 0.5 + (h1 - 0.5) * 0.06, c.y, c.z + 0.5 + (h2 - 0.5) * 0.06);
      this.s.setScalar((0.95 + h0 * 0.1) * CROP_ART[crop].scale);
      this.m4.compose(this.v, this.q, this.s);
      cm.mesh.setMatrixAt(n, this.m4);
      let flags = 0;
      if (s.pop === 0) {
        if (c.paused) flags |= CropFlag.thirsty;
        if (c.ripe) flags |= CropFlag.ready;
        if (c.magical && !c.paused) flags |= CropFlag.glow;
      } else if (c.magical) flags |= CropFlag.glow;
      a[n * 4] = s.kf; a[n * 4 + 1] = h1; a[n * 4 + 2] = flags; a[n * 4 + 3] = s.pop;
    });
    cm.mesh.count = list.length;
    cm.mesh.instanceMatrix.needsUpdate = true;
    cm.attr.needsUpdate = true;
    cm.mesh.computeBoundingSphere();
    this.stats.rebuilds++;
  }

  private rebuildHalos(): void {
    let n = 0;
    const ph = this.haloPhase.array as Float32Array;
    const glows = CROP_ART.moonbean.glows;
    for (const s of this.crops.values()) {
      if (s.c.crop !== 'moonbean' || !s.c.ripe || s.c.paused) continue;
      const h1 = tileHash(s.c.x, s.c.z, 1);
      // one soft card per plant (centred on its pods), not per pod: 1 card reads as one lantern-like glow
      const k = CROP_ART.moonbean.scale;
      const cy = (glows.reduce((t, g) => t + g[1], 0) / glows.length) * k;
      this.m4.makeScale(1.5 * k, 1.5 * k, 1.5 * k).setPosition(s.c.x + 0.5, s.c.y + cy, s.c.z + 0.5);
      this.halo.setMatrixAt(n, this.m4);
      ph[n] = h1;
      if (++n >= HALO_MAX) break;
    }
    this.halo.count = n;
    this.halo.instanceMatrix.needsUpdate = true;
    this.haloPhase.needsUpdate = true;
    this.haloDirty = false;
  }

  update(dtSec: number, timeSec: number): void {
    this.clock += dtSec;
    const u = this.shared.uniforms;
    u.uTime.value = timeSec;
    u.uTwos.value = Math.floor(this.clock * 15) / 15;
    u.uMotion.value = this.ctx.reducedMotion ? 0 : 1;
    const popLen = this.ctx.reducedMotion ? POP_SEC_CALM : POP_SEC;
    for (const [i, s] of this.popping) {
      if (this.clock - s.pop > popLen + 0.07) { this.popping.delete(i); this.dirty.add(this.key(s.c.crop, s.c.x, s.c.z)); }
    }
    for (const k of this.dirty) this.rebuild(k);
    this.dirty.clear();
    if (this.haloDirty) this.rebuildHalos();
    this.halo.visible = u.uNightGlow.value > 0.02 && this.halo.count > 0;
    let draws = 0, inst = 0;
    for (const cm of this.chunks.values()) { cm.mesh.visible = cm.mesh.count > 0; if (cm.mesh.visible) { draws++; inst += cm.mesh.count; } }
    this.stats.draws = draws + (this.halo.visible ? 1 : 0);
    this.stats.instances = inst;
  }

  dispose(): void {
    for (const cm of this.chunks.values()) { cm.mesh.removeFromParent(); cm.mesh.geometry.dispose(); cm.mesh.dispose(); }
    this.chunks.clear();
    this.halo.removeFromParent(); this.halo.geometry.dispose(); this.haloMat.dispose();
    this.object.removeFromParent();
  }
}

export const createInstancedCropRenderer: CreateCropRenderer = (ctx) => new InstancedCropRenderer(ctx);
