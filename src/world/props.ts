// Prop placement for the S1 island (ARCHITECTURE §6): hand-placed set pieces, building stamps, fence runs and
// per-tile dressing, all from content/maps/island-s1.ts and referencing real pack asset ids (D-037).
// Footprints come from the asset manifest through an AssetLookup, so this stays sim-safe. Fills TileMap.occ
// for occupying props so occlusion and later collision read one grid.
import { createRng } from '../core/rng';
import { KEEP_CLEAR_TALL, PLACED, type Picks, RUNS, STAMPS, TILE_RULES } from '../../content/maps/island-s1';
import type { AssetLookup } from '../data/assetManifest';
import { CHUNK, Terrain, type TileMap, tileIndex, tileTop } from './islandMap';

export const PROP_KINDS = ['tree', 'pine', 'house', 'fence', 'rock', 'grass', 'crop'] as const;
export type PropKind = (typeof PROP_KINDS)[number];

export interface Prop {
  id: number;            // index into the props array; occ stores id + 1
  /** Manifest asset id; null = code-built (crops, D-037). */
  asset: string | null;
  kind: PropKind;        // greybox stand-in and bench bucket
  x: number; z: number;  // world position of the footprint's centre
  y: number;
  yaw: number;
  scale: number;         // content variety only (trees 0.9-1.15); unit scale is baked by the pipeline
  w: number; d: number;  // footprint in tiles after yaw
  occluder: boolean;
  chunk: number;         // chunk index cz * chunksX + cx
}

export interface PlaceReport { props: Prop[]; skippedPlaced: string[]; unknownIds: string[] }

const g = (m: TileMap, x: number, z: number): string => String.fromCharCode(m.glyph[tileIndex(m, x, z)] ?? 126);

export function kindOf(tags: readonly string[]): PropKind {
  for (const k of PROP_KINDS) if (tags.includes(k)) return k;
  return 'rock';
}

export function placeProps(m: TileMap, assets: AssetLookup, seed = 7): Prop[] {
  return placePropsReport(m, assets, seed).props;
}

export function placePropsReport(m: TileMap, assets: AssetLookup, seed = 7): PlaceReport {
  const rnd = createRng(seed);
  const props: Prop[] = [];
  const skippedPlaced: string[] = [], unknownIds = new Set<string>();
  const chunksX = Math.ceil(m.width / CHUNK);
  const free = (x: number, z: number, w: number, d: number): boolean => {
    for (let j = z; j < z + d; j++) for (let k = x; k < x + w; k++) {
      if (k < 0 || j < 0 || k >= m.width || j >= m.depth) return false;
      if (m.occ[tileIndex(m, k, j)] !== 0) return false;
    }
    return true;
  };
  const pick = (picks: Picks): string | null => {
    let total = 0;
    for (const [, w] of picks) total += w;
    let r = rnd() * total;
    for (const [id, w] of picks) { if ((r -= w) < 0) return id; }
    return picks[picks.length - 1]![0];
  };
  const footprintOf = (asset: string | null, quarter: number): [number, number] | null => {
    if (asset === null) return [1, 1];
    const a = assets(asset);
    if (!a) { unknownIds.add(asset); return null; }
    const [w, d] = a.footprint;
    return quarter % 2 === 1 ? [d, w] : [w, d];
  };
  /** Add at footprint min corner (x, z) with centre override for runs; returns false if it did not fit. */
  const add = (asset: string | null, x: number, z: number, quarter: number, opts: { dy?: number; jitterYaw?: boolean; vary?: boolean; cx?: number; occupy?: boolean } = {}): boolean => {
    const fp = footprintOf(asset, quarter);
    if (!fp) return false;
    const [w, d] = fp;
    const info = asset ? assets(asset)! : null;
    const occupy = opts.occupy ?? (info ? info.collision !== 'none' || info.occluder : false);
    if (!free(x, z, w, d)) return false;
    const id = props.length;
    const cx = opts.cx ?? x + w / 2, cz = z + d / 2;
    const i = tileIndex(m, Math.min(m.width - 1, Math.floor(cx)), Math.min(m.depth - 1, Math.floor(cz)));
    const yaw = quarter * (Math.PI / 2) + (opts.jitterYaw ? (rnd() - 0.5) * 0.6 : 0);
    props.push({
      id, asset, kind: info ? kindOf(info.tags) : 'crop', x: cx, z: cz, y: tileTop(m, i) + (opts.dy ?? 0), yaw,
      scale: opts.vary ? 0.9 + rnd() * 0.25 : 1, w, d, occluder: info?.occluder ?? false,
      chunk: Math.floor(cz / CHUNK) * chunksX + Math.floor(cx / CHUNK),
    });
    if (occupy) for (let j = z; j < z + d; j++) for (let k = x; k < x + w; k++) m.occ[tileIndex(m, k, j)] = id + 1;
    return true;
  };

  // 1. Hand-placed set pieces.
  for (const p of PLACED) {
    if (!add(p.asset, p.x, p.z, p.yaw ?? 0, { dy: p.dy, occupy: true })) skippedPlaced.push(`${p.asset}@${p.x},${p.z}`);
  }
  // 2. Building stamps.
  for (const s of STAMPS) {
    const [x0, z0, x1, z1] = s.area ?? [0, 0, m.width - 1, m.depth - 1];
    for (let z = z0; z <= z1; z += s.stride[1]) for (let x = x0; x <= x1; x += s.stride[0]) {
      if (s.chance !== undefined && rnd() >= s.chance) continue;
      const asset = pick(s.picks);
      const fp = footprintOf(asset, 0);
      if (!fp) continue;
      let ok = true;
      for (let j = 0; j < fp[1] && ok; j++) for (let k = 0; k < fp[0] && ok; k++) if (g(m, x + k, z + j) !== s.glyph) ok = false;
      if (ok) add(asset, x, z, 0, { occupy: true });
    }
  }
  // 3. Fence runs along x (first tile row of each glyph band only).
  for (const r of RUNS) for (let z = 0; z < m.depth; z++) {
    let x = 0;
    while (x < m.width) {
      if (g(m, x, z) !== r.glyph || (z > 0 && g(m, x, z - 1) === r.glyph)) { x++; continue; }
      let e = x;
      while (e < m.width && g(m, e, z) === r.glyph) e++;
      const n = Math.max(1, Math.floor((e - x) / r.pitch));
      const pitch = (e - x) / n;
      for (let k = 0; k < n; k++) {
        const cx = x + pitch * (k + 0.5);
        add(r.asset, Math.floor(cx), z, 0, { cx, occupy: true });
      }
      x = e;
    }
  }
  // 4. Per-tile dressing.
  for (let z = 0; z < m.depth; z++) for (let x = 0; x < m.width; x++) {
    const i = tileIndex(m, x, z);
    if (m.occ[i] !== 0) continue;
    const ch = g(m, x, z), t = m.terrain[i]!, r = rnd();
    const rule = TILE_RULES.find((tr) => (tr.glyphs !== undefined && tr.glyphs.includes(ch))
      || (tr.terrain === 'forest' && t === Terrain.Forest) || (tr.terrain === 'sand' && t === Terrain.Sand));
    if (!rule) continue;
    const band = rule.bands.find((b) => r < b.p);
    if (!band) continue;
    const asset = pick(band.picks);
    const quarter = Math.floor(rnd() * 4);
    const fp = asset === null ? [1, 1] : assets(asset)?.footprint;
    if (band.vary && KEEP_CLEAR_TALL.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) {
      // Spend the rolls `add` would have spent, so the rest of the island's dressing does not reshuffle.
      if (fp !== undefined && fp[0] === fp[1]) rnd();
      rnd();
      continue;
    }
    // 0.3: crops are sim state (systems/farming), never placed props. A null pick still spends the yaw-jitter roll
    // `add` would have spent, so the rest of the island's dressing does not reshuffle; the 3×3 bed stays bare soil.
    if (asset === null) { rnd(); continue; }
    add(asset, x, z, quarter, { jitterYaw: fp !== undefined && fp[0] === fp[1], vary: band.vary });
  }
  return { props, skippedPlaced, unknownIds: [...unknownIds] };
}
