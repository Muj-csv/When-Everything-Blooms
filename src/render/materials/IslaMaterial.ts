/**
 * IslaMaterial v0 (spike S2). The one shader every Isla mesh uses (ARCHITECTURE §16).
 *
 * Look: wrapped Lambert in 3 soft bands, shade lerped toward the region's shadow tint,
 * hemisphere fill by normal.y, rim light, felt grain, grade (saturation / lift / gain),
 * height fog + distance fog toward the camera target (horizon colour = fog colour), and
 * the phone "lens haze" at the top and bottom of the screen (ART_DIRECTION §4.1).
 * No three.js lights, no fog, no post: everything comes from shared uniforms.
 *
 * ── Uniforms the region / season / clock systems feed (all on the shared object) ──
 *  per frame (render loop)       uTime, uFogTarget (camera look target), uResolution (drawing-buffer px)
 *  per grade (lighting(minute, effectiveSeason, weather) → applyGrade)
 *                                uKeyDir, uKeyColor, uKeyIntensity, uSkyColor, uGroundColor, uFill,
 *                                uShadowTint, uShadowTintAmt, uShadeLevel, uRimColor, uRimStrength,
 *                                uSaturation, uLift, uGain, uFogColor, uFogHeightDensity, uFogBase,
 *                                uFogHeight, uFogDistStart, uFogDistEnd, uFogMax, uHeld
 *  NOT consumed by v0 (reserved names, v1 per ARCHITECTURE §10/§12, ART_DIRECTION §3):
 *                                uSeason[8] row table + uRegionMap (R8, world XZ), uFxTable + uFxMap,
 *                                uWave (Exhale origin/radius/width), uLamps[4], uCloudNoise (grain + cloud shadow),
 *                                uWind. v0 grades one region at a time via applyGrade().
 *
 * Defines (tier features, compiled per permutation): ISLA_VCOL (vec4 aCol: rgb albedo, a = unlit mix),
 * ISLA_MAP (uAtlas via uv), ISLA_RIM, ISLA_GRAIN, ISLA_HAZE, ISLA_BLOB (radial contact blob, transparent).
 * v0.2 (D-038, characters only):
 *   ISLA_RAMP  flat 4-band hue-shifted ramps. vec4 aPart = (ramp row, crease [2 = soft], unlit, ink weight); the
 *              band comes from wrapped N·L against uBands, a crease (bevel/sharp profile edge) lifts a lit
 *              band by one, a grazing backlit shadow lifts to mid (separation from the ground). The band
 *              colour is read from a RampAtlas row and output flat, then graded/fogged like the world.
 *   ISLA_INK   inverted-hull ink pass (BackSide): pushes vertices along the skinned smooth normal
 *              (aSmoothN) by uInkPx drawing-buffer pixels; colour = the row's shadow band darkened toward
 *              uInkColor (sel-out style), so ink is never the reserved interact.ink / actor.xray tokens.
 * v0.3 (Round A of 0.3, Artisan):
 *   uExposure  shared clock tint (vec3 multiply, 1 = day) written by the LightingDriver (render/lighting), applied to
 *              every path before fog, so characters and crops darken and cool with the pack world at dusk/night.
 *   uNightGlow shared 0..1 night factor (Moonbean pods, ART_DIRECTION §7); uTwos = time on twos (15 poses/s);
 *              uMotion = 1 normal, 0 reduced motion (wind ×0.3, no hop, static sparkle).
 *   ISLA_CROP  instanced crops (render/crops): every keyframe of a crop is merged into one geometry; vertices whose
 *              aCrop.x (keyframe) differs from the instance's iCrop.x collapse, so a crop type costs ONE draw per chunk.
 *              aCrop = (keyframe, sway weight, kind 0 body / 1 glow / 2 sparkle / 3 soft glow (40%), hull). The ink hull is baked into
 *              the same geometry (flipped winding, hull = 1), pushed out in screen pixels like ISLA_INK: no 2nd draw.
 *              iCrop = (keyframe, phase, flags: 1 thirsty droop, 2 ready hop + sparkle, 4 glow allowed, unused).
 * Skinning and instancing come from three's own USE_SKINNING / USE_INSTANCING.
 */
import {
  BackSide,
  Color,
  type ColorRepresentation,
  DoubleSide,
  FrontSide,
  type IUniform,
  ShaderMaterial,
  type Side,
  type Texture,
  Vector2,
  Vector3,
} from 'three';
import { RampAtlas } from './ramps';

/** One light/grade row. Hex strings so it can live in data/lighting.ts later. */
export interface IslaGrade {
  keyDir: [number, number, number];
  keyColor: string;
  keyIntensity: number;
  skyColor: string;
  groundColor: string;
  fill: number;
  shadowTint: string;
  shadowTintAmt: number;
  shadeLevel: number;
  rimColor: string;
  rimStrength: number;
  saturation: number;
  lift: number;
  gain: number;
  fogColor: string;
  fogHeightDensity: number;
  fogBase: number;
  fogHeight: number;
  fogDistStart: number;
  fogDistEnd: number;
  fogMax: number;
  held: number;
  /** Sky gradient for the page/sky dome, top → horizon. Not a shader uniform. */
  sky: [string, string];
}

/** Hub day (10:00–15:00) and spring held (the hour before the first rain), from ART_DIRECTION §2, §4.2. */
export const GRADES = {
  hubDay: {
    keyDir: [-0.62, 0.74, 0.1], keyColor: '#fff0cd', keyIntensity: 1.04,
    skyColor: '#d4ece6', groundColor: '#c9b48c', fill: 0.28,
    shadowTint: '#4b4f7a', shadowTintAmt: 0.5, shadeLevel: 0.84,
    rimColor: '#fff4dc', rimStrength: 0.34,
    saturation: 1.0, lift: 0.015, gain: 1.0,
    fogColor: '#e6efe9', fogHeightDensity: 0.0, fogBase: 0, fogHeight: 1,
    fogDistStart: 7, fogDistEnd: 22, fogMax: 0.85, held: 0,
    sky: ['#c5e9e2', '#f4ecd2'],
  },
  springHeld: {
    keyDir: [-0.35, 0.85, 0.35], keyColor: '#efe4f4', keyIntensity: 0.74,
    skyColor: '#dcd0ea', groundColor: '#b3a3bf', fill: 0.42,
    shadowTint: '#6b6390', shadowTintAmt: 0.5, shadeLevel: 0.9,
    rimColor: '#efe6fa', rimStrength: 0.42,
    saturation: 1.0, lift: 0.02, gain: 1.0,
    fogColor: '#d9cfe6', fogHeightDensity: 0.14, fogBase: 0.0, fogHeight: 0.35,
    fogDistStart: 6.5, fogDistEnd: 19, fogMax: 0.78, held: 1,
    sky: ['#8f86b0', '#cfc3dc'],
  },
} satisfies Record<string, IslaGrade>;

type U<T> = IUniform<T>;
export interface IslaSharedUniforms {
  [k: string]: IUniform;
  uTime: U<number>; uResolution: U<Vector2>; uFogTarget: U<Vector3>;
  uKeyDir: U<Vector3>; uKeyColor: U<Color>; uKeyIntensity: U<number>;
  uSkyColor: U<Color>; uGroundColor: U<Color>; uFill: U<number>;
  uShadowTint: U<Color>; uShadowTintAmt: U<number>; uShadeLevel: U<number>;
  uRimColor: U<Color>; uRimStrength: U<number>;
  uSaturation: U<number>; uLift: U<number>; uGain: U<number>;
  uFogColor: U<Color>; uFogHeightDensity: U<number>; uFogBase: U<number>; uFogHeight: U<number>;
  uFogDistStart: U<number>; uFogDistEnd: U<number>; uFogMax: U<number>;
  uHeld: U<number>; uGrain: U<number>; uHaze: U<number>;
  uBandA: U<number>; uBandB: U<number>; uBandSoft: U<number>;
  /** ISLA_RAMP thresholds on wrapped N·L: shadow | mid | light | highlight. */
  uBands: U<Vector3>; uRimBand: U<number>;
  /** ISLA_INK: outline width in drawing-buffer px, ink base colour, how dark the sel-out shadow goes. */
  uInkPx: U<number>; uInkColor: U<Color>; uInkDarken: U<number>;
  /** ISLA_INK: hull pushed this far (m) away from the camera so it never pokes through overlapping parts. */
  uInkPush: U<number>;
  /** Clock tint multiply (LightingDriver); (1,1,1) = no change. */
  uExposure: U<Color>;
  /** 0 day … 1 night: Moonbean glow, window glows. */
  uNightGlow: U<number>;
  /** Seconds, quantised to twos (15 poses/s), for crop sway and hops. */
  uTwos: U<number>;
  /** 1 = normal motion, 0 = reduced motion. */
  uMotion: U<number>;
}

/**
 * The hub clock's light, shared by EVERY IslaShared (characters, crops, labs): the LightingDriver
 * (render/lighting/farmLighting.ts) writes these two IUniform objects once per frame, so characters and crops
 * follow the clock without the driver needing a handle on each actor layer. Labs and the icon renderer that never
 * run a driver keep the defaults (day: no tint, no glow).
 */
export const ISLA_CLOCK: { uExposure: IUniform<Color>; uNightGlow: IUniform<number> } = {
  uExposure: { value: new Color(1, 1, 1) },
  uNightGlow: { value: 0 },
};

/** Shared uniform objects: every material spreads these same IUniform objects, so updates are O(1). */
export interface IslaShared {
  uniforms: IslaSharedUniforms;
  /** Ramp atlases re-derived on every applyGrade (shadow tint + key colour feed the hue shift). */
  rampAtlases: Set<RampAtlas>;
}

export function createIslaShared(grade: IslaGrade = GRADES.hubDay): IslaShared {
  const u: IslaSharedUniforms = {
    uTime: { value: 0 }, uResolution: { value: new Vector2(1280, 720) }, uFogTarget: { value: new Vector3() },
    uKeyDir: { value: new Vector3(0, 1, 0) }, uKeyColor: { value: new Color() }, uKeyIntensity: { value: 1 },
    uSkyColor: { value: new Color() }, uGroundColor: { value: new Color() }, uFill: { value: 0.3 },
    uShadowTint: { value: new Color() }, uShadowTintAmt: { value: 0.35 }, uShadeLevel: { value: 0.8 },
    uRimColor: { value: new Color() }, uRimStrength: { value: 0.3 },
    uSaturation: { value: 1 }, uLift: { value: 0 }, uGain: { value: 1 },
    uFogColor: { value: new Color() }, uFogHeightDensity: { value: 0 }, uFogBase: { value: 0 }, uFogHeight: { value: 1 },
    uFogDistStart: { value: 10 }, uFogDistEnd: { value: 30 }, uFogMax: { value: 0.8 },
    uHeld: { value: 0 }, uGrain: { value: 0.03 }, uHaze: { value: 1 },
    uBandA: { value: 0.4 }, uBandB: { value: 0.66 }, uBandSoft: { value: 0.08 },
    uBands: { value: new Vector3(0.38, 0.6, 0.9) }, uRimBand: { value: 0.62 },
    uInkPx: { value: 1.5 }, uInkColor: { value: new Color('#2e2230') }, uInkDarken: { value: 0.55 }, uInkPush: { value: 0.02 },
    uExposure: ISLA_CLOCK.uExposure, uNightGlow: ISLA_CLOCK.uNightGlow, uTwos: { value: 0 }, uMotion: { value: 1 },
  };
  const shared: IslaShared = { uniforms: u, rampAtlases: new Set() };
  applyGrade(shared, grade);
  return shared;
}

export function applyGrade(shared: IslaShared, g: IslaGrade): void {
  const u = shared.uniforms;
  u.uKeyDir.value.set(...g.keyDir).normalize();
  u.uKeyColor.value.set(g.keyColor);
  u.uKeyIntensity.value = g.keyIntensity;
  u.uSkyColor.value.set(g.skyColor);
  u.uGroundColor.value.set(g.groundColor);
  u.uFill.value = g.fill;
  u.uShadowTint.value.set(g.shadowTint);
  u.uShadowTintAmt.value = g.shadowTintAmt;
  u.uShadeLevel.value = g.shadeLevel;
  u.uRimColor.value.set(g.rimColor);
  u.uRimStrength.value = g.rimStrength;
  u.uSaturation.value = g.saturation;
  u.uLift.value = g.lift;
  u.uGain.value = g.gain;
  u.uFogColor.value.set(g.fogColor);
  u.uFogHeightDensity.value = g.fogHeightDensity;
  u.uFogBase.value = g.fogBase;
  u.uFogHeight.value = g.fogHeight;
  u.uFogDistStart.value = g.fogDistStart;
  u.uFogDistEnd.value = g.fogDistEnd;
  u.uFogMax.value = g.fogMax;
  u.uHeld.value = g.held;
  for (const a of shared.rampAtlases) a.setLight({ shadowTint: g.shadowTint, keyColor: g.keyColor });
}

/** Create a ramp atlas that follows this shared grade. */
export function createRampAtlas(shared: IslaShared, grade: IslaGrade = GRADES.hubDay): RampAtlas {
  const a = new RampAtlas();
  a.setLight({ shadowTint: grade.shadowTint, keyColor: grade.keyColor });
  shared.rampAtlases.add(a);
  return a;
}

export interface IslaMaterialOptions {
  shared: IslaShared;
  /** Pack atlas (ISLA_MAP). One material instance per atlas + variant. */
  atlas?: Texture | null;
  /** Region/atlas variant key, e.g. 'hub', 'spring'. Part of the cache key. */
  variant?: string;
  vertexColors?: boolean;
  color?: ColorRepresentation;
  rim?: boolean;
  grain?: boolean;
  haze?: boolean;
  blob?: boolean;
  doubleSided?: boolean;
  opacity?: number;
  defines?: Record<string, string | number | boolean>;
  /** ISLA_RAMP: flat hue-shifted bands from this atlas (characters, code-built props). */
  ramps?: RampAtlas;
  /** ISLA_INK: the inverted-hull outline pass for the same geometry (needs `ramps`). */
  ink?: boolean;
  /** Extra per-material uniforms (e.g. a crop's sparkle pivot). Part of the cache key via `cacheKey`. */
  uniforms?: Record<string, IUniform>;
  cacheKey?: string;
}

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#ifdef ISLA_VCOL
attribute vec4 aCol;
#endif
varying vec4 vCol;
varying vec3 vPosW;
varying vec3 vNormalW;
varying vec3 vObjPos;
varying vec2 vUv;
#ifdef ISLA_RAMP
attribute vec4 aPart;
varying vec4 vPart;
#endif
#ifdef ISLA_INK
attribute vec3 aSmoothN;
uniform float uInkPx;
uniform float uInkMul;
uniform float uInkPush;
uniform vec2 uResolution;
#endif
#ifdef ISLA_CROP
attribute vec4 aCrop;
attribute vec3 aSmoothN;
attribute vec4 iCrop;
uniform float uTwos; uniform float uMotion; uniform float uInkPx; uniform float uInkPush; uniform vec2 uResolution;
uniform vec3 uSparkle; uniform float uSway;
varying float vHull; varying float vGlow; varying float vSpark; varying float vPhase;
#endif
void main() {
  #include <beginnormal_vertex>
#ifdef ISLA_INK
  objectNormal = aSmoothN;
#endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
#ifdef ISLA_CROP
  // Keyframe select: vertices of the other keyframes collapse to a point (degenerate, rasterise nothing).
  bool cropOn = abs(aCrop.x - iCrop.x) < 0.5;
  float cflags = iCrop.z;
  float thirsty = mod(cflags, 2.0);
  float ready = mod(floor(cflags / 2.0), 2.0);
  float glowOk = mod(floor(cflags / 4.0), 2.0);
  vHull = aCrop.w; vGlow = (aCrop.z > 0.5 && aCrop.z < 1.5 ? 1.0 : (aCrop.z > 2.5 ? 0.4 : 0.0)) * glowOk; vSpark = aCrop.z > 1.5 && aCrop.z < 2.5 ? 1.0 : 0.0; vPhase = iCrop.y;
  float tw = uTwos + iCrop.y * 7.0;
  // Sway on twos (ART §10: wind 30% under reduced motion): x leans, z a little, weighted by height.
  float sw = aCrop.y * uSway * mix(0.3, 1.0, uMotion);
  transformed.x += sw * (sin(tw * 1.7) * 0.75 + sin(tw * 3.1 + 1.3) * 0.25);
  transformed.z += sw * 0.35 * sin(tw * 1.3 + 0.7);
  // Paused (thirsty / no sky): the plant slumps toward the viewer and spreads a little (GAME_DESIGN: droop);
  // rigid parts (mound, stake) and the sparkle stay put.
  if (thirsty > 0.5 && vSpark < 0.5 && aCrop.y > 0.0) { transformed.z += transformed.y * 0.3; transformed.x *= 1.08; transformed.y *= 0.86; }
  // Ready: a small hop every 3.2 s (anticipation squash → stretch → settle); none under reduced motion.
  if (ready > 0.5 && vSpark < 0.5 && uMotion > 0.5) {
    float h = mod(tw * 0.3125, 1.0) * 3.2; // seconds into this cycle
    float s = 1.0;
    if (h < 0.12) s = 1.0 - 0.07 * sin(h / 0.12 * 1.5708);
    else if (h < 0.36) s = 0.93 + 0.13 * sin((h - 0.12) / 0.24 * 3.1416) + 0.07 * (h - 0.12) / 0.24;
    else if (h < 0.7) s = 1.0 + 0.03 * cos((h - 0.36) / 0.34 * 4.712) * (1.0 - (h - 0.36) / 0.34);
    transformed.y *= s; transformed.xz *= 1.0 + (1.0 - s) * 0.5;
  }
  // Sparkle: a slow twinkle (scale about its pivot); static under reduced motion.
  if (vSpark > 0.5) {
    float k = uMotion > 0.5 ? 0.8 + 0.28 * sin(tw * 2.2) : 1.0;
    transformed = uSparkle + (transformed - uSparkle) * k * ready;
  }
  // Harvest pop (iCrop.w = start time on the uTwos clock, 0 = none): anticipation squash 100 ms → release, a
  // stretched hop up 0.42 m (ease-out) → settle at the apex, then it shrinks away into the bag. Reduced motion:
  // a 200 ms shrink in place.
  if (iCrop.w > 0.0) {
    float p = max(0.0, uTwos - iCrop.w);
    if (uMotion < 0.5) {
      transformed *= clamp(1.0 - p / 0.2, 0.0, 1.0);
    } else {
      float sy = 1.0, sxz = 1.0, lift = 0.0, gone = 1.0;
      if (p < 0.1) { float a = sin(p / 0.1 * 1.5708); sy = 1.0 - 0.18 * a; sxz = 1.0 + 0.1 * a; }
      else if (p < 0.32) { float a = (p - 0.1) / 0.22; float e = 1.0 - (1.0 - a) * (1.0 - a); sy = 0.82 + 0.4 * sin(a * 3.1416 * 0.75); sxz = 1.1 - 0.2 * e; lift = 0.42 * e; }
      else { float a = clamp((p - 0.32) / 0.28, 0.0, 1.0); sy = 1.0 + 0.06 * cos(a * 6.2832) * (1.0 - a); sxz = 0.92 + 0.08 * a; lift = 0.42 + 0.06 * a; gone = 1.0 - smoothstep(0.45, 1.0, a); }
      transformed.y *= sy * gone; transformed.xz *= sxz * gone; transformed.y += lift;
    }
  }
  if (!cropOn) transformed = vec3(0.0);
#endif
  vObjPos = transformed;
  #include <skinning_vertex>
#ifdef ISLA_VCOL
  vCol = aCol;
#else
  vCol = vec4(1.0, 1.0, 1.0, 0.0);
#endif
  vUv = uv;
  vec4 wp = vec4(transformed, 1.0);
  vec3 n = objectNormal;
#ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
  n = mat3(instanceMatrix) * n;
#endif
  wp = modelMatrix * wp;
#ifdef ISLA_INK
  wp.xyz += normalize(wp.xyz - cameraPosition) * uInkPush;
#endif
#ifdef ISLA_CROP
  if (aCrop.w > 0.5) wp.xyz += (isOrthographic ? normalize(-vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) : normalize(wp.xyz - cameraPosition)) * uInkPush;
#endif
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * wp;
#ifdef ISLA_RAMP
  vPart = aPart;
#endif
#ifdef ISLA_CROP
  if (aCrop.w > 0.5) {
    vec3 sn = aSmoothN;
  #ifdef USE_INSTANCING
    sn = mat3(instanceMatrix) * sn;
  #endif
    vec2 np = (projectionMatrix * viewMatrix * vec4(normalize(mat3(modelMatrix) * sn), 0.0)).xy * uResolution;
    float ln = length(np);
    vec2 dir = ln > 1e-6 ? np / ln : vec2(0.0);
    gl_Position.xy += dir * (uInkPx * 2.0 / uResolution) * gl_Position.w;
  }
#endif
#ifdef ISLA_INK
  // screen-constant hull: offset in pixels along the projected smooth normal
  vec2 np = (projectionMatrix * viewMatrix * vec4(vNormalW, 0.0)).xy * uResolution;
  float ln = length(np);
  vec2 dir = ln > 1e-6 ? np / ln : vec2(0.0);
  gl_Position.xy += dir * (uInkPx * uInkMul * 2.0 / uResolution) * gl_Position.w * aPart.w;
  if (aPart.w < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // decals carry no hull
#endif
}
`;

const FRAG = /* glsl */ `
#include <common>
uniform vec3 uBase; uniform float uOpacity;
#ifdef ISLA_MAP
uniform sampler2D uAtlas;
#endif
uniform float uTime; uniform vec2 uResolution; uniform vec3 uFogTarget;
uniform vec3 uKeyDir; uniform vec3 uKeyColor; uniform float uKeyIntensity;
uniform vec3 uSkyColor; uniform vec3 uGroundColor; uniform float uFill;
uniform vec3 uShadowTint; uniform float uShadowTintAmt; uniform float uShadeLevel;
uniform vec3 uRimColor; uniform float uRimStrength;
uniform float uSaturation; uniform float uLift; uniform float uGain;
uniform vec3 uFogColor; uniform float uFogHeightDensity; uniform float uFogBase; uniform float uFogHeight;
uniform float uFogDistStart; uniform float uFogDistEnd; uniform float uFogMax;
uniform float uHeld; uniform float uGrain; uniform float uHaze;
uniform float uBandA; uniform float uBandB; uniform float uBandSoft;
uniform vec3 uExposure; uniform float uNightGlow;
#ifdef ISLA_CROP
uniform vec3 uGlowColor; uniform vec3 uSparkColor; uniform float uMotion;
varying float vHull; varying float vGlow; varying float vSpark; varying float vPhase;
#endif
varying vec4 vCol; varying vec3 vPosW; varying vec3 vNormalW; varying vec3 vObjPos; varying vec2 vUv;
#ifdef ISLA_RAMP
uniform sampler2D uRamp; uniform float uRampRows; uniform vec3 uBands; uniform float uRimBand;
uniform vec3 uInkColor; uniform float uInkDarken;
#ifdef ISLA_INK_FLAT
uniform vec3 uInkFlat;
#endif
varying vec4 vPart;
vec3 rampCol(float band) { return texture2D(uRamp, vec2((band + 0.5) / 4.0, (floor(vPart.x + 0.5) + 0.5) / uRampRows)).rgb; }
#endif

float islaHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float islaNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(islaHash(i), islaHash(i + vec3(1,0,0)), f.x), mix(islaHash(i + vec3(0,1,0)), islaHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(islaHash(i + vec3(0,0,1)), islaHash(i + vec3(1,0,1)), f.x), mix(islaHash(i + vec3(0,1,1)), islaHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

vec3 islaFog(vec3 col) {
  float hf = uFogHeightDensity * (1.0 - smoothstep(uFogBase, uFogBase + uFogHeight, vPosW.y));
  float df = smoothstep(uFogDistStart, uFogDistEnd, distance(vPosW.xz, uFogTarget.xz));
  float f = min(max(hf, df), uFogMax);
  return mix(col, uFogColor, f);
}

void main() {
#ifdef ISLA_BLOB
  float r = length(vUv - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.15, 1.0, r)) * uOpacity;
  vec3 bc = islaFog(uShadowTint * uBase);
  gl_FragColor = vec4(bc, a);
#elif defined(ISLA_INK)
#ifdef ISLA_INK_FLAT
  vec3 col = uInkFlat;
#else
  vec3 col = mix(rampCol(0.0) * uInkDarken, uInkColor, 0.5);
#endif
  col *= uExposure;
  col = islaFog(col);
  gl_FragColor = vec4(col, 1.0);
#elif defined(ISLA_RAMP)
#ifdef ISLA_CROP
  if (vHull > 0.5) {
    vec3 ic = mix(rampCol(0.0) * uInkDarken, uInkColor, 0.5);
    if (vSpark > 0.5) ic = mix(uInkColor, uSparkColor, 0.25);
    ic *= mix(uExposure, vec3(1.0), 0.35 * vGlow * uNightGlow);
    gl_FragColor = vec4(islaFog(ic), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
#endif
  vec3 N = normalize(vNormalW);
  N = gl_FrontFacing ? N : -N;
  vec3 V = normalize(cameraPosition - vPosW);
  float w = dot(N, normalize(uKeyDir)) * 0.5 + 0.5;
  float b = w < uBands.x ? 0.0 : (w < uBands.y ? 1.0 : (w < uBands.z ? 2.0 : 3.0));
  if (vPart.y > 1.5) b = clamp(b, 1.0, 2.0); // soft parts (faces, hands): mid ↔ light only, no hard terminator
  else if (vPart.y > 0.5 && b > 0.5) b = min(3.0, b + 1.0); // crease highlight on lit bevels / sharp profile edges
#ifdef ISLA_RIM
  float rim = 1.0 - saturate(dot(N, V));
  if (b < 0.5 && rim > uRimBand) b = 1.0; // bounce: the shadow side's silhouette lifts to mid
#endif
  if (vPart.z > 0.5) b = 2.0; // unlit decals (eyes, cheeks) show their token band
  vec3 col = rampCol(b) * (0.8 + 0.2 * uKeyIntensity);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, uSaturation);
  col = col * uGain + uLift * (1.0 - col);
  col *= uExposure;
#ifdef ISLA_CROP
  // Moonbean glow (glow.wonder): only at night, a 4 s breath with per-instance phase (steady under reduced motion).
  float pulse = uMotion > 0.5 ? 0.82 + 0.18 * sin(uTime * 1.5708 + vPhase * 6.2832) : 0.9;
  col = mix(col, uGlowColor * (0.75 + 0.45 * pulse), vGlow * uNightGlow);
  if (vSpark > 0.5) col = uSparkColor * mix(uExposure, vec3(1.0), 0.5);
#endif
  col = islaFog(col);
#ifdef ISLA_HAZE
  float sy = gl_FragCoord.y / uResolution.y;
  float e = (1.0 - smoothstep(0.0, 0.18, min(sy, 1.0 - sy))) * uHaze;
  col = mix(col, vec3(0.5) + (col - vec3(0.5)) * 0.88, e);
  col = mix(col, uFogColor, 0.08 * e);
#endif
  gl_FragColor = vec4(col, uOpacity);
#else
  vec3 albedo = uBase * vCol.rgb;
#ifdef ISLA_MAP
  albedo *= texture2D(uAtlas, vUv).rgb;
#endif
  vec3 N = normalize(vNormalW);
  N = gl_FrontFacing ? N : -N;
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uKeyDir);
  float w = dot(N, L) * 0.5 + 0.5;
  float band = 0.5 * smoothstep(uBandA - uBandSoft, uBandA + uBandSoft, w)
             + 0.5 * smoothstep(uBandB - uBandSoft, uBandB + uBandSoft, w);
  vec3 hemi = mix(uGroundColor, uSkyColor, N.y * 0.5 + 0.5);
  vec3 shadeL = mix(hemi, uShadowTint, uShadowTintAmt) * uShadeLevel;
  vec3 keyL = hemi * uFill + uKeyColor * uKeyIntensity;
  vec3 col = albedo * mix(shadeL, keyL, band);
#ifdef ISLA_RIM
  float ndv = saturate(dot(N, V));
  float rim = pow(1.0 - ndv, 3.0);
  float back = 0.45 + 0.55 * saturate(dot(-V, L));
  col += rim * back * uRimStrength * uRimColor * (0.35 + 0.65 * albedo);
#endif
  col = mix(col, albedo, vCol.a);
  col *= uExposure;
#ifdef ISLA_GRAIN
  float g = islaNoise(vObjPos * 38.0) * 0.6 + islaNoise(vObjPos * 91.0) * 0.4;
  col *= 1.0 + (g - 0.5) * 2.0 * uGrain;
#endif
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, uSaturation);
  col = col * uGain + uLift * (1.0 - col);
  col = islaFog(col);
#ifdef ISLA_HAZE
  float sy = gl_FragCoord.y / uResolution.y;
  float e = (1.0 - smoothstep(0.0, 0.18, min(sy, 1.0 - sy))) * uHaze;
  col = mix(col, vec3(0.5) + (col - vec3(0.5)) * 0.88, e);
  col = mix(col, uFogColor, 0.08 * e);
#endif
  gl_FragColor = vec4(col, uOpacity);
#endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const cache = new Map<string, ShaderMaterial>();

/** The only way a mesh gets a material. Cached: one instance per (atlas, variant, features). */
export function createIslaMaterial(opts: IslaMaterialOptions): ShaderMaterial {
  const rim = opts.rim ?? true;
  const grain = opts.grain ?? true;
  const haze = opts.haze ?? true;
  const key = [
    opts.atlas?.uuid ?? '-', opts.variant ?? 'base', opts.vertexColors ? 'v' : '', rim ? 'r' : '', grain ? 'g' : '',
    haze ? 'h' : '', opts.blob ? 'b' : '', opts.doubleSided ? 'd' : '', new Color(opts.color ?? '#ffffff').getHexString(),
    opts.opacity ?? 1, JSON.stringify(opts.defines ?? {}), opts.ramps ? `ramp${opts.ramps.texture.uuid}` : '', opts.ink ? 'ink' : '',
    opts.cacheKey ?? '',
  ].join('|');
  const hit = cache.get(key);
  if (hit) return hit;

  const defines: Record<string, string | number | boolean> = { ...opts.defines };
  if (opts.vertexColors) defines.ISLA_VCOL = 1;
  if (opts.atlas) defines.ISLA_MAP = 1;
  if (rim) defines.ISLA_RIM = 1;
  if (grain) defines.ISLA_GRAIN = 1;
  if (haze) defines.ISLA_HAZE = 1;
  if (opts.blob) defines.ISLA_BLOB = 1;
  if (opts.ramps) defines.ISLA_RAMP = 1;
  if (opts.ramps && opts.ink) defines.ISLA_INK = 1;

  const side: Side = opts.ink ? BackSide : opts.doubleSided ? DoubleSide : FrontSide;
  const mat = new ShaderMaterial({
    name: `IslaMaterial:${opts.variant ?? 'base'}`,
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines,
    uniforms: {
      ...opts.shared.uniforms,
      uBase: { value: new Color(opts.color ?? '#ffffff') },
      uOpacity: { value: opts.opacity ?? 1 },
      uAtlas: { value: opts.atlas ?? null },
      uRamp: { value: opts.ramps?.texture ?? null },
      uRampRows: { value: RampAtlas.MAX_ROWS },
      uInkMul: { value: 1 },
      ...opts.uniforms,
    },
    side,
    transparent: !!opts.blob || (opts.opacity ?? 1) < 1,
    depthWrite: !opts.blob,
  });
  cache.set(key, mat);
  return mat;
}

/**
 * A flat-colour, wider hull drawn behind the ink hull: a light halo that keeps a dark-on-dark actor
 * (the player on tilled soil, red roofs, grey stone) findable. Built from the ink material, sharing all
 * its uniforms (so grade, DPR and fog follow), with its own width multiplier, colour and depth push.
 */
const haloCache = new WeakMap<ShaderMaterial, ShaderMaterial>();
export function createInkHalo(ink: ShaderMaterial, opts: { widthMul?: number; color?: string; push?: number } = {}): ShaderMaterial {
  const hit = haloCache.get(ink);
  if (hit) return hit;
  const mat = new ShaderMaterial({
    name: `${ink.name}:halo`,
    vertexShader: ink.vertexShader,
    fragmentShader: ink.fragmentShader,
    defines: { ...ink.defines, ISLA_INK_FLAT: 1 },
    uniforms: {
      ...ink.uniforms,
      uInkMul: { value: opts.widthMul ?? 1.9 },
      uInkPush: { value: opts.push ?? 0.04 },
      uInkFlat: { value: new Color(opts.color ?? '#fbefc8') },
    },
    side: ink.side,
  });
  haloCache.set(ink, mat);
  return mat;
}

/** Per-frame inputs. Call once per frame, not per material. */
export function updateIslaFrame(shared: IslaShared, time: number, fogTarget: Vector3, bufferW: number, bufferH: number): void {
  shared.uniforms.uTime.value = time;
  shared.uniforms.uFogTarget.value.copy(fogTarget);
  shared.uniforms.uResolution.value.set(bufferW, bufferH);
}
