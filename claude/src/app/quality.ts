/** Frames per measurement, without the hiccups. */
export const WINDOW = 100;
/** Anything slower than this misses 120 Hz. */
const GOAL_MS = 9;
const HICCUP_MS = 100;
const MAX_TRIALS = 3;

/**
 * Finds the sharpest resolution the device draws fluently. The frame rate alone does not tell whether screen or graphics
 * are the limit, so a lower resolution is tried and kept only if it helps.
 */
export class Quality {
  private readonly levels: readonly number[];
  private level = 0;
  private sum = 0;
  private count = 0;
  private trials = 0;
  /** Mean frame time before the running trial. */
  private before: number | null = null;
  /** Frame time the device has settled on. */
  private settled: number | null = null;

  constructor(pixelRatio: number) {
    const best = Math.min(Math.max(pixelRatio, 1), 2);
    this.levels = [best, 1.5, 1].filter((v, i) => i === 0 || v < best);
  }

  get resolution(): number {
    return this.levels[this.level]!;
  }

  /** Takes the time of one frame. Returns true when the resolution has changed. */
  frame(ms: number): boolean {
    if (ms > HICCUP_MS) return false;
    this.sum += ms;
    if (++this.count < WINDOW) return false;
    const mean = this.sum / this.count;
    this.sum = this.count = 0;
    if (this.before !== null) {
      const helped = mean < this.before * 0.8;
      this.before = null;
      this.settled = mean;
      if (!helped) {
        this.level--;
        return true;
      }
    } else if (this.settled !== null && mean < this.settled * 1.35) {
      return false;
    }
    if (mean <= GOAL_MS || this.level === this.levels.length - 1 || this.trials === MAX_TRIALS) return false;
    this.trials++;
    this.before = mean;
    this.level++;
    return true;
  }
}
