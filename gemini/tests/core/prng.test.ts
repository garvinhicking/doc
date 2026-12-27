import { describe, expect, it } from 'vitest';
import { createPrng } from '@core/prng';
import { clamp, distanceBetween, pointInRect } from '@core/types';

describe('Seeded PRNG', () => {
  it('produces identical sequences for the same seed and handles 0/negative seeds', () => {
    const a = createPrng(424242);
    const b = createPrng(424242);
    const zeroA = createPrng(0);
    const zeroB = createPrng(0);
    const neg = createPrng(-99);

    const seqA = Array.from({ length: 25 }, () => a.next());
    const seqB = Array.from({ length: 25 }, () => b.next());

    expect(seqA).toEqual(seqB);
    expect(zeroA.next()).toBe(zeroB.next());
    expect(neg.next()).toBeGreaterThanOrEqual(0);
    expect(neg.next()).toBeLessThan(1);
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('produces diverging sequences for different seeds and a balanced distribution', () => {
    const a = createPrng(101);
    const b = createPrng(202);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).not.toEqual(seqB);

    const dist = createPrng(7777);
    let belowHalf = 0;
    const total = 1000;
    for (let i = 0; i < total; i++) {
      if (dist.next() < 0.5) belowHalf++;
    }
    expect(belowHalf).toBeGreaterThan(430);
    expect(belowHalf).toBeLessThan(570);
  });

  it('respects inclusive bounds, validates bad ranges, and handles chance/pick/shuffle/sample', () => {
    const prng = createPrng(9001);
    for (let i = 0; i < 100; i++) {
      const val = prng.intRange(3, 7);
      expect(val).toBeGreaterThanOrEqual(3);
      expect(val).toBeLessThanOrEqual(7);
      expect(Number.isInteger(val)).toBe(true);

      const fval = prng.floatRange(-5, 5);
      expect(fval).toBeGreaterThanOrEqual(-5);
      expect(fval).toBeLessThan(5);
    }

    expect(() => prng.floatRange(10, 5)).toThrow(RangeError);
    expect(() => prng.intRange(10, 5)).toThrow(RangeError);
    expect(() => prng.intRange(1.2, 1.8)).toThrow(RangeError);
    expect(() => prng.pick([])).toThrow(RangeError);

    expect(prng.chance(0)).toBe(false);
    expect(prng.chance(-0.5)).toBe(false);
    expect(prng.chance(1)).toBe(true);
    expect(prng.chance(2)).toBe(true);

    const source = ['a', 'b', 'c', 'd', 'e'] as const;
    const shuffled = prng.shuffle(source);
    expect(source).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect([...shuffled].sort()).toEqual([...source].sort());

    const sampled = prng.sample(source, 3);
    expect(sampled).toHaveLength(3);
    expect(new Set(sampled).size).toBe(3);
    expect(prng.sample(source, 0)).toEqual([]);
    expect(prng.sample(source, 99)).toHaveLength(5);
    expect(prng.sample([], 3)).toEqual([]);

    expect(source).toContain(prng.pick(source));
  });

  it('derives independent deterministic forked streams including fork(0) distinct from parent', () => {
    const rootA = createPrng(77);
    const rootB = createPrng(77);
    const parentNext = createPrng(77).next();

    expect(rootA.fork(0).next()).toBe(rootB.fork(0).next());
    expect(rootA.fork(0).next()).not.toBe(parentNext);
    expect(rootA.fork(1).next()).not.toBe(rootA.fork(2).next());
  });
});

describe('Core geometry helpers', () => {
  it('computes clamp, distanceBetween, and pointInRect accurately', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(25, 0, 10)).toBe(10);

    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5);

    const rect = { x: 10, y: 20, width: 100, height: 50 };
    expect(pointInRect({ x: 10, y: 20 }, rect)).toBe(true);
    expect(pointInRect({ x: 110, y: 70 }, rect)).toBe(true);
    expect(pointInRect({ x: 9, y: 20 }, rect)).toBe(false);
    expect(pointInRect({ x: 50, y: 71 }, rect)).toBe(false);
  });
});
