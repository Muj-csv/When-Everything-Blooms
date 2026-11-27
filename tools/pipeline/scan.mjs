// assets:scan (ARCHITECTURE §15 step 1): catalog every raw GLB of the readable packs:
// tris, primitives, materials, bbox (model units), node animations and image content hashes.
// Output: content/assets/catalog.json (committed so validation runs without the raw packs).
import { createHash } from 'node:crypto';
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { getBounds } from '@gltf-transform/core';
import { createIO, RAW_ROOT, READABLE_PACKS, rawPath } from './io.mjs';

const io = await createIO();
const out = { schema: 1, root: '<raw packs>', packs: {} };
for (const pack of READABLE_PACKS) {
  const files = readdirSync(`${RAW_ROOT}/${pack}/${pack}`).filter((f) => f.endsWith('.glb')).sort();
  const models = {};
  for (const file of files) {
    const doc = await io.read(rawPath(pack, file));
    const root = doc.getRoot();
    let tris = 0, prims = 0;
    for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
      prims++;
      const idx = p.getIndices(), pos = p.getAttribute('POSITION');
      tris += Math.floor((idx ? idx.getCount() : pos.getCount()) / 3);
    }
    const scene = root.getDefaultScene() ?? root.listScenes()[0];
    const b = getBounds(scene);
    const size = b.max.map((v, i) => Math.round((v - b.min[i]) * 1000) / 1000);
    const images = root.listTextures().map((t) => {
      const img = t.getImage();
      return { hash: createHash('sha256').update(img).digest('hex').slice(0, 16), bytes: img.byteLength, mime: t.getMimeType(), size: t.getSize() };
    });
    models[file.replace(/\.glb$/, '')] = {
      file, tris, prims, materials: root.listMaterials().length,
      min: b.min.map((v) => Math.round(v * 1000) / 1000), size,
      anims: root.listAnimations().map((a) => a.getName()), nodes: root.listNodes().length, images,
    };
  }
  out.packs[pack] = { count: files.length, models };
  console.log(`${pack}: ${files.length}`);
}
mkdirSync('content/assets', { recursive: true });
writeFileSync('content/assets/catalog.json', JSON.stringify(out, null, 1));
