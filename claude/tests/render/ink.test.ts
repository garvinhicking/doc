import { describe, expect, it } from 'vitest';
import { type Pt, area, ellipse, mix, outline, smooth, strokePoly, wonkyBox } from '../../src/render/ink';

describe('ink', () => {
  const shapes: Pt[][] = [ellipse(0, 0, 50, 30), [...ellipse(0, 0, 50, 30)].reverse(), wonkyBox(0, 0, 100, 60, 12), smooth([[0, 0], [80, 10], [60, 70], [5, 50]])];
  it.each(shapes.map((s, i) => [i, s] as const))('outline of shape %i surrounds it', (_, shape) => {
    const line = outline(shape, 6);
    expect(Math.abs(area(line))).toBeGreaterThan(Math.abs(area(shape)));
    line.forEach((p, i) => {
      const d = Math.hypot(p[0] - shape[i]![0], p[1] - shape[i]![1]);
      expect(d >= 4 && d <= 9).toBe(true);
    });
  });
  it('is heavier at the lower right', () => {
    const shape = ellipse(0, 0, 50, 50);
    const line = outline(shape, 6);
    const width = (i: number) => Math.hypot(line[i]![0], line[i]![1]) - 50;
    expect(width(5)).toBeGreaterThan(width(19) * 1.5);
  });
  it('strokes are finite', () => expect(strokePoly([[0, 0], [0, 0], [10, 5]], 8).flat().every(Number.isFinite)).toBe(true));
  it('mixes colours', () => expect([mix(0xff0000, 0x0000ff, 0), mix(0xff0000, 0x0000ff, 1)]).toEqual([0xff0000, 0x0000ff]));
});
