import { describe, expect, it } from 'vitest';
import { buildIslandMap, createTileMap, tileIndex, Terrain, WATER_Y } from '../../src/world/islandMap';
import { meshChunk, chunkCounts } from '../../src/world/chunkMesher';
import { pickTile } from '../../src/world/pick';
import { placeProps } from '../../src/world/props';
import { lookupFromManifest, type AssetManifest } from '../../src/data/assetManifest';
import manifestJson from '../../public/assets/manifest.json';

const assets = lookupFromManifest(manifestJson as unknown as AssetManifest);
import { REGION_INDEX } from '../../src/world/regions';

describe('island map', () => {
  const m = buildIslandMap();
  it('is 80×64 with 20 chunks and 3 land levels', () => {
    expect([m.width, m.depth]).toEqual([80, 64]);
    expect(chunkCounts(m)).toEqual({ cx: 5, cz: 4 });
    expect(new Set(m.height)).toEqual(new Set([-1, 0, 1, 2]));
  });
  it('has the rime-line hedge, the held pocket and winter beyond it (WORLD §5.3)', () => {
    const at = (x: number, z: number) => String.fromCharCode(m.glyph[tileIndex(m, x, z)]!);
    for (let x = 48; x <= 53; x++) expect(at(x, 26)).toBe('x');
    expect(m.region[tileIndex(m, 53, 24)]).toBe(REGION_INDEX.winterPocket);
    expect(m.region[tileIndex(m, 60, 15)]).toBe(REGION_INDEX.winter);
    expect(m.region[tileIndex(m, 40, 38)]).toBe(REGION_INDEX.hub);
  });
});

describe('chunk mesher', () => {
  it('emits one top quad per tile and skirts only toward lower neighbours', () => {
    const m = createTileMap(16, 16);
    m.height.fill(0);
    m.height[tileIndex(m, 5, 5)] = 1;
    const d = meshChunk(m, 0, 0);
    // 256 tops + 4 skirts around the raised tile + 64 outer-edge skirts down to the island base.
    expect(d.skirtQuads).toBe(4 + 64);
    expect(d.quads).toBe(256 + 68);
    expect(d.positions.length).toBe(d.quads * 12);
    expect(d.indices.length).toBe(d.quads * 6);
  });
  it('meshes the full island in 20 chunks', () => {
    const m = buildIslandMap();
    let q = 0;
    for (let z = 0; z < 4; z++) for (let x = 0; x < 5; x++) q += meshChunk(m, x, z).quads;
    expect(q).toBeGreaterThan(80 * 64);
  });
});

describe('grid pick', () => {
  const m = createTileMap(8, 8);
  m.height.fill(0);
  m.terrain.fill(Terrain.Grass);
  for (let z = 0; z < 4; z++) for (let x = 0; x < 8; x++) m.height[tileIndex(m, x, z)] = 2; // terrace north of z=4
  it('hits a top face straight down', () => {
    expect(pickTile(m, 2.5, 10, 6.5, 0, -1, 0)).toMatchObject({ x: 2, z: 6, face: 'top' });
    expect(pickTile(m, 2.5, 10, 1.5, 0, -1, 0)).toMatchObject({ x: 2, z: 1, face: 'top' });
  });
  it('gives a cliff-face hit to the tile on top of the cliff', () => {
    // A ray travelling north (-z), descending, hits the face at z = 4 below y = 2.
    const r = pickTile(m, 3.5, 1.5, 7, 0, -0.1, -1);
    expect(r).toMatchObject({ x: 3, z: 3, face: 'side' });
  });
  it('treats sea tiles as the water surface', () => {
    const s = createTileMap(4, 4);
    s.height.fill(-1); s.terrain.fill(Terrain.Water);
    const r = pickTile(s, 1.5, 5, 1.5, 0, -1, 0)!;
    expect(r.x).toBe(1);
    expect(5 - r.t).toBeCloseTo(WATER_Y, 5);
  });
  it('returns null for rays that leave the map', () => {
    expect(pickTile(m, -5, 5, -5, -1, -0.1, 0)).toBeNull();
  });
});

describe('props', () => {
  it('are deterministic and mark occluders in occ', () => {
    const a = buildIslandMap(), b = buildIslandMap();
    const pa = placeProps(a, assets, 7), pb = placeProps(b, assets, 7);
    expect(pa.length).toBe(pb.length);
    expect(pa.slice(0, 50)).toEqual(pb.slice(0, 50));
    const occupied = a.occ.reduce((n, v) => n + (v ? 1 : 0), 0);
    expect(occupied).toBeGreaterThan(200);
    for (const p of pa.filter((q) => q.occluder)) expect(a.occ[tileIndex(a, Math.floor(p.x - p.w / 2), Math.floor(p.z - p.d / 2))]).toBe(p.id + 1);
  });
});
