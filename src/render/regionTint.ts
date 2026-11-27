// Region tint for S1 (ARCHITECTURE §10, §12; ART_DIRECTION §3): patches MeshStandardMaterial through
// onBeforeCompile with the shared world uniforms: R8 region map + uSeason table (one-tile smoothstep border
// blend, cover, fog edge), the R8 fx map + uFxTable, the release wave, and the per-instance occluder dither.
// IslaMaterial (Artisan, src/render/materials/) will own this contract later; this is the S1 stand-in on
// the stock material so the cost can be measured against it.
import { DataTexture, type MeshStandardMaterial, NearestFilter, RedFormat, UnsignedByteType, Vector2, Vector4 } from 'three';
import type { TileMap } from '../world/islandMap';

export const SEASON_ROWS = 8;
export const FX_ROWS = 4;

export interface WorldUniforms {
  uRegionMap: { value: DataTexture };
  uFxMap: { value: DataTexture };
  uMapSize: { value: Vector2 };
  uSeasonGrade: { value: Vector4[] };  // rgb multiply, a = saturation
  uSeasonCover: { value: Vector4[] };  // rgb cover colour, a = amount
  uSeasonFog: { value: Vector4[] };    // rgb fog colour, a = amount
  uWave: { value: Vector4 };           // origin x, origin z, radius, width (radius < 0 = off)
  uWaveMask: { value: number };        // bitmask of region rows the wave transforms
  uWaveGrade: { value: Vector4 };
  uWaveCover: { value: Vector4 };
  uWaveFog: { value: Vector4 };
  uFxTable: { value: Vector4[] };      // rgb tint, a = amount (per fx tag bit)
  /** Occluder dither circle: player centre in drawing-buffer px (x, y), radius px, player view depth (m). */
  uIslaPlayer: { value: Vector4 };
}

function r8(w: number, h: number, data: Uint8Array): DataTexture {
  const t = new DataTexture(data, w, h, RedFormat, UnsignedByteType);
  t.magFilter = NearestFilter; t.minFilter = NearestFilter; t.generateMipmaps = false;
  t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

export function createWorldUniforms(m: TileMap): WorldUniforms {
  const v4 = (n: number): Vector4[] => Array.from({ length: n }, () => new Vector4(1, 1, 1, 0));
  return {
    uRegionMap: { value: r8(m.width, m.depth, m.region) },
    uFxMap: { value: r8(m.width, m.depth, new Uint8Array(m.width * m.depth)) },
    uMapSize: { value: new Vector2(m.width, m.depth) },
    uSeasonGrade: { value: v4(SEASON_ROWS).map((v) => v.set(1, 1, 1, 1)) },
    uSeasonCover: { value: v4(SEASON_ROWS) },
    uSeasonFog: { value: v4(SEASON_ROWS) },
    uWave: { value: new Vector4(0, 0, -1, 3) },
    uWaveMask: { value: 0 },
    uWaveGrade: { value: new Vector4(1, 1, 1, 1) },
    uWaveCover: { value: new Vector4(1, 1, 1, 0) },
    uWaveFog: { value: new Vector4(1, 1, 1, 0) },
    uFxTable: { value: v4(FX_ROWS) },
    uIslaPlayer: { value: new Vector4(0, 0, 0, -1e9) },
  };
}

const VERT_HEAD = /* glsl */`
attribute float aIslaFade;
varying float vIslaFade;
varying float vIslaViewZ;
varying vec3 vIslaWorld;
varying vec3 vIslaWN;
`;
const VERT_BODY = /* glsl */`
{
  vec4 islaW = vec4(transformed, 1.0);
  vec3 islaN = objectNormal;
#ifdef USE_INSTANCING
  islaW = instanceMatrix * islaW;
  islaN = mat3(instanceMatrix) * islaN;
#endif
  islaW = modelMatrix * islaW;
  vIslaWorld = islaW.xyz;
  vIslaWN = normalize(mat3(modelMatrix) * islaN);
  vIslaFade = aIslaFade;
  vIslaViewZ = -mvPosition.z;
}
`;
const FRAG_HEAD = /* glsl */`
uniform sampler2D uRegionMap;
uniform sampler2D uFxMap;
uniform vec2 uMapSize;
uniform vec4 uSeasonGrade[${SEASON_ROWS}];
uniform vec4 uSeasonCover[${SEASON_ROWS}];
uniform vec4 uSeasonFog[${SEASON_ROWS}];
uniform vec4 uWave;
uniform float uWaveMask;
uniform vec4 uWaveGrade;
uniform vec4 uWaveCover;
uniform vec4 uWaveFog;
uniform vec4 uFxTable[${FX_ROWS}];
uniform vec4 uIslaPlayer;
varying float vIslaFade;
varying float vIslaViewZ;
varying vec3 vIslaWorld;
varying vec3 vIslaWN;
vec4 islaG; vec4 islaC; vec4 islaF;

float islaHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float islaNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(islaHash(i), islaHash(i + vec2(1, 0)), f.x), mix(islaHash(i + vec2(0, 1)), islaHash(i + vec2(1, 1)), f.x), f.y);
}
float islaBayer(vec2 fc) {
  ivec2 p = ivec2(mod(fc, 4.0));
  int i = p.x + p.y * 4;
  int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(b[i]) + 0.5) / 16.0;
}
void islaRow(ivec2 t, float waveW, inout vec4 g, inout vec4 c, inout vec4 f, float k) {
  t = clamp(t, ivec2(0), ivec2(uMapSize) - 1);
  int r = int(texelFetch(uRegionMap, t, 0).r * 255.0 + 0.5);
  vec4 rg = uSeasonGrade[r], rc = uSeasonCover[r], rf = uSeasonFog[r];
  if (((int(uWaveMask) >> r) & 1) == 1) {
    rg = mix(rg, uWaveGrade, waveW); rc = mix(rc, uWaveCover, waveW); rf = mix(rf, uWaveFog, waveW);
  }
  g += rg * k; c += rc * k; f += rf * k;
}
void islaLook() {
  float waveW = 0.0;
  if (uWave.z >= 0.0) waveW = 1.0 - smoothstep(uWave.z - uWave.w, uWave.z, distance(vIslaWorld.xz, uWave.xy));
  vec2 u = vIslaWorld.xz - 0.5;
  ivec2 i0 = ivec2(floor(u));
  vec2 fr = smoothstep(0.0, 1.0, fract(u));
  islaG = vec4(0.0); islaC = vec4(0.0); islaF = vec4(0.0);
  islaRow(i0, waveW, islaG, islaC, islaF, (1.0 - fr.x) * (1.0 - fr.y));
  islaRow(i0 + ivec2(1, 0), waveW, islaG, islaC, islaF, fr.x * (1.0 - fr.y));
  islaRow(i0 + ivec2(0, 1), waveW, islaG, islaC, islaF, (1.0 - fr.x) * fr.y);
  islaRow(i0 + ivec2(1, 1), waveW, islaG, islaC, islaF, fr.x * fr.y);
}
`;
// Dither only inside a soft circle around the player on screen, and only in front of the player.
const FRAG_DITHER = /* glsl */`
  if (vIslaFade > 0.001 && vIslaViewZ < uIslaPlayer.w) {
    float islaK = 1.0 - smoothstep(uIslaPlayer.z * 0.55, uIslaPlayer.z, distance(gl_FragCoord.xy, uIslaPlayer.xy));
    if (islaBayer(gl_FragCoord.xy) < vIslaFade * islaK) discard;
  }
`;
const FRAG_COVER = /* glsl */`
  islaLook();
  {
    // Cover (snow/leaf/frost): up-facing surfaces, thresholded by world-space noise (ART §3.2).
    float up = smoothstep(0.55, 0.8, vIslaWN.y);
    float n = islaNoise(vIslaWorld.xz * 1.7) * 0.7 + islaNoise(vIslaWorld.xz * 5.3) * 0.3;
    float m = up * smoothstep(1.0 - islaC.a - 0.08, 1.0 - islaC.a + 0.08, n);
    diffuseColor.rgb = mix(diffuseColor.rgb, islaC.rgb, m);
    // Jar fx tint: tag bits per tile, one row per bit.
    ivec2 ft = clamp(ivec2(floor(vIslaWorld.xz)), ivec2(0), ivec2(uMapSize) - 1);
    int bits = int(texelFetch(uFxMap, ft, 0).r * 255.0 + 0.5);
    for (int b = 0; b < ${FX_ROWS}; b++) {
      if (((bits >> b) & 1) == 1) {
        float edge = islaNoise(vIslaWorld.xz * 3.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uFxTable[b].rgb, uFxTable[b].a * (0.75 + 0.25 * edge));
      }
    }
  }
`;
const FRAG_GRADE = /* glsl */`
  {
    outgoingLight *= islaG.rgb;
    float l = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
    outgoingLight = mix(vec3(l), outgoingLight, islaG.a);
    float hf = clamp(1.2 - (vIslaWorld.y + 1.0) / 8.0, 0.5, 1.0);
    outgoingLight = mix(outgoingLight, islaF.rgb, islaF.a * hf);
  }
`;

/** Patch a stock material in place. All patched materials share one program cache key per define set. */
export function patchWithRegionTint(mat: MeshStandardMaterial, u: WorldUniforms): MeshStandardMaterial {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${FRAG_DITHER}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_COVER}`)
      .replace('#include <opaque_fragment>', `${FRAG_GRADE}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'isla-s1-regiontint-v2';
  return mat;
}

/** Season look rows (S1 greybox values from ART_DIRECTION §2 palettes; data/seasons.ts will own them). */
export interface SeasonLook { grade: [number, number, number, number]; cover: [number, number, number, number]; fog: [number, number, number, number] }

export function setRow(u: WorldUniforms, row: number, look: SeasonLook): void {
  u.uSeasonGrade.value[row]!.fromArray(look.grade);
  u.uSeasonCover.value[row]!.fromArray(look.cover);
  u.uSeasonFog.value[row]!.fromArray(look.fog);
}
