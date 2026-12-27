import { describe, expect, it } from 'vitest';
import type { Rect } from '../../src/render/layout';
import { createRaceLayout } from '../../src/render/race-layout';
import { onMap } from '../../src/render/race-scene';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;

describe.each([[1334, false, 0.768], [1440, false, 0.82], [1600, false, 0.8], [1779, true, 0.375], [2164, true, 0.39], [2600, true, 0.33]] as const)('race layout at width %i', (width, compact, scale) => {
  const l = createRaceLayout(width, compact);
  it('keeps everything apart, on the screen and out of the tunnel', () => {
    const all = [l.counter, l.help, l.options, l.name, l.face, l.caption, l.map, l.snare, l.gas, l.brake];
    all.forEach((a, i) => {
      expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
      expect(a.y + a.h).toBeLessThanOrEqual(1000);
      expect(a.x > 340 || a.x + a.w < -340).toBe(true);
      all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
    });
    for (const [a, b] of [[l.results[0]!, l.caption], [l.results[1]!, l.next], [l.next, l.quit], [l.quit, l.caption]] as const) expect(apart(a, b)).toBe(true);
  });
  it('has pedals for thumbs', () => {
    for (const r of [l.gas, l.brake, l.snare]) expect(Math.min(r.w, r.h) * scale).toBeGreaterThanOrEqual(55);
  });
});

describe('map', () => {
  it('leads from the exit below to the teeth above at an even pace', () => {
    expect(onMap(0)[1]).toBeGreaterThan(240);
    expect(onMap(1)[1]).toBeLessThan(10);
    const steps = Array.from({ length: 100 }, (_, i) => { const [a, b] = [onMap(i / 100), onMap((i + 1) / 100)]; return Math.hypot(a[0] - b[0], a[1] - b[1]); });
    expect(Math.max(...steps)).toBeLessThan(steps.reduce((a, b) => a + b) / 100 * 1.15);
  });
});
