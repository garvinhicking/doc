import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { createLook, isChild } from '../../src/core/look';
import { Rng } from '../../src/core/rng';
import { drawEnamel, enamelOf } from '../../src/render/enamel';

const looks = Array.from({ length: 200 }, (_, i) => createLook(Rng.fromSeed(i)));

describe('enamel', () => {
  it('is the same for the same patient and differs between patients', () => {
    expect(enamelOf(looks[0]!)).toEqual(enamelOf(structuredClone(looks[0]!)));
    const all = looks.map(enamelOf);
    expect(new Set(all.map((e) => e.strength)).size).toBeGreaterThan(100);
    expect(new Set(all.map((e) => `${e.neck}|${e.edge}`)).size).toBeGreaterThan(10);
  });
  it('is stronger with grown-ups, never gone and never too much', () => {
    const mean = (child: boolean): number => { const v = looks.filter((l) => isChild(l.kind) === child).map((l) => enamelOf(l).strength); return v.reduce((a, b) => a + b) / v.length; };
    expect(mean(false)).toBeGreaterThan(mean(true) * 1.4);
    for (const look of looks) { const { strength } = enamelOf(look); expect(strength >= 0.15 && strength <= 1).toBe(true); }
  });
  it('stays inside the tooth', () => {
    for (const look of looks.slice(0, 20)) for (const f of [1, -1]) {
      const g = new Graphics();
      drawEnamel(g, 170, 230, f, enamelOf(look), true);
      const { minX, maxX, minY, maxY } = g.bounds;
      expect([minX > -172, maxX < 172, minY > -232, maxY < 232]).toEqual([true, true, true, true]);
    }
  });
});
