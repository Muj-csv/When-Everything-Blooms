/**
 * Icon sprite renderer (D-040). Renders one item at a tiny internal resolution through a pixel post
 * pass modelled on the pixel-explainer-reels pixelkit:
 *   1. colour pass: the model's own albedo (pack atlas, or the kit token) through 4 hue-shifted light
 *      bands (shadow cooler/purpler → warm highlight), output flat;
 *   2. depth + normal passes;
 *   3. CPU post at native res: 1-px ink outline (outer silhouette + inner depth steps), crease
 *      highlight where normals turn on convex edges, then every pixel snaps (OKLab) to the game
 *      palette (ART_DIRECTION tokens).
 * Pack items load the ACTUAL pack .glb (served read-only by the tool's dev server); items no pack has
 * (crops, the jar, the hoe, the watering can) come from the character kit's items.ts.
 * Driven by tools/icons/render_icons.py through window.__icons.
 */
import {
  Box3, BufferGeometry, Color, Group, Mesh, type Material, type MeshStandardMaterial, type Object3D, OrthographicCamera,
  Scene, ShaderMaterial, SRGBColorSpace, type Texture, Vector3, WebGLRenderer, WebGLRenderTarget, NearestFilter,
} from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as items from '../../src/render/character/items';
import { GAME_PALETTE_HEX, SPRITE_INK } from '../../src/render/materials/palette';
import { hexToRgb, oklab } from '../../src/render/materials/ramps';

export interface IconSpec {
  id: string;
  label: string;
  pack?: string;
  model?: string;
  kit?: keyof typeof KIT;
  /** View: yaw/pitch of the camera around the item (deg), roll of the item in screen (deg). */
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** Inner depth-edge threshold (fraction of the item's depth range). */
  depthEdge?: number;
  /** Internal resolution (px). */
  px?: number;
  /** Albedo gain before banding (default 1; >1 brightens a muddy pack colour) and shadow-band floor (default 0.42). */
  gain?: number;
  shade?: number;
}

const KIT = {
  turnip: items.turnip, turnipSeeds: items.turnipSeeds, moonbean: items.moonbean, moonbeanSeeds: items.moonbeanSeeds,
  jar: () => items.jar(false), jarOfRime: () => items.jar(true), hoe: items.hoe, wateringCan: () => items.wateringCan(),
} as const;

const SHADOW_TINT = '#4b4f7a'; // hub shadow tint (ART_DIRECTION §2/§4)
const KEY = '#fff0cd';

// ── shading: albedo through 4 flat, hue-shifted bands ──
const VERT = /* glsl */ `
varying vec3 vN; varying vec2 vUv;
void main() {
  vN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
uniform float uGain; uniform float uShade;
uniform vec3 uColor; uniform float uUnlit; uniform vec3 uL; uniform vec3 uTint; uniform vec3 uKey;
#ifdef USE_ICON_MAP
uniform sampler2D uMap;
#endif
varying vec3 vN; varying vec2 vUv;
void main() {
  vec3 a = uColor;
#ifdef USE_ICON_MAP
  a *= texture2D(uMap, vUv).rgb;
#endif
  a = min(a * uGain, vec3(1.0));
  float l = dot(a, vec3(0.2126, 0.7152, 0.0722));
  a = mix(vec3(l), a, 0.9); // pack remaster: a touch less saturated (ART_DIRECTION §8)
  float w = dot(normalize(vN), normalize(uL)) * 0.5 + 0.5;
  vec3 c0 = mix(a * uShade, uTint * 0.35, 0.3);
  vec3 c1 = mix(a * 0.68, uTint * 0.5, 0.12);
  vec3 c3 = mix(a * 1.15, uKey, 0.22);
  vec3 c = w < 0.36 ? c0 : (w < 0.58 ? c1 : (w < 0.9 ? a : c3));
  if (uUnlit > 0.5) c = a;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const DEPTH_FRAG = /* glsl */ `
uniform float uNear; uniform float uFar; varying float vZ;
void main() {
  float d = clamp((vZ - uNear) / (uFar - uNear), 0.0, 1.0);
  float hi = floor(d * 255.0) / 255.0;
  gl_FragColor = vec4(hi, fract(d * 255.0), 0.0, 1.0);
}`;
const DEPTH_VERT = /* glsl */ `varying float vZ; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const NORMAL_VERT = /* glsl */ `varying vec3 vNv; void main() { vNv = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const NORMAL_FRAG = /* glsl */ `varying vec3 vNv; void main() { vec3 n = normalize(vNv); n = gl_FrontFacing ? n : -n; gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }`;

const lin = (hex: string) => new Color(hex); // three Color: hex → linear
function iconMat(color: string | Color, map: Texture | null, unlit: boolean, L: Vector3, gain = 1, shade = 0.42): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    defines: map ? { USE_ICON_MAP: 1 } : {},
    uniforms: {
      uColor: { value: typeof color === 'string' ? lin(color) : color.clone() }, uUnlit: { value: unlit ? 1 : 0 }, uL: { value: L },
      uTint: { value: lin(SHADOW_TINT) }, uKey: { value: lin(KEY) }, uMap: { value: map }, uGain: { value: gain }, uShade: { value: shade },
    },
  });
}

// ── renderer ──
const canvas = document.createElement('canvas');
const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/node_modules/three/examples/jsm/libs/draco/gltf/'));
const depthMat = new ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, uniforms: { uNear: { value: 0 }, uFar: { value: 1 } } });
const normalMat = new ShaderMaterial({ vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG });

const palette = GAME_PALETTE_HEX.map((h) => ({ hex: h, rgb: hexToRgb(h), lab: oklab(h) }));
const ink = hexToRgb(SPRITE_INK);
function snap(r: number, g: number, b: number): [number, number, number] {
  const hex = '#' + [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
  const L = oklab(hex);
  let best = palette[0]!;
  let be = 1e9;
  for (const p of palette) {
    const dl = (L[0] - p.lab[0]) * 1.4;
    const e = dl * dl + (L[1] - p.lab[1]) ** 2 + (L[2] - p.lab[2]) ** 2;
    if (e < be) { be = e; best = p; }
  }
  return best.rgb;
}

async function buildModel(spec: IconSpec, L: Vector3): Promise<Object3D> {
  const g = new Group();
  if (spec.kit) {
    for (const p of KIT[spec.kit]()) g.add(new Mesh(p.g, iconMat(p.token, null, !!p.unlit, L)));
    return g;
  }
  if (!spec.pack || !spec.model) throw new Error(`${spec.id}: needs pack+model or kit`);
  const gltf = await loader.loadAsync(`/packs/${spec.pack}/${spec.model}.glb`);
  gltf.scene.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const src = (Array.isArray(m.material) ? m.material[0] : m.material) as MeshStandardMaterial;
    m.material = iconMat(src.color ?? new Color(1, 1, 1), src.map ?? null, false, L, spec.gain ?? 1, spec.shade ?? 0.42);
  });
  g.add(gltf.scene);
  return g;
}

function disposeTree(o: Object3D): void {
  o.traverse((c) => {
    const m = c as Mesh;
    if (m.isMesh) {
      (m.geometry as BufferGeometry).dispose();
      (m.material as Material).dispose();
    }
  });
}

/** Render one icon; returns a data URL of the native-resolution sprite (transparent background). */
async function render(spec: IconSpec): Promise<{ url: string; px: number; opaque: number }> {
  const N = spec.px ?? 48;
  renderer.setSize(N, N, false);
  const yaw = ((spec.yaw ?? 35) * Math.PI) / 180;
  const pitch = ((spec.pitch ?? 30) * Math.PI) / 180;
  const dirToCam = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  // light from the viewer's upper left (same feel for every icon)
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), dirToCam).normalize();
  const up = new Vector3().crossVectors(dirToCam, right).normalize();
  const L = new Vector3().addScaledVector(right, -0.55).addScaledVector(up, 0.75).addScaledVector(dirToCam, 0.5).normalize();
  const model = await buildModel(spec, L);
  const scene = new Scene();
  const holder = new Group();
  holder.add(model);
  scene.add(holder);
  // roll the item in screen space (long tools run corner to corner)
  holder.rotateOnWorldAxis(dirToCam, ((spec.roll ?? 0) * Math.PI) / 180);
  holder.updateMatrixWorld(true);
  const box = new Box3().setFromObject(holder, true);
  const c = box.getCenter(new Vector3());
  const R = box.getSize(new Vector3()).length();
  cam.position.copy(c).addScaledVector(dirToCam, R * 2 + 1);
  cam.up.copy(up);
  cam.lookAt(c);
  cam.updateMatrixWorld();
  // fit: project the 8 box corners on the camera's right/up axes
  let minX = 1e9; let maxX = -1e9; let minY = 1e9; let maxY = -1e9; let minZ = 1e9; let maxZ = -1e9;
  const v = new Vector3();
  holder.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
      minZ = Math.min(minZ, -v.z); maxZ = Math.max(maxZ, -v.z);
    }
  });
  const half = (Math.max(maxX - minX, maxY - minY) / 2) * (N / (N - 4)); // 2 px margin for the outline
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  cam.left = cx - half; cam.right = cx + half; cam.top = cy + half; cam.bottom = cy - half;
  cam.near = Math.max(0.001, minZ - 0.01); cam.far = maxZ + 0.01;
  cam.updateProjectionMatrix();

  const mk = (srgb: boolean) => {
    const rt = new WebGLRenderTarget(N, N, { minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
    if (srgb) rt.texture.colorSpace = SRGBColorSpace;
    return rt;
  };
  const read = (rt: WebGLRenderTarget) => { const b = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, b); return b; };
  const rtC = mk(true); const rtD = mk(false); const rtN = mk(false);
  renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, cam);
  depthMat.uniforms.uNear!.value = cam.near; depthMat.uniforms.uFar!.value = cam.far;
  scene.overrideMaterial = depthMat;
  renderer.setRenderTarget(rtD); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = normalMat;
  renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = null;
  renderer.setRenderTarget(null);
  const C = read(rtC); const D = read(rtD); const Nm = read(rtN);
  rtC.dispose(); rtD.dispose(); rtN.dispose();
  disposeTree(holder);

  // ── post (native res): ink outline, crease, palette snap ──
  const out = new Uint8ClampedArray(N * N * 4);
  const obj = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && C[(y * N + x) * 4 + 3]! > 127;
  const dep = (i: number) => D[i * 4]! / 255 + D[i * 4 + 1]! / 255 / 255;
  const nrm = (i: number): [number, number, number] => [Nm[i * 4]! / 127.5 - 1, Nm[i * 4 + 1]! / 127.5 - 1, Nm[i * 4 + 2]! / 127.5 - 1];
  const th = spec.depthEdge ?? 0.12;
  const offs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let opaque = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const o = ((N - 1 - y) * N + x) * 4; // readPixels rows are bottom-up
      if (!obj(x, y)) {
        if (offs.some(([dx, dy]) => obj(x + dx, y + dy))) { out.set([ink[0] * 255, ink[1] * 255, ink[2] * 255, 255], o); opaque++; }
        continue;
      }
      const dC = dep(i);
      const nC = nrm(i);
      let edge = false;
      let ne = 0;
      for (const [dx, dy] of offs) {
        if (!obj(x + dx, y + dy)) continue;
        const j = (y + dy) * N + (x + dx);
        const dN = dep(j);
        if (dC - dN > th) edge = true; // this pixel sits behind its neighbour: the step is inked on the far side
        const nN = nrm(j);
        const conv = (nN[0] - nC[0]) * dx + (nN[1] - nC[1]) * dy; // normals turn away across the edge → convex
        if (dN - dC > -0.02 && conv > 0.02) ne += 1 - (nC[0] * nN[0] + nC[1] * nN[1] + nC[2] * nN[2]);
      }
      if (edge) { out.set([ink[0] * 255, ink[1] * 255, ink[2] * 255, 255], o); opaque++; continue; }
      const k = 1 + 0.45 * Math.min(ne, 1);
      const s = snap((C[i * 4]! / 255) * k, (C[i * 4 + 1]! / 255) * k, (C[i * 4 + 2]! / 255) * k);
      out.set([s[0] * 255, s[1] * 255, s[2] * 255, 255], o);
      opaque++;
    }
  }
  const cv = document.createElement('canvas');
  cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d')!;
  ctx.putImageData(new ImageData(out, N, N), 0, 0);
  return { url: cv.toDataURL('image/png'), px: N, opaque };
}

(window as unknown as { __icons: unknown }).__icons = { ready: true, render };
