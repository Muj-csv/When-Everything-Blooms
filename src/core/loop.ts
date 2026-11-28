// Fixed-step accumulator (ARCHITECTURE §3 frame order): the frame's delta (clamped) is spent in whole 1/60 s
// sim steps, at most `maxSteps` per frame; the remainder gives the render interpolation factor. The caller
// passes time in; this module never reads a clock.
import { STEP_MS } from './sim';

export class FixedStep {
  private acc = 0;
  constructor(private readonly maxSteps = 5, private readonly maxFrameMs = 100) {}

  /** Returns how many sim steps to run for a frame that took `frameMs`. */
  advance(frameMs: number): number {
    this.acc += Math.min(this.maxFrameMs, Math.max(0, frameMs));
    let n = 0;
    while (this.acc >= STEP_MS && n < this.maxSteps) { this.acc -= STEP_MS; n++; }
    if (n === this.maxSteps && this.acc >= STEP_MS) this.acc = 0; // fell behind: drop the backlog
    return n;
  }

  /** 0..1: how far the frame is between the last step and the next (render lerp factor). */
  get alpha(): number { return this.acc / STEP_MS; }

  /** After a hidden tab: forget the backlog. */
  reset(): void { this.acc = 0; }
}
