// TileMap for an area (ARCHITECTURE §6) and the S1 island decoder. Pure data: no three.js, no DOM.
import { MASTER_ROWS, SLICE_ROWS, SLICE_X0 } from '../../content/maps/island-s1';
import { REGION_INDEX } from './regions';

export const Terrain = { Water: 0, Sand: 1, Grass: 2, Soil: 3, Path: 4, Cliff: 5, Snow: 6, Wood: 7, Forest: 8, Ice: 9 } as const;
export type Terrain = (typeof Terrain)[keyof typeof Terrain];

export const WATER_Y = -0.15;   // sea surface; sea tiles sit at height -1
export const CHUNK = 16;

/** Per-tile state bits (ARCHITECTURE §6). Planted mirrors the crop store (systems/farming): a crop stands here. */
export const TileFlag = { Tilled: 1, Watered: 2, Blocked: 4, NoBuild: 8, Planted: 16 } as const;
/** Tilled soil sits this far above its tile (ARCHITECTURE §7: protects depth on the 0.04 m soil lift). */
export const TILLED_LIFT = 0.04;

export interface TileMap {
  readonly width: number;
  readonly depth: number;
  readonly terrain: Uint8Array;
  /** Integer 1 m levels; -1 = sea floor. */
  readonly height: Int8Array;
  readonly region: Uint8Array;
  /** Occupying object index + 1 (0 = empty). Filled by props placement. */
  readonly occ: Uint16Array;
  /** TileFlag bits; the sim owns every write. */
  readonly flags: Uint8Array;
  /** Authoring char per tile (S1 only; lets placement read the layout legend). */
  readonly glyph: Uint8Array;
}

export function createTileMap(width: number, depth: number): TileMap {
  const n = width * depth;
  return {
    width, depth,
    terrain: new Uint8Array(n), height: new Int8Array(n), region: new Uint8Array(n),
    occ: new Uint16Array(n), flags: new Uint8Array(n), glyph: new Uint8Array(n),
  };
}

export const tileIndex = (m: TileMap, x: number, z: number): number => z * m.width + x;
export const inBounds = (m: TileMap, x: number, z: number): boolean => x >= 0 && z >= 0 && x < m.width && z < m.depth;

/** Top surface y of a tile, as rendered (sea tiles show the water surface). */
export function tileTop(m: TileMap, i: number): number {
  const h = m.height[i] ?? -1;
  return m.terrain[i] === Terrain.Water && h < 0 ? WATER_Y : h;
}

type Cell = { t: Terrain; h: number };
const MASTER: Record<string, Cell> = {
  '~': { t: Terrain.Water, h: -1 }, '.': { t: Terrain.Sand, h: 0 }, '"': { t: Terrain.Grass, h: 1 },
  T: { t: Terrain.Forest, h: 1 }, '^': { t: Terrain.Cliff, h: 2 }, '*': { t: Terrain.Snow, h: 1 },
  m: { t: Terrain.Grass, h: 1 }, F: { t: Terrain.Soil, h: 1 }, '#': { t: Terrain.Path, h: 1 },
  h: { t: Terrain.Wood, h: 0 }, '|': { t: Terrain.Water, h: 0 }, '=': { t: Terrain.Wood, h: 1 },
  '+': { t: Terrain.Path, h: 1 }, n: { t: Terrain.Grass, h: 1 }, x: { t: Terrain.Snow, h: 1 },
  H: { t: Terrain.Wood, h: 0 }, W: { t: Terrain.Grass, h: 1 }, S: { t: Terrain.Cliff, h: 2 },
  K: { t: Terrain.Cliff, h: 2 }, C: { t: Terrain.Grass, h: 1 }, t: { t: Terrain.Grass, h: 1 },
  s: { t: Terrain.Path, h: 1 }, R: { t: Terrain.Path, h: 1 }, o: { t: Terrain.Path, h: 1 },
  $: { t: Terrain.Sand, h: 0 }, b: { t: Terrain.Sand, h: 0 }, A: { t: Terrain.Wood, h: 0 },
};
const SLICE: Record<string, Cell> = {
  ...MASTER,
  g: { t: Terrain.Path, h: 1 }, p: { t: Terrain.Snow, h: 1 }, I: { t: Terrain.Ice, h: 1 },
  i: { t: Terrain.Ice, h: 1 }, r: { t: Terrain.Soil, h: 1 }, l: { t: Terrain.Path, h: 1 },
  S: { t: Terrain.Path, h: 1 }, N: { t: Terrain.Path, h: 1 }, B: { t: Terrain.Path, h: 1 },
  _: { t: Terrain.Grass, h: 1 }, Y: { t: Terrain.Sand, h: 0 }, P: { t: Terrain.Soil, h: 1 },
  R: { t: Terrain.Path, h: 1 }, '|': { t: Terrain.Water, h: 0 },
};

/** Region by rectangle (WORLD §5.2 areas), then the slice's pocket tiles. */
function regionAt(x: number, z: number, glyph: string): number {
  if (glyph === 'p' || glyph === 'I' || (glyph === 'i' && z < 28)) return REGION_INDEX.winterPocket;
  if (x >= 62 && z <= 9) return REGION_INDEX.observatory;
  if (x >= 46 && z <= 25) return REGION_INDEX.winter;
  if (x <= 45 && z <= 23) return REGION_INDEX.autumn;
  if (x <= 21 && z >= 26 && z <= 51) return REGION_INDEX.spring;
  if (x >= 62 && z >= 26 && z <= 51) return REGION_INDEX.summerCoast;
  return REGION_INDEX.hub;
}

/** Tile count of the authored island (80×64); the save validator needs it before the map is built. */
export const ISLAND_TILES = MASTER_ROWS[0]!.length * 2 * MASTER_ROWS.length * 2;

/** Decode the authored S1 layout into an 80×64 TileMap. */
export function buildIslandMap(): TileMap {
  const W = MASTER_ROWS[0]!.length * 2, D = MASTER_ROWS.length * 2;
  const m = createTileMap(W, D);
  const put = (x: number, z: number, ch: string, table: Record<string, Cell>): void => {
    const c = table[ch] ?? table['"']!;
    const i = tileIndex(m, x, z);
    m.terrain[i] = c.t; m.height[i] = c.h; m.glyph[i] = ch.charCodeAt(0);
  };
  MASTER_ROWS.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]!;
      for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) put(c * 2 + dx, r * 2 + dz, ch, MASTER);
    }
  });
  for (const [z0, row] of SLICE_ROWS) {
    if (z0 > 50) continue; // sea rows: the master map already has them
    for (let c = 0; c < row.length; c++) for (let dz = 0; dz < 2; dz++) put(SLICE_X0 + c, z0 + dz, row[c]!, SLICE);
  }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = tileIndex(m, x, z);
    m.region[i] = regionAt(x, z, String.fromCharCode(m.glyph[i]!));
  }
  return m;
}
