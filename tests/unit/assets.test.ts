// Manifest + curation validation (ARCHITECTURE §15 step 9; ART_DIRECTION §8; D-028, D-037).
import { describe, expect, it } from 'vitest';
import { EXCLUDED, validateCuration } from '../../tools/pipeline/validate.mjs';
import { checkManifest, lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import { NPC_SPOTS, PLACED, RUNS, STAMPS, TILE_RULES } from '../../content/maps/island-s1';
import { CHARACTERS } from '../../src/render/character/defs';
import { buildIslandMap } from '../../src/world/islandMap';
import { placePropsReport } from '../../src/world/props';

import curationJson from '../../content/assets/curation.json';
import catalog from '../../content/assets/catalog.json';
import manifestJson from '../../public/assets/manifest.json';

const curation = curationJson as unknown as { packs: Record<string, { scale: number }>; models: Record<string, { pack: string; file: string; scale?: number; footprint: number[] }> };
const manifest = manifestJson as unknown as AssetManifest;
// File listings through Vite's glob (no Node typings in this project).
const publicAssets = Object.keys(import.meta.glob('../../public/assets/*', { query: '?url', eager: true })).map((f) => f.split('/').pop()!);
const publicDraco = Object.keys(import.meta.glob('../../public/draco/*', { query: '?url', eager: true })).map((f) => f.split('/').pop()!);

describe('curation', () => {
  it('passes the pipeline validator (every id exists in the catalog, scale and footprint sane, rules respected)', () => {
    expect(validateCuration(curation, catalog)).toEqual([]);
  });
  it('rejects excluded packs, unknown files, bad scale and unapproved casino props', () => {
    const bad = {
      schema: 1, packs: { ...curation.packs, [EXCLUDED[0]!]: { scale: 1 }, casino: { scale: 9 } },
      models: {
        a: { pack: 'nature', file: 'nope.glb', footprint: [1, 1], tags: ['x'], collision: 'none', shadowCaster: false, occluder: false },
        b: { pack: 'nature', file: 'tree-01.glb', scale: 40, footprint: [1, 1], tags: ['x'], collision: 'none', shadowCaster: false, occluder: false },
        c: { pack: 'casino', file: 'slot-machine.glb', footprint: [1, 1], tags: ['x'], collision: 'none', shadowCaster: false, occluder: false },
        d: { pack: 'street-furniture', file: 'city-bus.glb', footprint: [1, 1], tags: ['x'], collision: 'none', shadowCaster: false, occluder: false },
      },
    };
    const problems = validateCuration(bad, catalog).join('\n');
    expect(problems).toMatch(/excluded and may not be curated/);
    expect(problems).toMatch(/nope\.glb not in catalog/);
    expect(problems).toMatch(/scale 40/);
    expect(problems).toMatch(/casino props need approved/);
    expect(problems).toMatch(/city-bus\.glb is excluded by default/);
  });
  it('bakes every model to between 5 cm and 16 m (1 u = 1 m)', () => {
    for (const [id, m] of Object.entries(manifest.models)) {
      const max = Math.max(...m.size);
      expect(max, id).toBeGreaterThan(0.05);
      expect(max, id).toBeLessThanOrEqual(16);
      expect(m.tris, id).toBeGreaterThan(0);
    }
  });
});

describe('manifest', () => {
  it('matches the curation one to one and passes its shape check', () => {
    expect(checkManifest(manifest)).toEqual([]);
    expect(Object.keys(manifest.models).sort()).toEqual(Object.keys(curation.models).sort());
    for (const [id, m] of Object.entries(manifest.models)) expect(m.pack, id).toBe(curation.models[id]!.pack);
  });
  it('has one existing bundle per pack, licence UNVERIFIED, and no excluded or casino pack', () => {
    for (const [pack, p] of Object.entries(manifest.packs)) {
      expect(publicAssets.includes(p.bundle.replace('assets/', '')), pack).toBe(true);
      expect(p.licence).toBe('UNVERIFIED');
      expect(p.atlases.length).toBeGreaterThan(0);
    }
    for (const ex of [...EXCLUDED, 'casino', 'candy-shop']) expect(manifest.packs[ex]).toBeUndefined();
  });
  it('ships no excluded name in public/assets, and the Draco decoder is self-hosted', () => {
    const files = publicAssets;
    const text = files.join(' ') + JSON.stringify(manifestJson);
    for (const ex of EXCLUDED) expect(text.includes(ex)).toBe(false);
    expect(files.filter((f) => f.endsWith('.glb')).sort()).toEqual(Object.keys(manifest.packs).map((p) => `${p}.glb`).sort());
    expect(publicDraco.sort()).toEqual(['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']);
  });
  it('gives every shadow caster a decimated proxy (≤25% of its triangles) and no proxy to non-casters', () => {
    for (const [id, m] of Object.entries(manifest.models)) {
      if (!m.castsShadow) { expect(m.shadowProxy, id).toBeNull(); continue; }
      expect(m.shadowProxy, id).not.toBeNull();
      expect(m.shadowProxy!.tris, id).toBeGreaterThan(0);
      expect(m.shadowProxy!.tris, id).toBeLessThanOrEqual(Math.ceil(m.tris * 0.25));
    }
  });
  it('has the lantern Corwin carries', () => {
    expect(manifest.models.lantern?.tags).toContain('attachment');
    expect(Math.max(...manifest.models.lantern!.size)).toBeLessThan(0.3);
  });
  it('keeps the pack bundles well inside the 5 MB first-download cap', () => {
    const gz = Object.values(manifest.packs).reduce((a, p) => a + p.gzBytes, 0);
    expect(gz).toBeLessThan(1_500_000);
  });
});

describe('map placements', () => {
  const ids = new Set<string>();
  for (const p of PLACED) ids.add(p.asset);
  for (const s of STAMPS) for (const [id] of s.picks) if (id) ids.add(id);
  for (const r of RUNS) ids.add(r.asset);
  for (const r of TILE_RULES) for (const b of r.bands) for (const [id] of b.picks) if (id) ids.add(id);
  it('reference only manifest asset ids', () => {
    for (const id of ids) expect(manifest.models[id], id).toBeDefined();
  });
  it('place every hand-placed set piece without overlap, and every curated model is used', () => {
    const rep = placePropsReport(buildIslandMap(), lookupFromManifest(manifest), 7);
    expect(rep.skippedPlaced).toEqual([]);
    expect(rep.unknownIds).toEqual([]);
    const used = new Set(rep.props.map((p) => p.asset));
    // Attachments (Corwin's lantern) ride a character socket instead of the map.
    expect(Object.keys(manifest.models).filter((id) => !used.has(id) && !manifest.models[id]!.tags.includes('attachment'))).toEqual([]);
  });
});

describe('S1 inhabitants', () => {
  it('places only characters the kit defines, at most 7 NPCs (≤8 animated actors, R-07)', () => {
    expect(NPC_SPOTS.length).toBeLessThanOrEqual(7);
    for (const n of NPC_SPOTS) expect(CHARACTERS[n.id], n.id).toBeDefined();
  });
});
