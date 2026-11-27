// Asset pipeline (ARCHITECTURE §15): curation → flatten + bake scale/pivot → hash-dedupe atlases →
// one bundle .glb per pack (curated models as named nodes) → weld/dedup/prune → Draco → manifest.
// Usage: node tools/pipeline/build.mjs   (reads ISLA_ASSETS or /home/claude/assets; never executes pack content)
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Document } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { dedup, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { createIO, EXCLUDED_PACKS, rawPath } from './io.mjs';
import { validateCuration } from './validate.mjs';

const OUT = 'public/assets';
const curation = JSON.parse(readFileSync('content/assets/curation.json', 'utf8'));
const catalog = JSON.parse(readFileSync('content/assets/catalog.json', 'utf8'));
const problems = validateCuration(curation, catalog);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const io = await createIO();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

await MeshoptSimplifier.ready;
/** Shadow-caster proxies (ARCHITECTURE §17 shadow budget): position-only, welded, meshopt-simplified. */
const PROXY = { ratio: 0.1, error: 0.08 };
async function shadowProxy(groups) {
  const tmp = new Document();
  const buf = tmp.createBuffer();
  const pos = [], idx = [];
  for (const g of groups.values()) { const base = pos.length / 3; pos.push(...g.pos); for (const i of g.idx) idx.push(base + i); }
  const prim = tmp.createPrimitive()
    .setAttribute('POSITION', tmp.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
    .setIndices(tmp.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf));
  tmp.createScene().addChild(tmp.createNode().setMesh(tmp.createMesh().addPrimitive(prim)));
  await tmp.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: PROXY.ratio, error: PROXY.error, lockBorder: false }));
  const p = tmp.getRoot().listMeshes()[0].listPrimitives()[0];
  return { pos: Array.from(p.getAttribute('POSITION').getArray()), idx: Array.from(p.getIndices().getArray()) };
}

const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Column-major mat4 × point / × direction. */
function xfPoint(m, x, y, z, s) {
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) * s, (m[1] * x + m[5] * y + m[9] * z + m[13]) * s, (m[2] * x + m[6] * y + m[10] * z + m[14]) * s];
}
function xfDir(m, x, y, z) {
  // Normal matrix = inverse-transpose of the upper 3×3; pack nodes use rotation + uniform scale, so normalising works.
  const nx = m[0] * x + m[4] * y + m[8] * z, ny = m[1] * x + m[5] * y + m[9] * z, nz = m[2] * x + m[6] * y + m[10] * z;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

const manifest = { schema: 1, generated: 'tools/pipeline/build.mjs', packs: {}, models: {} };
const byPack = new Map();
for (const [id, m] of Object.entries(curation.models)) {
  if (!byPack.has(m.pack)) byPack.set(m.pack, []);
  byPack.get(m.pack).push([id, m]);
}
const report = [];
for (const [pack, list] of byPack) {
  const doc = new Document();
  const buffer = doc.createBuffer('main');
  const scene = doc.createScene(pack);
  doc.getRoot().setDefaultScene(scene);
  const textures = new Map(); // image hash → { texture, material }
  const atlases = [];
  for (const [id, cm] of list) {
    const raw = await io.read(rawPath(pack, cm.file));
    const root = raw.getRoot();
    const scale = cm.scale ?? curation.packs[pack].scale ?? 1;
    // Flatten every mesh node into world space, grouping primitives by material image hash.
    const groups = new Map(); // key → { pos:[], nrm:[], uv:[], idx:[], mat }
    for (const node of root.listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const wm = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        if (prim.getMode() !== 4) throw new Error(`${id}: non-triangle primitive`);
        const mat = prim.getMaterial();
        const tex = mat?.getBaseColorTexture();
        const img = tex?.getImage();
        const key = img ? sha(img) : `flat:${(mat?.getBaseColorFactor() ?? [1, 1, 1, 1]).join(',')}`;
        if (img && !textures.has(key)) {
          const t = doc.createTexture(key).setImage(img).setMimeType(tex.getMimeType());
          const material = doc.createMaterial(`${pack}-${key}`).setBaseColorTexture(t)
            .setRoughnessFactor(mat.getRoughnessFactor()).setMetallicFactor(mat.getMetallicFactor());
          textures.set(key, { texture: t, material });
          atlases.push({ variant: 'base', hash: key, bytes: img.byteLength, mime: tex.getMimeType(), size: tex.getSize() });
        } else if (!img && !textures.has(key)) {
          textures.set(key, { material: doc.createMaterial(`${pack}-${key}`).setBaseColorFactor(mat?.getBaseColorFactor() ?? [1, 1, 1, 1]) });
        }
        if (!groups.has(key)) groups.set(key, { pos: [], nrm: [], uv: [], idx: [], key });
        const g = groups.get(key);
        const base = g.pos.length / 3;
        const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), T = prim.getAttribute('TEXCOORD_0');
        const e = [];
        for (let i = 0; i < P.getCount(); i++) {
          P.getElement(i, e); g.pos.push(...xfPoint(wm, e[0], e[1], e[2], scale));
          if (N) { N.getElement(i, e); g.nrm.push(...xfDir(wm, e[0], e[1], e[2])); }
          if (T) { T.getElement(i, e); g.uv.push(e[0], e[1]); }
        }
        const I = prim.getIndices();
        if (I) for (let i = 0; i < I.getCount(); i++) g.idx.push(base + I.getScalar(i));
        else for (let i = 0; i < P.getCount(); i++) g.idx.push(base + i);
      }
    }
    // Pivot = bottom centre of the scaled bbox (ARCHITECTURE §15 step 5).
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const g of groups.values()) for (let i = 0; i < g.pos.length; i += 3) for (let k = 0; k < 3; k++) {
      mn[k] = Math.min(mn[k], g.pos[i + k]); mx[k] = Math.max(mx[k], g.pos[i + k]);
    }
    const off = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
    const outMesh = doc.createMesh(id);
    let tris = 0;
    for (const g of groups.values()) {
      for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] += off[0]; g.pos[i + 1] += off[1]; g.pos[i + 2] += off[2]; }
      const n = g.pos.length / 3;
      const prim = doc.createPrimitive()
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.pos)).setBuffer(buffer))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(n > 65535 ? new Uint32Array(g.idx) : new Uint16Array(g.idx)).setBuffer(buffer))
        .setMaterial(textures.get(g.key).material);
      if (g.nrm.length) prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.nrm)).setBuffer(buffer));
      if (g.uv.length) prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(g.uv)).setBuffer(buffer));
      outMesh.addPrimitive(prim);
      tris += g.idx.length / 3;
    }
    scene.addChild(doc.createNode(id).setMesh(outMesh));
    let proxy = null;
    if (cm.shadowCaster) {
      const sp = await shadowProxy(groups);
      const n = sp.pos.length / 3;
      const pm = doc.createMesh(`${id}__shadow`).addPrimitive(doc.createPrimitive()
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(sp.pos)).setBuffer(buffer))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(n > 65535 ? new Uint32Array(sp.idx) : new Uint16Array(sp.idx)).setBuffer(buffer)));
      scene.addChild(doc.createNode(`${id}__shadow`).setMesh(pm));
      proxy = { node: `${id}__shadow`, tris: sp.idx.length / 3 };
    }
    const size = [r3(mx[0] - mn[0]), r3(mx[1] - mn[1]), r3(mx[2] - mn[2])];
    manifest.models[id] = {
      pack, node: id, footprint: cm.footprint, collision: cm.collision, tags: cm.tags,
      occluder: cm.occluder, castsShadow: cm.shadowCaster, tris, prims: groups.size, size,
      anims: [], animsDropped: root.listAnimations().map((a) => a.getName() || 'unnamed'),
      shadowProxy: proxy,
    };
  }
  await doc.transform(weld(), dedup(), prune());
  doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({
    method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 5, decodeSpeed: 5,
    quantizationBits: { POSITION: 14, NORMAL: 10, TEX_COORD: 12 },
  });
  const file = `${OUT}/${pack}.glb`;
  await io.write(file, doc);
  const bytes = statSync(file).size, gz = gzipSync(readFileSync(file), { level: 9 }).length;
  manifest.packs[pack] = {
    bundle: `assets/${pack}.glb`, bytes, gzBytes: gz, models: list.length, atlases,
    licence: 'UNVERIFIED', sourceUrl: null, attribution: null, attributionRequired: true,
  };
  report.push(`${pack.padEnd(17)} ${String(list.length).padStart(3)} models  ${String(bytes).padStart(8)} B  gz ${String(gz).padStart(8)} B  atlases ${atlases.map((a) => `${a.hash}:${a.size.join('x')}`).join(' ')}`);
}
for (const p of EXCLUDED_PACKS) if (manifest.packs[p]) throw new Error(`excluded pack ${p} in manifest`);
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 1) + '\n');
// Self-hosted Draco decoder matched to three 0.187 (R-09).
rmSync('public/draco', { recursive: true, force: true });
mkdirSync('public/draco', { recursive: true });
for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js']) copyFileSync(`node_modules/three/examples/jsm/libs/draco/gltf/${f}`, `public/draco/${f}`);
console.log(report.join('\n'));
for (const [id, m] of Object.entries(manifest.models)) if (m.shadowProxy) console.log(`  shadow proxy ${id.padEnd(18)} ${String(m.tris).padStart(5)} -> ${m.shadowProxy.tris}`);
const tot = Object.values(manifest.packs).reduce((a, p) => [a[0] + p.bytes, a[1] + p.gzBytes], [0, 0]);
console.log(`total ${Object.keys(manifest.models).length} models, ${tot[0]} B, gz ${tot[1]} B`);
