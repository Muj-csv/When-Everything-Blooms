// AssetLibrary (ARCHITECTURE §15-16): fetches public/assets/manifest.json, loads one Draco bundle per pack with
// GLTFLoader + DRACOLoader (decoder self-hosted in public/draco/, decoded in a worker) and hands out one
// shared geometry per model id plus one material per pack atlas. The material is a MeshStandardMaterial built
// on the pack's own atlas and patched with the S1 region tint (IslaMaterial v0 does not consume the region map
// or uSeason rows yet, see src/render/materials/IslaMaterial.ts header, so it is not used here).
import { type BufferGeometry, type Material, type Mesh, MeshStandardMaterial, type Texture, TextureLoader } from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type AssetManifest, checkManifest } from '../data/assetManifest';
import { patchWithRegionTint, type WorldUniforms } from './regionTint';

export interface LoadedPart { geometry: BufferGeometry; material: Material }
export interface LoadedModel { id: string; parts: LoadedPart[]; /** Decimated, position-only shadow caster (pipeline). */ shadow: BufferGeometry | null }

export interface AssetLibrary {
  manifest: AssetManifest;
  models: Map<string, LoadedModel>;
  /** Per pack: fetch+decode wall time (ms) and bytes on the wire as reported by the manifest. */
  timings: Record<string, number>;
}

export async function fetchManifest(base = './'): Promise<AssetManifest> {
  const res = await fetch(`${base}assets/manifest.json`);
  if (!res.ok) throw new Error(`manifest: HTTP ${res.status}`);
  const json = (await res.json()) as unknown;
  const problems = checkManifest(json);
  if (problems.length) throw new Error(`manifest: ${problems.slice(0, 3).join('; ')}`);
  return json as AssetManifest;
}

export async function loadAssetLibrary(manifest: AssetManifest, uniforms: WorldUniforms, needed: ReadonlySet<string>, now: () => number, base = './'): Promise<AssetLibrary> {
  // Some hosts (e.g. the claude.ai artifact frame) forbid compiling WebAssembly via CSP; fall back to the
  // asm.js decoder there. Same decoder build, only slower to start.
  const draco = new DRACOLoader().setDecoderPath(`${base}draco/`).setDecoderConfig({ type: wasmAllowed() ? 'wasm' : 'js' });
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const packs = [...new Set([...needed].map((id) => manifest.models[id]?.pack).filter((p): p is string => !!p))];
  const models = new Map<string, LoadedModel>();
  const timings: Record<string, number> = {};
  await Promise.all(packs.map(async (pack) => {
    const t0 = now();
    const gltf = await loadBundle(loader, `${base}${manifest.packs[pack]!.bundle}`, base);
    timings[pack] = Math.round((now() - t0) * 10) / 10;
    const mats = new Map<Material, Material>();
    const materialFor = (src: Material): Material => {
      let m = mats.get(src);
      if (!m) {
        const s = src as MeshStandardMaterial;
        const map: Texture | null = s.map ?? null;
        m = patchWithRegionTint(new MeshStandardMaterial({ map, color: s.color, roughness: s.roughness, metalness: s.metalness }), uniforms);
        m.name = `${pack}-atlas`;
        mats.set(src, m);
      }
      return m;
    };
    for (const id of needed) {
      if (manifest.models[id]?.pack !== pack) continue;
      const node = gltf.scene.getObjectByName(id);
      if (!node) throw new Error(`bundle ${pack} lacks node ${id}`);
      const meshes: Mesh[] = [];
      node.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
      const parts = meshes.map((mm) => {
        mm.geometry.computeBoundingSphere();
        return { geometry: mm.geometry, material: materialFor(mm.material as Material) };
      });
      const proxyName = manifest.models[id]?.shadowProxy?.node;
      const proxy = proxyName ? (gltf.scene.getObjectByName(proxyName) as Mesh | undefined) : undefined;
      if (proxyName && !proxy?.isMesh) throw new Error(`bundle ${pack} lacks shadow proxy ${proxyName}`);
      models.set(id, { id, parts, shadow: proxy?.geometry ?? null });
    }
  }));
  draco.dispose();
  return { manifest, models, timings };
}

function wasmAllowed(): boolean {
  try {
    // Smallest valid module: magic + version. Throws (CompileError/EvalError) when CSP blocks wasm.
    new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
    return true;
  } catch {
    return false;
  }
}

/**
 * Hosts that refuse to serve .glb (the claude.ai artifact host) get each bundle as `<pack>.glb.json`:
 * `{ format: 'glb-base64', glb: '<base64 of the exact GLB bytes>' }` (tools/publish/artifact_bundle.py).
 * The bytes are decoded in memory and parsed, so no data: or blob: fetch is needed: those hosts' CSP blocks
 * fetch() on both. Embedded textures are then read through <img> (TextureLoader) instead of fetch().
 */
async function loadBundle(loader: GLTFLoader, url: string, base: string): Promise<GLTF> {
  if (!url.endsWith('.glb.json')) return loader.loadAsync(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const wrapped = (await res.json()) as { format?: string; glb?: string };
  if (wrapped.format !== 'glb-base64' || typeof wrapped.glb !== 'string') throw new Error(`${url}: not a glb-base64 bundle`);
  const bin = atob(wrapped.glb);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'isla_img_textures' };
  });
  return loader.parseAsync(bytes.buffer, base);
}
