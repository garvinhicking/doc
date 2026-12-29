import { describe, expect, it } from 'vitest';
import { MOTIFS, drawLook, freshSeed, lookOf } from '../../src/app/logo';
import { DOCTORS as ALL } from '../../src/core/hospital';
import type { Profession } from '../../src/app/professions';

/** The one for children works only in the hospital and has no place on the start page. */
const DOCTORS = ALL.filter((d) => d !== 'checkup');
const seeds = Array.from({ length: 300 }, (_, i) => i * 7919);
describe('the name of the game', () => {
  it('has something from every doctor, and all of it turns up', () => {
    expect(Object.keys(MOTIFS).sort()).toEqual([...DOCTORS].sort());
    expect(new Set(seeds.flatMap((s) => [...lookOf(s).worn.values()])).size).toBe(DOCTORS.length);
  });
  it('wears three or four things, never two on the same letter', () => {
    for (const s of seeds) {
      const { worn } = lookOf(s);
      expect(worn.size).toBeGreaterThanOrEqual(3);
      expect(worn.size).toBeLessThanOrEqual(4);
      expect(new Set(worn.values()).size).toBe(worn.size);
      for (const [i, d] of worn) { expect(MOTIFS[d].spots).toContain(i); if (d === 'optics') expect(worn.has(i + 1)).toBe(false); }
    }
  });
  it('shows what belongs to the chosen doctor', () => {
    for (const s of seeds.slice(0, 40)) for (const d of DOCTORS as readonly Profession[]) expect([...lookOf(s, d).worn.values()]).toContain(d);
  });
  it('looks the same for the same start and different for another one', () => {
    expect(drawLook(lookOf(5))).toBe(drawLook(lookOf(5)));
    expect(new Set(seeds.map((s) => drawLook(lookOf(s)))).size).toBe(seeds.length);
    // Not only the colours: the things change as well.
    const things = seeds.map((s) => [...lookOf(s).worn].sort().join());
    expect(things.filter((t, i) => t === things[i + 1]).length).toBeLessThan(15);
  });
  it('never wears the same twice in a row', () => {
    for (const s of seeds) { const { things, seed } = freshSeed(s, null); expect(seed).toBe(s); expect(freshSeed(s, things).things).not.toBe(things); }
  });
  it('draws nothing broken', () => { for (const s of seeds.slice(0, 60)) expect(drawLook(lookOf(s))).not.toMatch(/NaN|undefined/); });
});
