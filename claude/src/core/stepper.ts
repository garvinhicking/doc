export const STEP = 1 / 120;
export const MAX_CATCH_UP = 0.25;

/** Converts variable frame times into a number of fixed simulation steps. */
export class FixedStepper {
  private rest = 0;

  advance(frameSeconds: number): number {
    this.rest += Math.min(Math.max(frameSeconds, 0), MAX_CATCH_UP);
    // The epsilon keeps 2 * (1/120) from losing a step to rounding.
    const steps = Math.floor(this.rest / STEP + 1e-6);
    this.rest = Math.max(0, this.rest - steps * STEP);
    return steps;
  }
}

/** Help that is always on is renewed all the time and gone this soon after it was switched off. */
export const STEADY_SECONDS = 0.3;
