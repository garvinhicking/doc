import { describe, expect, it } from 'vitest';
import { Drop } from '../../src/core/drop';
import { Rng } from '../../src/core/rng';

describe('something falls into the menu', () => {
  for (const [w, h] of [[1180, 820], [667, 375], [1024, 768], [2560, 1080]] as const) it(`hops out at the side of ${w} x ${h}`, () => {
    const sides = new Set<boolean>();
    for (let seed = 1; seed <= 60; seed++) {
      const drop = new Drop(Rng.fromSeed(seed), w, h, h * 0.13);
      expect(drop.y).toBeLessThan(0);
      const from = drop.angle;
      let [time, flattest, longest] = [0, 0, 0];
      while (!drop.gone && time < 10) {
        drop.advance(1 / 60);
        time += 1 / 60;
        flattest = Math.max(flattest, drop.squash);
        longest = Math.min(longest, drop.squash);
        expect(drop.y).toBeLessThanOrEqual(h - drop.radius);
        expect(drop.scale.x * drop.scale.y).toBeCloseTo(1);
      }
      expect(time).toBeGreaterThan(2);
      expect(time).toBeLessThan(6);
      expect(drop.bounces).toBeGreaterThanOrEqual(2);
      expect(flattest).toBeGreaterThan(0.2);
      expect(longest).toBeLessThan(-0.08);
      expect(Math.abs(drop.angle - from)).toBeGreaterThan(Math.PI);
      sides.add(drop.x > 0);
    }
    expect(sides.size).toBe(2);
  });
});
