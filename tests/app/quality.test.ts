import { describe, expect, it } from 'vitest';
import { Quality, WINDOW } from '../../src/app/quality';

/** Runs a device whose frame time depends on the resolution. */
function run(quality: Quality, frameMs: (resolution: number) => number, windows = 20): number {
  let changes = 0;
  for (let i = 0; i < WINDOW * windows; i++) if (quality.frame(frameMs(quality.resolution))) changes++;
  return changes;
}

describe('quality', () => {
  it('stays sharp on a fast 120 Hz screen', () => {
    const q = new Quality(2);
    expect([run(q, () => 8.33), q.resolution]).toEqual([0, 2]);
  });

  it('tries once on a 60 Hz screen and returns to full sharpness', () => {
    const q = new Quality(2);
    expect([run(q, () => 16.7), q.resolution]).toEqual([2, 2]);
  });

  it('goes down as far as it helps', () => {
    const slow = new Quality(3);
    run(slow, (r) => 8 * r * r);
    expect(slow.resolution).toBe(1);
    const medium = new Quality(2);
    run(medium, (r) => Math.max(8.33, 4 * r * r));
    expect(medium.resolution).toBe(1.5);
  });

  it('reacts when the device gets slow later, for example when it is hot', () => {
    const q = new Quality(2);
    run(q, () => 8.33);
    run(q, (r) => 5 * r * r);
    expect(q.resolution).toBeLessThan(2);
  });

  it('ignores hiccups and has nothing to try on a coarse screen', () => {
    const q = new Quality(1);
    expect(run(q, () => 40)).toBe(0);
    expect(run(new Quality(2), () => 500)).toBe(0);
  });
});
