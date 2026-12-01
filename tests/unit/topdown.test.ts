// D-041 top-down camera: oblique projection maths, its exact inverse (picking), the three.js camera built from it,
// the map-edge clamp, the WASD mapping, the zoom sets and the Stardew-style cover test.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import {
  clampAxis, clampObliqueFocus, keyDirFor, obliqueDir, obliqueFromNdc, obliqueToNdc, obliquePitch, type ObliqueView,
} from '../../src/render/cameraMath';
import { TopDownCameraRig } from '../../src/render/topDownRig';
import { pickOblique } from '../../src/render/picking';
import { coversPlayer } from '../../src/render/occlusion';
import { buildIslandMap, createTileMap, tileIndex, tileTop, WATER_Y } from '../../src/world/islandMap';
import { TOPDOWN_CAMERA, zoomClass } from '../../src/data/camera';
import type { Prop } from '../../src/world/props';

const view = (k: number, fx = 40, fz = 30, halfW = 7.5, halfH = 3.5): ObliqueView => ({ fx, fy: 0, fz, k, halfW, halfH });

describe('oblique projection', () => {
  it('maps ground tiles to squares and height to screen-up at k tiles per metre', () => {
    for (const k of [1, 0.8]) {
      const v = view(k);
      const a = obliqueToNdc(v, 40, 0, 30), b = obliqueToNdc(v, 41, 0, 30), c = obliqueToNdc(v, 40, 0, 31), d = obliqueToNdc(v, 40, 1, 30);
      expect((b.x - a.x) * v.halfW).toBeCloseTo(1, 9);      // +x = one tile right
      expect((a.y - c.y) * v.halfH).toBeCloseTo(1, 9);      // +z = one tile down (south)
      expect((d.y - a.y) * v.halfH).toBeCloseTo(k, 9);      // +y = k tiles up
      expect(d.x).toBeCloseTo(a.x, 9);
    }
  });
  it('the inverse round-trips every point at its own height', () => {
    for (const k of [1, 0.8, 0.6]) {
      const v = view(k, 33.5, 37, 4.5, 9.7);
      for (const [x, y, z] of [[30.2, 0, 35.9], [36.7, 1, 41.3], [33.5, 2, 30.01], [29, -0.15, 45]] as const) {
        const n = obliqueToNdc(v, x, y, z);
        const g = obliqueFromNdc(v, n.x, n.y, y);
        expect(g.x).toBeCloseTo(x, 9);
        expect(g.z).toBeCloseTo(z, 9);
      }
    }
  });
  it('points along the view direction share a pixel', () => {
    const v = view(0.8), d = obliqueDir(0.8);
    const a = obliqueToNdc(v, 40, 0, 30), b = obliqueToNdc(v, 40 + d.x * 3, d.y * 3, 30 + d.z * 3);
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
  });
});

describe('TopDownCameraRig (three.js camera)', () => {
  const bounds = { minX: 0, minZ: 0, maxX: 80, maxZ: 64 };
  for (const k of [1, 0.8]) {
    it(`k=${k}: the custom projection matrix equals the oblique maths, and faces toward (0,1,k) are front faces`, () => {
      const rig = new TopDownCameraRig({ k, touch: true, bounds, groundY: WATER_Y, zoomIndex: 1 });
      rig.setViewport(844, 390);
      rig.snapTo(33.5, 0, 39.5);
      expect(rig.yawDeg).toBe(0);
      expect(rig.pitch).toBeCloseTo(obliquePitch(k), 12);
      for (const [x, y, z] of [[33.5, 0, 39.5], [30, 0, 38], [37, 1.7, 41], [35, 3, 42.5]] as const) {
        const p = new Vector3(x, y, z).project(rig.camera);
        const n = obliqueToNdc(rig.view, x, y, z);
        expect(p.x).toBeCloseTo(n.x, 6);
        expect(p.y).toBeCloseTo(n.y, 6);
        expect(Math.abs(p.z)).toBeLessThan(1); // inside near/far
      }
      // Depth: further south (and higher) is nearer the viewer.
      const zN = new Vector3(33, 0, 38).project(rig.camera).z, zS = new Vector3(33, 0, 39).project(rig.camera).z;
      expect(zS).toBeLessThan(zN);
      // The camera looks along (0, -1, -k): a south-facing front and a top face face it, a north face does not.
      const fwd = new Vector3(); rig.camera.getWorldDirection(fwd);
      const d = obliqueDir(k);
      expect(fwd.x).toBeCloseTo(d.x, 9); expect(fwd.y).toBeCloseTo(d.y, 9); expect(fwd.z).toBeCloseTo(d.z, 9);
      expect(new Vector3(0, 0, 1).dot(fwd)).toBeLessThan(0);
      expect(new Vector3(0, 1, 0).dot(fwd)).toBeLessThan(0);
      expect(new Vector3(0, 0, -1).dot(fwd)).toBeGreaterThan(0);
      // The inverse matrix is kept in step (three's ray-casting and unproject use it).
      const u = new Vector3(0.3, -0.4, 0).unproject(rig.camera);
      const back = u.clone().project(rig.camera);
      expect(back.x).toBeCloseTo(0.3, 6); expect(back.y).toBeCloseTo(-0.4, 6);
    });
  }
  it('zoom steps are tiles across the width per device class (data/camera.ts)', () => {
    const cases: [boolean, number, number, number][] = [[true, 844, 390, 15], [true, 390, 844, 9], [false, 1280, 720, 20]];
    for (const [touch, w, h, tiles] of cases) {
      const rig = new TopDownCameraRig({ k: 1, touch, bounds, groundY: WATER_Y, zoomIndex: TOPDOWN_CAMERA.defaultZoomIndex });
      rig.setViewport(w, h);
      rig.snapTo(40, 0, 32);
      expect(rig.zoomVisibleTiles).toBe(tiles);
      expect(rig.zoomSteps.length).toBe(3);
      expect((rig.view.halfW * 2)).toBeCloseTo(tiles, 9);
      expect(rig.view.halfH / rig.view.halfW).toBeCloseTo(h / w, 9); // square tiles
    }
    expect(zoomClass(true, 390, 844)).toBe('phonePortrait');
    expect(zoomClass(false, 390, 844)).toBe('desktop');
  });
  it('clamps to the map edges: the view never shows past the sea plane', () => {
    const rig = new TopDownCameraRig({ k: 1, touch: false, bounds, groundY: WATER_Y, zoomIndex: 2 });
    rig.setViewport(1280, 720);
    for (const [x, z] of [[0.5, 0.5], [79.5, 63.5], [2, 60], [78, 3]] as const) {
      rig.snapTo(x, 0, z);
      for (const [nx, ny] of [[-1, -1], [1, 1], [-1, 1], [1, -1]] as const) {
        const g = obliqueFromNdc(rig.view, nx, ny, WATER_Y);
        expect(g.x).toBeGreaterThanOrEqual(-1e-9); expect(g.x).toBeLessThanOrEqual(80 + 1e-9);
        expect(g.z).toBeGreaterThanOrEqual(-1e-9); expect(g.z).toBeLessThanOrEqual(64 + 1e-9);
      }
    }
  });
  it('centres an axis the map is too small to fill', () => {
    expect(clampAxis(3, 10, 10, 0, 12)).toBe(6);
    expect(clampAxis(3, 2, 2, 0, 12)).toBe(3);
    expect(clampAxis(-5, 2, 2, 0, 12)).toBe(2);
    const c = clampObliqueFocus(view(1, 5, 5, 10, 3), 0, { minX: 0, minZ: 0, maxX: 12, maxZ: 40 });
    expect(c.fx).toBe(6);
    expect(c.fz).toBe(5); // z has room: unchanged
  });
});

describe('top-down picking (exact inverse)', () => {
  it('picks the tile under every sampled pixel on a flat map, at any zoom and both orientations', () => {
    const m = createTileMap(40, 40);
    m.height.fill(0);
    for (const k of [1, 0.8]) for (const [w, h, touch] of [[844, 390, true], [390, 844, true], [1280, 720, false]] as const) for (const zi of [0, 1, 2]) {
      const rig = new TopDownCameraRig({ k, touch, bounds: { minX: 0, minZ: 0, maxX: 40, maxZ: 40 }, groundY: WATER_Y, zoomIndex: zi });
      rig.setViewport(w, h);
      rig.snapTo(20, 0, 20);
      for (let i = 0; i < 50; i++) {
        const tx = 14 + ((i * 7) % 12) + 0.13 + (i % 5) * 0.17, tz = 15 + ((i * 3) % 9) + 0.21 + (i % 3) * 0.2;
        const n = obliqueToNdc(rig.view, tx, 0, tz);
        if (Math.abs(n.x) > 1 || Math.abs(n.y) > 1) continue;
        const p = pickOblique(m, rig.view, n.x, n.y);
        expect(p && [p.x, p.z]).toEqual([Math.floor(tx), Math.floor(tz)]);
      }
    }
  });
  it('a tap on a cliff front picks the tile on top of that cliff; its top picks itself', () => {
    const m = createTileMap(20, 20);
    m.height.fill(0);
    for (let x = 0; x < 20; x++) for (let z = 0; z < 10; z++) m.height[tileIndex(m, x, z)] = 1; // plateau to the north, front face at z = 10
    const v = view(1, 10, 10, 5, 5);
    // The south front of the plateau, halfway up, above tile (10, 9) at z = 10.
    const front = obliqueToNdc(v, 10.5, 0.5, 10);
    expect(pickOblique(m, v, front.x, front.y)).toMatchObject({ x: 10, z: 9, face: 'side' });
    const top = obliqueToNdc(v, 10.5, tileTop(m, tileIndex(m, 10, 8)), 8.5);
    expect(pickOblique(m, v, top.x, top.y)).toMatchObject({ x: 10, z: 8, face: 'top' });
    const below = obliqueToNdc(v, 10.5, 0, 10.4);
    expect(pickOblique(m, v, below.x, below.y)).toMatchObject({ x: 10, z: 10 });
  });
  it('agrees with three’s camera ray on the island heightfield', () => {
    const m = buildIslandMap();
    const rig = new TopDownCameraRig({ k: 1, touch: true, bounds: { minX: 0, minZ: 0, maxX: 80, maxZ: 64 }, groundY: WATER_Y, zoomIndex: 1 });
    rig.setViewport(390, 844);
    rig.snapTo(44, 0, 30);
    for (let i = 0; i < 80; i++) {
      const nx = -0.95 + (i % 10) * 0.21, ny = -0.95 + Math.floor(i / 10) * 0.27;
      const o = new Vector3(nx, ny, -1).unproject(rig.camera), f = new Vector3(nx, ny, 1).unproject(rig.camera);
      const g = obliqueFromNdc(rig.view, nx, ny, 0);
      const t = (o.y - 0) / (o.y - f.y);
      expect(o.x + (f.x - o.x) * t).toBeCloseTo(g.x, 6);
      expect(o.z + (f.z - o.z) * t).toBeCloseTo(g.z, 6);
    }
  });
});

describe('keys along the screen axes', () => {
  it('top-down (yaw 0): W = north, S = south, D = east, A = west, no diagonal remap', () => {
    expect(keyDirFor(0, 1, 0)).toEqual({ dx: 0, dz: -1 });
    expect(keyDirFor(0, -1, 0)).toEqual({ dx: 0, dz: 1 });
    expect(keyDirFor(0, 0, 1)).toEqual({ dx: 1, dz: 0 });
    expect(keyDirFor(0, 0, -1)).toEqual({ dx: -1, dz: 0 });
    expect(keyDirFor(0, 1, 1)).toEqual({ dx: 0.7071, dz: -0.7071 });
    expect(keyDirFor(0, 0, 0)).toEqual({ dx: 0, dz: 0 });
  });
  it('iso rig (yaw 45) keeps its screen-relative diagonal', () => {
    expect(keyDirFor(45, 1, 0)).toEqual({ dx: -0.7071, dz: -0.7071 });
  });
});

describe('Stardew-style cover test', () => {
  const prop = (x: number, z: number, d = 1): Prop => ({ id: 0, asset: 'tree', kind: 'tree', x, z, y: 0, yaw: 0, scale: 1, w: 1, d, occluder: true, chunk: 0 });
  const tree = { w: 2.4, h: 4 };
  it('fades a tall tree just south of the player, not one north of it', () => {
    expect(coversPlayer(prop(10.5, 12.5), tree, 10.5, 10.5, 1)).toBe(true);
    expect(coversPlayer(prop(10.5, 8.5), tree, 10.5, 10.5, 1)).toBe(false);
  });
  it('needs the prop to reach the player: short or far-south props do not fade', () => {
    expect(coversPlayer(prop(10.5, 12.5), { w: 1, h: 0.8 }, 10.5, 10.5, 1)).toBe(false);
    expect(coversPlayer(prop(10.5, 16.5), tree, 10.5, 10.5, 1)).toBe(false);
    expect(coversPlayer(prop(10.5, 14.5), tree, 10.5, 10.5, 1)).toBe(true);
    expect(coversPlayer(prop(10.5, 14.5), tree, 10.5, 10.5, 0.8)).toBe(false); // lower k: draws shorter
  });
  it('needs an x overlap', () => {
    expect(coversPlayer(prop(13.5, 12.5), tree, 10.5, 10.5, 1)).toBe(false);
    expect(coversPlayer(prop(12, 12.5), tree, 10.5, 10.5, 1)).toBe(true);
  });
});
