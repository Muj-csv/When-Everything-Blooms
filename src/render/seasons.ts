// S1 season rows and the scripted release tween (the Exhale, ART_DIRECTION §3.3). Uniform writes only:
// no chunk rebuild, no new draws. Values are greybox stand-ins; data/seasons.ts (Artisan) will own them.
import { REGION_INDEX } from '../world/regions';
import { type SeasonLook, setRow, type WorldUniforms } from './regionTint';

const NEUTRAL: SeasonLook = { grade: [1, 1, 1, 1], cover: [1, 1, 1, 0], fog: [0.85, 0.9, 0.9, 0.04] };

export const S1_LOOKS: Record<number, SeasonLook> = {
  [REGION_INDEX.hub]: NEUTRAL,
  [REGION_INDEX.spring]: { grade: [1.02, 1.0, 0.96, 0.9], cover: [0.85, 0.8, 0.92, 0.12], fog: [0.78, 0.74, 0.86, 0.18] },
  [REGION_INDEX.summerCoast]: { grade: [1.08, 0.98, 0.9, 1.08], cover: [1, 1, 1, 0], fog: [0.98, 0.82, 0.68, 0.14] },
  [REGION_INDEX.autumn]: { grade: [1.08, 0.94, 0.78, 1.05], cover: [0.75, 0.42, 0.2, 0.35], fog: [0.85, 0.7, 0.55, 0.12] },
  [REGION_INDEX.winter]: { grade: [0.9, 0.96, 1.08, 0.7], cover: [0.94, 0.97, 1.0, 0.85], fog: [0.86, 0.9, 0.96, 0.42] },
  [REGION_INDEX.observatory]: { grade: [0.75, 0.78, 1.0, 0.75], cover: [0.94, 0.97, 1.0, 0.7], fog: [0.45, 0.5, 0.72, 0.4] },
  [REGION_INDEX.sanctuary]: { grade: [1.1, 0.95, 0.8, 1], cover: [1, 1, 1, 0], fog: [0.9, 0.7, 0.45, 0.2] },
  [REGION_INDEX.winterPocket]: { grade: [0.9, 0.96, 1.08, 0.7], cover: [0.94, 0.97, 1.0, 0.85], fog: [0.86, 0.9, 0.96, 0.42] },
};

export function applyS1Looks(u: WorldUniforms): void {
  for (let r = 0; r < 8; r++) setRow(u, r, S1_LOOKS[r] ?? NEUTRAL);
}

export const RELEASE_MS = 4000;
const WAVE_START = 300, WAVE_END = 3800;

/** Scripted release of the winter rows (held → the hub's cycling look), driven by a wave from `origin`. */
export class ReleaseTween {
  private t = -1;
  private readonly to = S1_LOOKS[REGION_INDEX.hub]!;
  private speed = 6;
  private hold = false;
  done = false;
  constructor(private readonly u: WorldUniforms, private readonly ox: number, private readonly oz: number, farthest: number) {
    // ART §3.3 asks ~6 tiles/s; the front must reach the farthest held tile by 3.8 s so nothing pops at the end.
    this.speed = Math.max(6, (farthest + 3) / ((WAVE_END - WAVE_START) / 1000));
  }

  start(): void {
    applyS1Looks(this.u);
    const u = this.u;
    u.uWaveMask.value = (1 << REGION_INDEX.winter) | (1 << REGION_INDEX.winterPocket);
    u.uWaveGrade.value.fromArray(this.to.grade); u.uWaveCover.value.fromArray(this.to.cover); u.uWaveFog.value.fromArray(this.to.fog);
    this.t = 0; this.done = false; this.hold = false;
    this.apply();
  }

  /** Jump to a time (ms) inside the tween; used for deterministic mid-frame screenshots. */
  seek(ms: number, hold = true): void {
    if (this.t < 0 || this.done) this.start();
    this.t = ms; this.hold = hold; this.done = false;
    this.apply();
  }

  update(dtMs: number): void {
    if (this.t < 0 || this.done || this.hold) return;
    this.t += dtMs;
    this.apply();
  }

  private apply(): void {
    const u = this.u.uWave.value;
    const k = Math.max(0, this.t - WAVE_START) / 1000;
    u.set(this.ox, this.oz, this.t < WAVE_START ? -1 : k * this.speed, 3);
    if (this.t >= RELEASE_MS) {
      setRow(this.u, REGION_INDEX.winter, this.to);
      setRow(this.u, REGION_INDEX.winterPocket, this.to);
      u.z = -1; this.u.uWaveMask.value = 0;
      this.done = true;
    }
  }

  get timeMs(): number { return this.t; }
}
