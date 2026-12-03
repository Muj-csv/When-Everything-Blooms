/**
 * SoilRenderer (render contract farm.ts): tilled, watered, frost-touched and planted soil as ONE InstancedMesh of
 * tile quads laid on the terrain's lifted soil top. The look is a shader on the stock MeshStandardMaterial (so the
 * sun, hemisphere, shadows, region tint, jar fx and the clock LightingDriver all apply exactly as on the terrain):
 *
 *  - Hoed rows: three ridges per tile running left-right (world x), continuous across tiles, with hand-hoed clod
 *    noise; the middle ridge is the crop row. The ridges bend the normal, so the low sun picks them out.
 *  - Connected field: each instance knows which of its 8 neighbours are tilled; only OPEN edges get the rounded
 *    loose-soil lip and its dark contact line, with rounded outer corners and quarter-round inner corners, so a
 *    field reads as one bed of rows, never a grid of squares.
 *  - Dry: matte + hairline cracks on the ridge tops. Watered: darker (soil.dry → soil.wet), no cracks, a cool
 *    sheen line on each crest and sparse droplet glints. Frost: a crystal hatch on the tile edges, a rime tint and
 *    glints. Planted: a soft contact shadow where the crop stands. None of these is colour-only (GAME_DESIGN §6).
 *  - Verb beats (onVerb): till = the fresh soil spreads out from the hoe strike; water = the wet front spreads
 *    with a pale splash ring. Reduced motion: both are instant.
 * Draws: 1 (plus its shadow-map receive). Rebuilt once per update() after a burst of setTile/removeTile.
 */
import {
  Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry,
} from 'three';
import type { CreateSoilRenderer, FarmRenderContext, FarmVerb, SoilRenderer, SoilTile } from '../contracts/farm';
import { patchWithRegionTint } from '../regionTint';

/** Soil tokens (ART_DIRECTION §9: soil.dry #7a5236, soil.wet #3f281b; wet is ≥2:1 darker than dry). */
export const SOIL_TOKENS = {
  dryRidge: '#8d6040', dryTrough: '#6a452c', wetRidge: '#5c3a22', wetTrough: '#3f2614', lip: '#9a6c48',
  edge: '#4b3526', frost: '#dce8f4', sheen: '#f0dcc0', glint: '#fff6e0',
} as const;
/** Bit order of the neighbour mask: N E S W NE SE SW NW (1 = that neighbour is tilled soil at the same height). */
export const NB = { N: 1, E: 2, S: 4, W: 8, NE: 16, SE: 32, SW: 64, NW: 128 } as const;
const FX = { none: 0, till: 1, water: 2 } as const;
const LIFT = 0.004;

const VERT_HEAD = /* glsl */ `
attribute vec4 aSoil;   // neighbour mask, watered, frost, planted
attribute vec2 aSoilFx; // fx start (s), fx kind
varying vec4 vSoil; varying vec2 vSoilFx; varying vec2 vLocal; varying vec2 vWorldXZ;
`;
const VERT_BODY = /* glsl */ `
{
  vec4 sw = instanceMatrix * vec4(position, 1.0);
  vWorldXZ = (modelMatrix * sw).xz;
  vLocal = sw.xz - (instanceMatrix[3].xz - 0.5);
  vSoil = aSoil; vSoilFx = aSoilFx;
}
`;
const FRAG_HEAD = /* glsl */ `
uniform float uSoilTime; uniform float uSoilMotion;
uniform vec3 uDryRidge; uniform vec3 uDryTrough; uniform vec3 uWetRidge; uniform vec3 uWetTrough;
uniform vec3 uLip; uniform vec3 uEdge; uniform vec3 uFrost; uniform vec3 uSheen; uniform vec3 uGlint;
varying vec4 vSoil; varying vec2 vSoilFx; varying vec2 vLocal; varying vec2 vWorldXZ;
float sHash(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float sNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
}
// distance to the nearest cell border (cheap 3x3 Voronoi): hairline cracks
float sCrack(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(sHash(i + g), sHash(i + g + 17.1));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
bool sBit(float m, float b) { return mod(floor(m / b), 2.0) > 0.5; }
// distance (tile units) from the open (non-field) boundary; large inside a connected field
float sEdgeDist(vec2 l, float m) {
  float u = l.x, v = l.y, R = 0.2;
  float d = 9.0;
  bool n = !sBit(m, 1.0), e = !sBit(m, 2.0), s = !sBit(m, 4.0), w = !sBit(m, 8.0);
  if (n) d = min(d, v); if (s) d = min(d, 1.0 - v); if (w) d = min(d, u); if (e) d = min(d, 1.0 - u);
  // rounded outer corners
  if (n && w) { vec2 q = vec2(R - u, R - v); if (q.x > 0.0 && q.y > 0.0) d = min(d, R - length(q)); }
  if (n && e) { vec2 q = vec2(R - (1.0 - u), R - v); if (q.x > 0.0 && q.y > 0.0) d = min(d, R - length(q)); }
  if (s && w) { vec2 q = vec2(R - u, R - (1.0 - v)); if (q.x > 0.0 && q.y > 0.0) d = min(d, R - length(q)); }
  if (s && e) { vec2 q = vec2(R - (1.0 - u), R - (1.0 - v)); if (q.x > 0.0 && q.y > 0.0) d = min(d, R - length(q)); }
  // inner corners: both sides are field but the diagonal is not
  if (!n && !w && !sBit(m, 128.0)) d = min(d, length(vec2(u, v)));
  if (!n && !e && !sBit(m, 16.0)) d = min(d, length(vec2(1.0 - u, v)));
  if (!s && !w && !sBit(m, 64.0)) d = min(d, length(vec2(u, 1.0 - v)));
  if (!s && !e && !sBit(m, 32.0)) d = min(d, length(vec2(1.0 - u, 1.0 - v)));
  return d;
}
float soilWet; float soilRidge; float soilGlint; float soilSheen; float soilLip;
vec3 soilNormalW;
`;
// After <color_fragment>: albedo, the bent normal, and the cue masks.
const FRAG_COLOR = /* glsl */ `
{
  float m = vSoil.x;
  float wet = vSoil.y;
  float frost = vSoil.z;
  float planted = vSoil.w;
  vec2 l = vLocal;
  float fxT = uSoilTime - vSoilFx.x;
  float fxR = uSoilMotion > 0.5 ? fxT / 0.4 : 9.0; // spread radius (tile units), 0.4 s to the corners
  float rC = length(l - 0.5);
  if (vSoilFx.y > 0.5 && vSoilFx.y < 1.5 && rC > fxR * 0.8) discard; // till: fresh soil spreads from the strike
  if (vSoilFx.y > 1.5 && rC > fxR * 0.75) wet = 0.0;                 // water: the wet front spreads
  float splash = vSoilFx.y > 1.5 ? (1.0 - smoothstep(0.0, 0.06, abs(rC - fxR * 0.75))) * (1.0 - smoothstep(0.3, 0.6, fxT)) : 0.0;

  // hoed rows: 3 ridges per tile along x, the middle one through the crop
  float ph = (vWorldXZ.y - floor(vWorldXZ.y) - 0.5) * 3.0 * 6.2832;
  float clod = sNoise(vWorldXZ * vec2(7.0, 11.0)) * 0.55 + sNoise(vWorldXZ * vec2(19.0, 23.0)) * 0.45;
  float h = pow(0.5 + 0.5 * cos(ph), 0.75) * (0.8 + 0.35 * clod);
  float dh = -sin(ph) * 3.0 * 6.2832 * 0.5 * (0.8 + 0.35 * clod); // d/dz of the ridge profile
  float ed = sEdgeDist(l, m);
  // the loose-soil lip on open edges: rows fade into a raised rounded rim, then a dark contact line
  float lip = 1.0 - smoothstep(0.05, 0.16, ed);
  float rimH = smoothstep(0.0, 0.07, ed) * (1.0 - smoothstep(0.07, 0.16, ed));
  h = mix(h, 0.55 + 0.5 * rimH, lip);
  dh *= 1.0 - lip;
  float amp = mix(0.07, 0.035, wet);
  soilNormalW = normalize(vec3((sNoise(vWorldXZ * 13.0) - 0.5) * 0.25, 1.0, -dh * amp));
  soilRidge = h; soilLip = lip; soilWet = wet;

  vec3 ridge = mix(uDryRidge, uWetRidge, wet), trough = mix(uDryTrough, uWetTrough, wet);
  vec3 c = mix(trough, ridge, smoothstep(0.15, 0.85, h));
  c = mix(c, mix(uLip, uWetRidge * 1.15, wet), lip * rimH * 0.7);
  c *= 0.94 + 0.12 * clod;
  // dry: hairline cracks on the ridge tops
  float cr = 1.0 - smoothstep(0.015, 0.05, sCrack(vWorldXZ * 5.5));
  c *= 1.0 - 0.32 * cr * (1.0 - wet) * smoothstep(0.55, 0.85, h) * (1.0 - lip);
  // the dark contact line where the bed meets untilled ground
  c = mix(c, uEdge, (1.0 - smoothstep(0.0, 0.035, ed)) * 0.75);
  // planted: a soft contact shadow under the crop
  c *= 1.0 - 0.28 * planted * (1.0 - smoothstep(0.05, 0.2, rC));
  // frost: rime on the ridge tops (broken by noise) + short crystal strokes along the tile border
  float eT = min(min(l.x, 1.0 - l.x), min(l.y, 1.0 - l.y));
  float hatch = max(smoothstep(0.78, 0.92, abs(fract((vWorldXZ.x + vWorldXZ.y) * 11.0) - 0.5) * 2.0),
                    smoothstep(0.78, 0.92, abs(fract((vWorldXZ.x - vWorldXZ.y) * 11.0) - 0.5) * 2.0));
  float edgeBand = 1.0 - smoothstep(0.04, 0.13, eT);
  float rn = sNoise(vWorldXZ * 14.0);
  float rime = smoothstep(0.45, 0.9, h) * smoothstep(0.3, 0.7, rn + 0.15 * clod);
  c = mix(c, uFrost, frost * (0.1 + 0.4 * rime + 0.5 * hatch * edgeBand * step(0.35, rn)));
  c = mix(c, uSheen * 1.1, splash * 0.6);
  diffuseColor.rgb = c;
  // glints: sparse droplets (wet) or rime crystals (frost), twinkling slowly; crest sheen on wet ridges
  vec2 gc = floor(vWorldXZ * 16.0);
  float gh = sHash(gc);
  float tw = uSoilMotion > 0.5 ? 0.6 + 0.4 * sin(uSoilTime * 2.1 + gh * 40.0) : 1.0;
  float dot1 = 1.0 - smoothstep(0.12, 0.3, length(fract(vWorldXZ * 16.0) - 0.5));
  soilGlint = dot1 * tw * (step(0.955, gh) * wet * smoothstep(0.55, 0.9, h) + step(0.93, gh) * frost * edgeBand);
  soilSheen = wet * smoothstep(0.82, 0.97, h) * (1.0 - lip);
}
`;
const FRAG_NORMAL = /* glsl */ `
  normal = normalize((viewMatrix * vec4(soilNormalW, 0.0)).xyz);
`;
const FRAG_ROUGH = /* glsl */ `
  roughnessFactor = mix(1.0, 0.55, soilWet);
`;
const FRAG_OUT = /* glsl */ `
  {
    // glints and sheen answer the key light only (the sun by day, the moon at night), never the sky fill
    float lit = 2.2 * dot(reflectedLight.directDiffuse, vec3(0.333)) / max(0.05, dot(diffuseColor.rgb, vec3(0.333)));
    outgoingLight += uSheen * soilSheen * 0.05 * lit + uGlint * soilGlint * 0.22 * lit;
  }
`;

function soilMaterial(ctx: FarmRenderContext): MeshStandardMaterial {
  const mat = patchWithRegionTint(new MeshStandardMaterial({ roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ctx.uniforms);
  mat.name = 'isla-soil';
  const tint = mat.onBeforeCompile;
  const T = SOIL_TOKENS;
  const uniforms = {
    uSoilTime: { value: 0 }, uSoilMotion: { value: ctx.reducedMotion ? 0 : 1 },
    uDryRidge: { value: new Color(T.dryRidge) }, uDryTrough: { value: new Color(T.dryTrough) },
    uWetRidge: { value: new Color(T.wetRidge) }, uWetTrough: { value: new Color(T.wetTrough) },
    uLip: { value: new Color(T.lip) }, uEdge: { value: new Color(T.edge) }, uFrost: { value: new Color(T.frost) },
    uSheen: { value: new Color(T.sheen) }, uGlint: { value: new Color(T.glint) },
  };
  mat.userData.soil = uniforms;
  mat.onBeforeCompile = (shader, renderer) => {
    tint.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_COLOR}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${FRAG_ROUGH}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FRAG_NORMAL}`)
      .replace('#include <opaque_fragment>', `${FRAG_OUT}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'isla-soil-v1';
  return mat;
}

interface Tile { t: SoilTile; fxStart: number; fxKind: number }

export class InstancedSoilRenderer implements SoilRenderer {
  readonly object: InstancedMesh;
  private readonly mat: MeshStandardMaterial;
  private readonly tiles = new Map<number, Tile>();
  private readonly byXZ = new Map<string, number>();
  private dirty = true;
  private cap = 0;
  private soilAttr!: InstancedBufferAttribute;
  private fxAttr!: InstancedBufferAttribute;
  private clock = 1;
  private readonly m4 = new Matrix4();
  readonly stats = { draws: 0, tiles: 0, rebuilds: 0 };

  constructor(private readonly ctx: FarmRenderContext) {
    this.mat = soilMaterial(ctx);
    this.object = this.makeMesh(64);
  }

  private makeMesh(cap: number): InstancedMesh {
    const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.soilAttr = new InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.fxAttr = new InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    this.soilAttr.setUsage(DynamicDrawUsage); this.fxAttr.setUsage(DynamicDrawUsage);
    g.setAttribute('aSoil', this.soilAttr);
    g.setAttribute('aSoilFx', this.fxAttr);
    const mesh = new InstancedMesh(g, this.mat, cap);
    mesh.name = 'farm-soil';
    mesh.receiveShadow = true; mesh.castShadow = false;
    mesh.count = 0;
    this.cap = cap;
    return mesh;
  }

  private grow(need: number): void {
    if (need <= this.cap) return;
    let cap = this.cap;
    while (cap < need) cap *= 2;
    const old = this.object;
    const fresh = this.makeMesh(cap);
    // keep the contract's `object` identity: swap geometry + instance buffers into the existing mesh
    old.geometry.dispose();
    old.geometry = fresh.geometry;
    old.instanceMatrix = fresh.instanceMatrix;
    old.count = 0;
  }

  setTile(t: SoilTile): void {
    const prev = this.tiles.get(t.i);
    if (prev && (prev.t.x !== t.x || prev.t.z !== t.z)) this.byXZ.delete(`${prev.t.x},${prev.t.z}`);
    this.tiles.set(t.i, { t, fxStart: prev?.fxStart ?? -10, fxKind: prev?.fxKind ?? FX.none });
    this.byXZ.set(`${t.x},${t.z}`, t.i);
    this.dirty = true;
  }

  removeTile(i: number): void {
    const p = this.tiles.get(i);
    if (!p) return;
    this.tiles.delete(i);
    this.byXZ.delete(`${p.t.x},${p.t.z}`);
    this.dirty = true;
  }

  onVerb(verb: FarmVerb, i: number): void {
    const p = this.tiles.get(i);
    const kind = verb === 'till' ? FX.till : verb === 'water' ? FX.water : FX.none;
    if (kind === FX.none) return;
    if (p) { p.fxStart = this.clock; p.fxKind = kind; this.dirty = true; } else this.pending.set(i, kind);
  }
  /** A till beat can arrive before its setTile (same frame); apply it when the tile shows up. */
  private readonly pending = new Map<number, number>();

  private neighbours(t: SoilTile): number {
    let m = 0;
    const at = (dx: number, dz: number, bit: number): void => {
      const j = this.byXZ.get(`${t.x + dx},${t.z + dz}`);
      if (j === undefined) return;
      const o = this.tiles.get(j)!.t;
      if (o.tilled && Math.abs(o.y - t.y) < 0.1) m |= bit;
    };
    at(0, -1, NB.N); at(1, 0, NB.E); at(0, 1, NB.S); at(-1, 0, NB.W);
    at(1, -1, NB.NE); at(1, 1, NB.SE); at(-1, 1, NB.SW); at(-1, -1, NB.NW);
    return m;
  }

  private rebuild(): void {
    this.grow(this.tiles.size);
    const mesh = this.object;
    const s = this.soilAttr.array as Float32Array, f = this.fxAttr.array as Float32Array;
    let n = 0;
    for (const p of this.tiles.values()) {
      const { t } = p;
      if (!t.tilled) continue;
      const pk = this.pending.get(t.i);
      if (pk !== undefined) { p.fxStart = this.clock; p.fxKind = pk; this.pending.delete(t.i); }
      this.m4.makeTranslation(t.x + 0.5, t.y + LIFT, t.z + 0.5);
      mesh.setMatrixAt(n, this.m4);
      s[n * 4] = this.neighbours(t); s[n * 4 + 1] = t.watered ? 1 : 0; s[n * 4 + 2] = t.frost ? 1 : 0; s[n * 4 + 3] = t.planted ? 1 : 0;
      f[n * 2] = p.fxStart; f[n * 2 + 1] = p.fxKind;
      n++;
    }
    this.pending.clear();
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    this.soilAttr.needsUpdate = true; this.fxAttr.needsUpdate = true;
    mesh.computeBoundingSphere();
    this.dirty = false;
    this.stats.rebuilds++;
    this.stats.tiles = n;
  }

  update(dtSec: number): void {
    this.clock += dtSec;
    const u = this.mat.userData.soil as { uSoilTime: { value: number }; uSoilMotion: { value: number } };
    u.uSoilTime.value = this.clock;
    u.uSoilMotion.value = this.ctx.reducedMotion ? 0 : 1;
    if (this.dirty) this.rebuild();
    this.object.visible = this.object.count > 0;
    this.stats.draws = this.object.visible ? 1 : 0;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.object.geometry.dispose();
    this.object.dispose();
    this.mat.dispose();
  }
}

export const createInstancedSoilRenderer: CreateSoilRenderer = (ctx) => new InstancedSoilRenderer(ctx);
