import { describe, expect, it } from 'vitest';
import { solveClip, solveLens, springStep, topEdgeTileRatio, DEG } from '../../src/render/cameraMath';
import { parseFlags } from '../../src/render/flags';

describe('solveLens', () => {
  it('landscape: visible height at the target equals the zoom step', () => {
    const l = solveLens({ fovDeg: 22, aspect: 16 / 9, visibleTiles: 12 });
    expect(l.vfovDeg).toBeCloseTo(22, 6);
    expect(2 * l.distance * Math.tan((l.vfovDeg * DEG) / 2)).toBeCloseTo(12, 6);
  });
  it('portrait: solves on the horizontal axis and caps the vertical FOV at 26°', () => {
    const l = solveLens({ fovDeg: 22, aspect: 390 / 844, visibleTiles: 12 });
    expect(l.vfovDeg).toBeCloseTo(26, 6);
    expect(2 * l.distance * Math.tan((l.hfovDeg * DEG) / 2)).toBeCloseTo(12, 6);
  });
  it('wider FOV moves the camera closer for the same visible width', () => {
    const a = solveLens({ fovDeg: 20, aspect: 2, visibleTiles: 12 }), b = solveLens({ fovDeg: 30, aspect: 2, visibleTiles: 12 });
    expect(b.distance).toBeLessThan(a.distance);
  });
});

describe('solveClip', () => {
  it('keeps near > 0, far > distance and a tight ratio', () => {
    const { near, far } = solveClip(31, 40, 22, -4, 8);
    expect(near).toBeGreaterThan(1);
    expect(far).toBeGreaterThan(31);
    expect(far / near).toBeLessThan(200);
  });
});

describe('topEdgeTileRatio', () => {
  it('matches ART_DIRECTION §5 (22° → 0.57, 30° → 0.43 at pitch 40°)', () => {
    expect(topEdgeTileRatio(40, 22)).toBeCloseTo(0.57, 2);
    expect(topEdgeTileRatio(40, 30)).toBeCloseTo(0.43, 2);
  });
});

describe('springStep', () => {
  it('converges without overshoot (critically damped)', () => {
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let i = 0; i < 240; i++) { springStep(s, 10, 6, 1 / 60); max = Math.max(max, s.x); }
    expect(s.x).toBeCloseTo(10, 2);
    expect(max).toBeLessThanOrEqual(10.0001);
  });
});

describe('parseFlags', () => {
  it('honours camera flags only in dev/test builds', () => {
    expect(parseFlags('?fov=25&pitch=35&taptest=1', true)).toMatchObject({ fov: 25, pitch: 35, taptest: true });
    expect(parseFlags('?fov=25&pitch=35&taptest=1&bench', false)).toMatchObject({ fov: 22, pitch: 40, taptest: false, bench: true });
  });
  it('D-041: the top-down camera is the default; ?cam=iso and ?k= work in every build (comparison round)', () => {
    expect(parseFlags('', false)).toMatchObject({ cam: 'stardew', k: null });
    expect(parseFlags('?cam=iso', false)).toMatchObject({ cam: 'iso' });
    expect(parseFlags('?k=0.8', false)).toMatchObject({ cam: 'stardew', k: 0.8 });
    expect(parseFlags('?k=9', true).k).toBe(1.5);
  });
});
