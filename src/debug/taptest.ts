// ?taptest=1 (ARCHITECTURE §22 tap-accuracy check): 200 scripted taps, aimed at terrace edges (points just
// inside a tile next to a height change) and at the screen edges, from four camera poses. Each tap goes
// through the same `tapAt(clientX, clientY)` the pointer handler uses; the answer is compared with a raycast
// against the rendered terrain meshes (what the player actually sees under the finger).
// mis-pick = grid pick ≠ rendered surface under the tap. hidden = the aimed-at tile is covered by a nearer
// surface at that pixel (a visibility fact, not a picker error).
import { type Camera, type Object3D, PerspectiveCamera, Vector3 } from 'three';
import { createRng } from '../core/rng';
import { type TileMap, tileIndex } from '../world/islandMap';
import type { PickResult } from '../world/pick';
import { meshTruth } from '../render/picking';
import { topEdgeTileRatio } from '../render/cameraMath';
import { round, showOverlay } from './overlay';

export interface TapHost {
  map: TileMap;
  camera: Camera;
  canvas: HTMLCanvasElement;
  terrain: Object3D[];
  pose(x: number, z: number): void;   // snap the camera focus and render once
  tapAt(clientX: number, clientY: number): PickResult | null;
  config: Record<string, unknown>;
  label: string;
}

export interface TapResult {
  kind: 'isla-taptest'; label: string; build: string; config: Record<string, unknown>;
  taps: number; misPicks: number; hidden: number; offMap: number;
  byKind: Record<string, { taps: number; misPicks: number }>;
  topQuarter: { taps: number; misPicks: number };
  /** Perspective (iso) only: projected tile height at the top edge vs the centre. Parallel projections: 1. */
  topEdgeTileRatio: number;
  samples: { kind: string; sx: number; sy: number; grid: string; truth: string; aim: string }[];
}

const POSES: readonly [number, number][] = [[40, 25], [30, 45], [62, 40], [60, 14]];

export function runTapTest(host: TapHost, total = 200): TapResult {
  const rnd = createRng(2024);
  const m = host.map;
  const rect = host.canvas.getBoundingClientRect();
  const v = new Vector3();
  const res: TapResult = {
    kind: 'isla-taptest', label: host.label, build: __BUILD__, config: host.config,
    taps: 0, misPicks: 0, hidden: 0, offMap: 0, byKind: {}, topQuarter: { taps: 0, misPicks: 0 },
    topEdgeTileRatio: host.camera instanceof PerspectiveCamera ? round(topEdgeTileRatio(Number(host.config.pitchDeg), host.camera.fov), 3) : 1, samples: [],
  };
  const h = (x: number, z: number): number => m.height[tileIndex(m, x, z)] ?? -9;
  const edges: [number, number, number, number][] = []; // tile x, z, dir dx, dz toward the different neighbour
  for (let z = 1; z < m.depth - 1; z++) for (let x = 1; x < m.width - 1; x++) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (h(x + dx, z + dz) !== h(x, z)) edges.push([x, z, dx, dz]);
  }
  const perPose = Math.floor(total / POSES.length);
  const fire = (kind: string, sx: number, sy: number, aim: string): void => {
    const nx = ((sx - rect.left) / rect.width) * 2 - 1, ny = -((sy - rect.top) / rect.height) * 2 + 1;
    const grid = host.tapAt(sx, sy);
    let truth = meshTruth(host.terrain, host.camera, nx, ny);
    if (truth && (truth.x < 0 || truth.z < 0 || truth.x >= m.width || truth.z >= m.depth)) { truth = null; res.offMap++; }
    const g = grid ? `${grid.x},${grid.z}` : 'none', t = truth ? `${truth.x},${truth.z}` : 'none';
    const bad = g !== t;
    res.taps++;
    const k = (res.byKind[kind] ??= { taps: 0, misPicks: 0 });
    k.taps++;
    if (sy - rect.top < rect.height * 0.25) { res.topQuarter.taps++; if (bad) res.topQuarter.misPicks++; }
    if (bad) { res.misPicks++; k.misPicks++; }
    if (aim !== '' && aim !== t) res.hidden++;
    if (bad || res.samples.length < 12) res.samples.push({ kind, sx: round(sx, 1), sy: round(sy, 1), grid: g, truth: t, aim });
  };
  for (const [px, pz] of POSES) {
    host.pose(px, pz);
    let edgeTaps = 0, guard = 0;
    const wantEdge = Math.round(perPose * 0.7);
    while (edgeTaps < wantEdge && guard++ < 5000) {
      const e = edges[Math.floor(rnd() * edges.length)]!;
      const [x, z, dx, dz] = e;
      const top = h(x, z) < 0 ? -0.15 : h(x, z);
      // A point 0.03–0.3 tiles inside the tile, next to the edge that faces the different neighbour.
      const inset = 0.03 + rnd() * 0.27, along = 0.05 + rnd() * 0.9;
      const fx = dx !== 0 ? (dx > 0 ? 1 - inset : inset) : along;
      const fz = dz !== 0 ? (dz > 0 ? 1 - inset : inset) : along;
      v.set(x + fx, top, z + fz).project(host.camera);
      if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98 || v.z > 1) continue;
      fire('terrace-edge', rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height, `${x},${z}`);
      edgeTaps++;
    }
    for (let i = edgeTaps; i < perPose; i++) {
      // Screen edges: within 4% of a random edge.
      const side = Math.floor(rnd() * 4), a = rnd(), b = rnd() * 0.04;
      const fx = side === 0 ? b : side === 1 ? 1 - b : a, fy = side === 2 ? b : side === 3 ? 1 - b : a;
      fire('screen-edge', rect.left + fx * rect.width, rect.top + fy * rect.height, '');
    }
  }
  console.log('ISLA_TAPTEST ' + JSON.stringify(res));
  showOverlay(`?taptest · ${res.label}`, [
    `${res.taps} taps · mis-picks ${res.misPicks} · aimed tile hidden ${res.hidden}`,
    ...Object.entries(res.byKind).map(([k, b]) => `  ${k}: ${b.taps} taps, ${b.misPicks} mis-picks`),
    `top quarter: ${res.topQuarter.taps} taps, ${res.topQuarter.misPicks} mis-picks · top-edge tile ratio ${res.topEdgeTileRatio}`,
  ], res);
  return res;
}
