// Placeholder farm renderers (contracts/farm.ts), so the loop plays before (or without) the Artisan's art. Simple
// on purpose: one InstancedMesh per piece, rebuilt when dirty. Readable without colour: dry soil is bare furrows
// (terrain), wet soil adds a dark sheen plate; frost adds a pale rim; stages differ in silhouette (flat mound →
// small leaf → tall vine → big bulb + leaf); a paused crop leans grey. `?art=placeholder` forces these.
import {
  Color, ConeGeometry, DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D,
  PlaneGeometry, Quaternion, RingGeometry, Vector3, Group,
} from 'three';
import type {
  ClockSample, CropRenderer, CropTile, FarmRenderContext, LightingDriver, SoilRenderer, SoilTile,
} from './contracts/farm';

const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), C = new Color();
const FLAT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

/** A growable InstancedMesh pool. */
class Pool {
  mesh: InstancedMesh;
  constructor(private readonly parent: Object3D, private readonly geo: ConstructorParameters<typeof InstancedMesh>[0],
    private readonly mat: MeshStandardMaterial, private cap = 128, private readonly shadows = false) {
    this.mesh = this.make(cap);
  }
  private make(cap: number): InstancedMesh {
    const m = new InstancedMesh(this.geo, this.mat, cap);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.castShadow = this.shadows; m.receiveShadow = false;
    this.parent.add(m);
    return m;
  }
  begin(n: number): void {
    if (n > this.cap) {
      this.parent.remove(this.mesh); this.mesh.dispose();
      while (this.cap < n) this.cap *= 2;
      this.mesh = this.make(this.cap);
    }
    this.mesh.count = 0;
  }
  push(m: Matrix4, c?: Color): void {
    const k = this.mesh.count++;
    this.mesh.setMatrixAt(k, m);
    if (c) this.mesh.setColorAt(k, c);
  }
  end(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  dispose(): void { this.parent.remove(this.mesh); this.mesh.dispose(); }
}

export function createPlaceholderSoil(): SoilRenderer {
  const object = new Group();
  object.name = 'farm-soil-placeholder';
  const wetMat = new MeshStandardMaterial({ color: 0x2b1a12, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false });
  const frostMat = new MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.6, metalness: 0, transparent: true, opacity: 0.8, depthWrite: false });
  const wet = new Pool(object, new PlaneGeometry(0.92, 0.92), wetMat);
  const frost = new Pool(object, new RingGeometry(0.36, 0.47, 4, 1, Math.PI / 4), frostMat, 16);
  const tiles = new Map<number, SoilTile>();
  let dirty = true;
  return {
    object,
    setTile(t) { tiles.set(t.i, t); dirty = true; },
    removeTile(i) { if (tiles.delete(i)) dirty = true; },
    update() {
      if (!dirty) return;
      dirty = false;
      let nw = 0, nf = 0;
      for (const t of tiles.values()) { if (t.watered) nw++; if (t.frost) nf++; }
      wet.begin(nw); frost.begin(nf);
      for (const t of tiles.values()) {
        if (t.watered) { M.compose(P.set(t.x + 0.5, t.y + 0.012, t.z + 0.5), FLAT, S.set(1, 1, 1)); wet.push(M); }
        if (t.frost) { M.compose(P.set(t.x + 0.5, t.y + 0.02, t.z + 0.5), FLAT, S.set(1, 1, 1)); frost.push(M); }
      }
      wet.end(); frost.end();
    },
    dispose() { wet.dispose(); frost.dispose(); wetMat.dispose(); frostMat.dispose(); },
  };
}

/** Stage look: [bulb scale xyz, bulb colour, leaf height (0 = none), leaf colour]. */
function cropLook(c: CropTile): { bulb: [number, number, number] | null; bulbColor: number; leaf: number; leafColor: number } {
  const moon = c.crop === 'moonbean';
  if (c.stage === 0) return { bulb: [0.22, 0.07, 0.22], bulbColor: 0x6b4a2f, leaf: 0, leafColor: 0 };
  if (c.ripe) return { bulb: moon ? [0.16, 0.26, 0.16] : [0.2, 0.17, 0.2], bulbColor: moon ? 0xbcd7ff : 0xf1e6f0, leaf: moon ? 0.55 : 0.42, leafColor: moon ? 0x5f8f8a : 0x4f9a3a };
  if (c.stageName === 'vine') return { bulb: [0.05, 0.05, 0.05], bulbColor: 0x8fb5c9, leaf: 0.48, leafColor: 0x5f8f8a };
  return { bulb: null, bulbColor: 0, leaf: 0.24, leafColor: moon ? 0x6f9f98 : 0x62ad45 };
}

export function createPlaceholderCrops(ctx: FarmRenderContext): CropRenderer {
  const object = new Group();
  object.name = 'farm-crops-placeholder';
  const mat = new MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  const bulbs = new Pool(object, new IcosahedronGeometry(1, 1), mat, 64, true);
  const leaves = new Pool(object, new ConeGeometry(0.16, 1, 5), mat, 64, true);
  const crops = new Map<number, CropTile>();
  const bob = new Map<number, number>();
  let dirty = true, lastT = 0;
  const rebuild = (t: number): void => {
    bulbs.begin(crops.size); leaves.begin(crops.size);
    for (const c of crops.values()) {
      const look = cropLook(c);
      const pop = bob.get(c.i);
      const k = pop !== undefined ? 1 + 0.35 * Math.max(0, 1 - (t - pop) / 0.35) : 1;
      const sway = c.ripe && !ctx.reducedMotion ? Math.sin(t * 2 + c.i) * 0.02 : 0;
      const grey = c.paused ? 0.45 : 0;
      if (look.bulb) {
        M.compose(P.set(c.x + 0.5, c.y + look.bulb[1] * 0.6 + sway, c.z + 0.5), Q.identity(), S.set(look.bulb[0] * k, look.bulb[1] * k, look.bulb[2] * k));
        bulbs.push(M, C.set(look.bulbColor).lerp(C.clone().set(0x9a9a9a), grey));
      }
      if (look.leaf > 0) {
        const h = look.leaf * (c.paused ? 0.8 : 1) * k;
        M.compose(P.set(c.x + 0.5, c.y + h / 2 + (look.bulb && c.ripe ? look.bulb[1] : 0), c.z + 0.5), Q.identity(), S.set(1, h, 1));
        leaves.push(M, C.set(look.leafColor).lerp(C.clone().set(0x8a8a7a), grey));
      }
    }
    bulbs.end(); leaves.end();
  };
  return {
    object,
    setCrop(c) { crops.set(c.i, c); dirty = true; },
    removeCrop(i) { if (crops.delete(i)) dirty = true; },
    onVerb(verb, i) { if (verb === 'plant' || verb === 'water') { bob.set(i, lastT); dirty = true; } },
    update(_dt, t) {
      lastT = t;
      for (const [i, t0] of bob) if (t - t0 > 0.4) { bob.delete(i); dirty = true; }
      const animating = bob.size > 0 || (!ctx.reducedMotion && [...crops.values()].some((c) => c.ripe));
      if (dirty || animating) { dirty = false; rebuild(t); }
    },
    dispose() { bulbs.dispose(); leaves.dispose(); mat.dispose(); },
  };
}

/** Day/night keys (minute of day → sun, hemi, sky). A plain ramp; the Artisan's driver replaces it. */
const KEYS: { m: number; sun: number; hemi: number; sunC: number; sky: number }[] = [
  { m: 0, sun: 0.25, hemi: 0.45, sunC: 0x8fa6d8, sky: 0x26304a },
  { m: 300, sun: 0.3, hemi: 0.5, sunC: 0x9fb0d8, sky: 0x33405e },
  { m: 390, sun: 1.6, hemi: 1.0, sunC: 0xffd7a8, sky: 0xe9d6c4 },
  { m: 720, sun: 2.4, hemi: 1.25, sunC: 0xfff0cd, sky: 0xd7e6e4 },
  { m: 1020, sun: 2.2, hemi: 1.15, sunC: 0xffe2b0, sky: 0xe8dcc8 },
  { m: 1170, sun: 1.2, hemi: 0.85, sunC: 0xffa36b, sky: 0xd99a7c },
  { m: 1260, sun: 0.45, hemi: 0.55, sunC: 0x9fb0e0, sky: 0x4a4f72 },
  { m: 1440, sun: 0.25, hemi: 0.45, sunC: 0x8fa6d8, sky: 0x26304a },
];

export function createPlaceholderLighting(ctx: FarmRenderContext): LightingDriver {
  const base = { sun: ctx.sun.intensity, hemi: ctx.hemi.intensity, sunC: ctx.sun.color.clone(), sky: ctx.background.clone(), fog: ctx.fog.color.clone() };
  const a = new Color(), b = new Color();
  let tod = 720;
  return {
    setClock(c: ClockSample) { tod = c.timeOfDay; },
    update() {
      let k = 0;
      while (k < KEYS.length - 2 && KEYS[k + 1]!.m <= tod) k++;
      const k0 = KEYS[k]!, k1 = KEYS[k + 1]!;
      const f = Math.min(1, Math.max(0, (tod - k0.m) / (k1.m - k0.m)));
      ctx.sun.intensity = k0.sun + (k1.sun - k0.sun) * f;
      ctx.hemi.intensity = k0.hemi + (k1.hemi - k0.hemi) * f;
      ctx.sun.color.copy(a.set(k0.sunC).lerp(b.set(k1.sunC), f));
      ctx.background.copy(a.set(k0.sky).lerp(b.set(k1.sky), f));
      ctx.fog.color.copy(ctx.background);
    },
    dispose() {
      ctx.sun.intensity = base.sun; ctx.hemi.intensity = base.hemi; ctx.sun.color.copy(base.sunC);
      ctx.background.copy(base.sky); ctx.fog.color.copy(base.fog);
    },
  };
}
