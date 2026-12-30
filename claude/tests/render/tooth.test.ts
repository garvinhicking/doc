import { describe, expect, it } from 'vitest';
import { TOOTH_COUNT, toothBox } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import { area } from '../../src/render/ink';
import { toothShape } from '../../src/render/tooth';

const SHAPES: Look['teeth'][] = ['gappy', 'crooked', 'hare', 'fangs', 'dino', 'pointy', 'square', 'bunny'];

describe('the outline that glows', () => {
  it.each(SHAPES)('%s: goes around the whole tooth, from the gum to the tip', (shape) => {
    for (let i = 0; i < TOOTH_COUNT; i++) {
      const { width, height, upper } = toothBox(i, 1);
      const { poly } = toothShape(shape, i, width / 2, height / 2, upper ? 1 : -1);
      const ys = poly.map(([, y]) => y * (upper ? 1 : -1));
      expect(Math.min(...ys)).toBeLessThanOrEqual(-height / 2);
      expect(Math.max(...ys)).toBeGreaterThan(0);
      // Long teeth reach far out of their box, short ones stay inside.
      expect(Math.abs(area(poly))).toBeGreaterThan(width * height * 0.35);
      expect(new Set(poly.map(String)).size).toBe(poly.length);
    }
  });
});
