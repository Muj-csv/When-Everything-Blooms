/**
 * Hub clock LightingDriver (render contract farm.ts; ART_DIRECTION §4.2). Each frame it samples CLOCK_KEYS at the
 * clock minute and writes values into what the app already owns: the sun (colour, intensity, direction), the
 * hemisphere fill, fog + background, and the global IslaMaterial clock uniforms (ISLA_CLOCK: exposure for
 * characters and crops, nightGlow for Moonbean). It adds no lights and changes no programs, so pack materials,
 * terrain and IslaMaterial all follow it for free.
 *
 * Extra draws: 1 (the window-glow card mesh, visible only while `windows` > 0 and a lit house is on screen).
 * Shadows: the sun direction moves with the clock; a refit is requested only when it has turned ≥ 1.5° (the app
 * caps refits at 4 Hz anyway), so a held clock costs nothing.
 * Reduced motion: day/night is kept (ART §10: functional and slow); the window flicker stops.
 */
import {
  AdditiveBlending, Box3, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, type Material, Matrix4,
  type Object3D, PlaneGeometry, ShaderMaterial, Vector3, Vector4,
} from 'three';
import type { ClockSample, CreateLightingDriver, FarmRenderContext, LightingDriver } from '../contracts/farm';
import { ISLA_CLOCK } from '../materials/IslaMaterial';
import { CLOCK_KEYS, type ClockKey, clockMinute, LIT_HOUSES } from './clockKeys';

/** The interpolated light at one minute. */
export interface ClockLight {
  sunColor: Color; sunIntensity: number; sunDir: Vector3;
  hemiSky: Color; hemiGround: Color; hemiIntensity: number;
  sky: Color; exposure: Color; night: number; windows: number;
}

export function emptyLight(): ClockLight {
  return {
    sunColor: new Color(), sunIntensity: 0, sunDir: new Vector3(0, 1, 0), hemiSky: new Color(), hemiGround: new Color(),
    hemiIntensity: 0, sky: new Color(), exposure: new Color(), night: 0, windows: 0,
  };
}

const ca = new Color(), cb = new Color(), va = new Vector3(), vb = new Vector3();
const lerpHex = (out: Color, a: string, b: string, t: number): Color => out.copy(ca.set(a)).lerp(cb.set(b), t);
/** Smooth in-out between keys, so a key is never a visible kink. */
const ease = (t: number): number => t * t * (3 - 2 * t);

/** Sample the keys at a clock minute (300 … 1560). Pure: tests and the lab call it directly. */
export function sampleClock(minute: number, out: ClockLight = emptyLight(), keys: readonly ClockKey[] = CLOCK_KEYS): ClockLight {
  let i = 0;
  while (i < keys.length - 2 && minute > keys[i + 1]!.minute) i++;
  const a = keys[i]!, b = keys[i + 1]!;
  const t = ease(Math.min(1, Math.max(0, (minute - a.minute) / (b.minute - a.minute))));
  lerpHex(out.sunColor, a.sun.color, b.sun.color, t);
  out.sunIntensity = a.sun.intensity + (b.sun.intensity - a.sun.intensity) * t;
  out.sunDir.copy(va.set(...a.sun.dir).normalize()).lerp(vb.set(...b.sun.dir).normalize(), t).normalize();
  lerpHex(out.hemiSky, a.hemi.sky, b.hemi.sky, t);
  lerpHex(out.hemiGround, a.hemi.ground, b.hemi.ground, t);
  out.hemiIntensity = a.hemi.intensity + (b.hemi.intensity - a.hemi.intensity) * t;
  lerpHex(out.sky, a.sky, b.sky, t);
  lerpHex(out.exposure, a.exposure, b.exposure, t);
  out.night = a.night + (b.night - a.night) * t;
  out.windows = a.windows + (b.windows - a.windows) * t;
  return out;
}

// ── window glow: one additive card mesh (warm façade wash + a light pool on the ground in front) ──
const MAX_GLOWS = 24;
const GLOW_VERT = /* glsl */ `
attribute vec4 iGlow; // x = kind (0 facade wash, 1 ground pool), y = phase, zw unused
varying vec2 vUv; varying float vKind; varying float vPhase;
void main() {
  vUv = uv; vKind = iGlow.x; vPhase = iGlow.y;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmount; uniform float uTime; uniform float uMotion;
varying vec2 vUv; varying float vKind; varying float vPhase;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p * vec2(1.0, vKind > 0.5 ? 1.0 : 1.35));
  float a = pow(max(0.0, 1.0 - r), vKind > 0.5 ? 1.6 : 2.2);
  float flicker = 1.0 + uMotion * 0.06 * sin(uTime * 2.3 + vPhase * 6.28) * sin(uTime * 3.7 + vPhase * 3.1);
  float k = (vKind > 0.5 ? 0.42 : 0.55) * uAmount * flicker;
  gl_FragColor = vec4(uColor * a * k, 1.0);
}`;

class WindowGlows {
  readonly mesh: InstancedMesh;
  private readonly mat: ShaderMaterial;
  private readonly attr: InstancedBufferAttribute;
  private readonly m4 = new Matrix4();
  private readonly src = new Matrix4();
  private readonly p = new Vector3();
  private readonly s4 = new Matrix4();
  private readonly box = new Box3();
  private houses: InstancedMesh[] = [];
  private scanAt = 0;

  constructor(private readonly scene: Object3D) {
    const g = new PlaneGeometry(1, 1);
    this.mat = new ShaderMaterial({
      name: 'isla-window-glow', vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG,
      uniforms: { uColor: { value: new Color('#ffc86b') }, uAmount: { value: 0 }, uTime: { value: 0 }, uMotion: { value: 1 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    this.mesh = new InstancedMesh(g, this.mat, MAX_GLOWS * 2);
    this.mesh.name = 'isla-window-glow';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.attr = new InstancedBufferAttribute(new Float32Array(MAX_GLOWS * 2 * 4), 4);
    g.setAttribute('iGlow', this.attr);
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.renderOrder = 2;
  }

  /** Lit-house meshes are found by name (PackPropsView names each `pack-<id>`); packs may load late, so rescan. */
  private scan(t: number): void {
    if (this.houses.length && t < this.scanAt) return;
    this.scanAt = t + 5;
    const found = new Map<string, InstancedMesh>();
    this.scene.traverse((o) => {
      const m = o as InstancedMesh;
      if (!m.isInstancedMesh) return;
      const id = m.name.startsWith('pack-') ? m.name.slice(5) : '';
      if (LIT_HOUSES.includes(id) && !found.has(id)) found.set(id, m);
    });
    this.houses = [...found.values()];
  }

  update(t: number, amount: number, motion: number): void {
    this.mat.uniforms.uAmount!.value = amount;
    this.mat.uniforms.uTime!.value = t;
    this.mat.uniforms.uMotion!.value = motion;
    if (amount < 0.01) { this.mesh.visible = false; return; }
    this.scan(t);
    let n = 0;
    const a = this.attr.array as Float32Array;
    for (const h of this.houses) {
      const g = h.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox!;
      // The pack view culls per instance and packs the visible ones first: exactly the houses on screen.
      for (let k = 0; k < h.count && n < MAX_GLOWS; k++) {
        h.getMatrixAt(k, this.src);
        // World box of this instance (any quarter-turn yaw): the façade is its +z face, toward the camera.
        this.box.copy(bb).applyMatrix4(this.src);
        const w = this.box.max.x - this.box.min.x, hgt = this.box.max.y - this.box.min.y;
        const front = this.box.max.z + 0.06;
        this.p.set((this.box.min.x + this.box.max.x) / 2, this.box.min.y, 0);
        const phase = ((this.p.x * 12.9898 + front * 78.233) % 1 + 1) % 1;
        // wash: an upright card on the front wall at window height
        this.m4.makeScale(w * 0.95, hgt * 0.45, 1).setPosition(this.p.x, this.p.y + hgt * 0.3, front);
        this.mesh.setMatrixAt(n * 2, this.m4);
        a.set([0, phase, 0, 0], n * 8);
        // pool: a flat ellipse on the ground spilling south from the door
        this.m4.makeRotationX(-Math.PI / 2).premultiply(this.s4.makeScale(w * 1.1, 1, 1.6)).setPosition(this.p.x, this.p.y + 0.03, front + 0.7);
        this.mesh.setMatrixAt(n * 2 + 1, this.m4);
        a.set([1, phase, 0, 0], n * 8 + 4);
        n++;
      }
    }
    this.mesh.count = n * 2;
    this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.attr.needsUpdate = true;
  }

  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as Material).dispose(); }
}

const REFIT_COS = Math.cos((1.5 * Math.PI) / 180);

export class ClockLightingDriver implements LightingDriver {
  readonly light = emptyLight();
  readonly glows: WindowGlows;
  private minute = 780;
  private t = 0;
  private readonly lastDir = new Vector3(0, 1, 0);
  private first = true;

  constructor(private readonly ctx: FarmRenderContext) {
    this.glows = new WindowGlows(ctx.scene);
    ctx.scene.add(this.glows.mesh);
  }

  setClock(c: ClockSample): void { this.minute = clockMinute(c.timeOfDay); }

  update(dtSec: number): void {
    this.t += dtSec;
    const L = sampleClock(this.minute, this.light);
    const { sun, hemi, fog, background, sunDir } = this.ctx;
    sun.color.copy(L.sunColor);
    sun.intensity = L.sunIntensity;
    hemi.color.copy(L.hemiSky);
    hemi.groundColor.copy(L.hemiGround);
    hemi.intensity = L.hemiIntensity;
    background.copy(L.sky);
    fog.color.copy(L.sky);
    ISLA_CLOCK.uExposure.value.copy(L.exposure);
    this.tintFog(L.exposure);
    ISLA_CLOCK.uNightGlow.value = L.night;
    if (this.first || L.sunDir.dot(this.lastDir) < REFIT_COS) {
      sunDir.copy(L.sunDir);
      this.lastDir.copy(L.sunDir);
      this.ctx.requestShadowRefit();
      this.first = false;
    }
    this.glows.update(this.t, L.windows, this.ctx.reducedMotion ? 0 : 1);
  }

  /**
   * The region-tint fog rows (uSeasonFog, uWaveFog) are absolute colours, so a held region's day mist would glow at
   * night. Multiply them by the clock exposure. Rows are written by others too (seasons.ts, the release tween):
   * whatever differs from what this driver last wrote is taken as the new base, so their writes always win.
   */
  private readonly fogBase: Vector4[] = [];
  private readonly fogLast: Vector4[] = [];
  private tintFog(e: Color): void {
    const rows = [...this.ctx.uniforms.uSeasonFog.value, this.ctx.uniforms.uWaveFog.value];
    rows.forEach((r, k) => {
      const base = (this.fogBase[k] ??= r.clone()), last = (this.fogLast[k] ??= r.clone());
      if (!r.equals(last)) base.copy(r);
      r.set(base.x * e.r, base.y * e.g, base.z * e.b, base.w);
      last.copy(r);
    });
  }

  dispose(): void {
    const rows = [...this.ctx.uniforms.uSeasonFog.value, this.ctx.uniforms.uWaveFog.value];
    rows.forEach((r, k) => { const b = this.fogBase[k]; if (b && this.fogLast[k]?.equals(r)) r.copy(b); });
    this.glows.dispose();
    ISLA_CLOCK.uExposure.value.setRGB(1, 1, 1);
    ISLA_CLOCK.uNightGlow.value = 0;
  }
}

export const createLightingDriver: CreateLightingDriver = (ctx) => new ClockLightingDriver(ctx);
