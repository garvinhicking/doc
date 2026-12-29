import { describe, expect, it } from 'vitest';
import { Clinic, SURF_EXACT, surfOff } from '../../src/core/clinic';
import { ENT, SEA, SEA_HALF } from '../../src/core/ent';
import { ENT_ART } from '../../src/render/ent-art';

const begin = (seed: number, level: 'easy' | 'tricky' = 'easy'): Clinic => {
  const clinic = new Clinic(ENT, seed, { ailments: ['surf'] });
  clinic.dispatch({ type: 'start', level });
  for (let i = 0; i < 240; i++) clinic.tick();
  clinic.dispatch({ type: 'enter', zone: 'ear' });
  return clinic;
};
const seconds = (clinic: Clinic, s: number): void => { for (let i = 0; i < s * 120; i++) clinic.tick(); };
const finger = (clinic: Clinic, x: number, y: number, down = true): void => clinic.dispatch({ type: 'pointer', x, y, down });

describe('surfing on the tone in the ear', () => {
  it('begins far off in both, and the goal is always within the field', () => {
    for (let seed = 0; seed < 60; seed++) for (const level of ['easy', 'tricky'] as const) {
      const c = begin(seed, level).current!;
      const off = surfOff(c.pieces, SEA_HALF);
      expect(Math.min(Math.abs(off.x), Math.abs(off.y))).toBeGreaterThan(SURF_EXACT.easy * 2);
      expect(Math.abs(c.pieces[1]!.x - SEA.x)).toBeLessThan(SEA_HALF.x * 0.81);
      expect(Math.abs(c.pieces[1]!.y - SEA.y)).toBeLessThan(SEA_HALF.y * 0.81);
    }
  });
  it('is found after five seconds of holding, not sooner', () => {
    const clinic = begin(4);
    const c = clinic.current!;
    finger(clinic, c.pieces[1]!.x, c.pieces[1]!.y);
    seconds(clinic, 4.9);
    expect(c.solved).toBe(false);
    seconds(clinic, 1.3);
    expect(c.solved).toBe(true);
  });
  it.each(['x', 'y'] as const)('only one of both is not enough, and the note says what is missing (%s fits)', (axis) => {
    for (let seed = 0; seed < 20; seed++) {
      const clinic = begin(seed);
      const c = clinic.current!;
      const [now, goal] = [{ ...c.pieces[0]! }, c.pieces[1]!];
      finger(clinic, axis === 'x' ? goal.x : now.x, axis === 'y' ? goal.y : now.y);
      seconds(clinic, 8);
      expect(c.parts[0]).toBe(0);
      const missing = axis === 'x' ? (now.y > goal.y ? 'höher' : 'tiefer') : (now.x < goal.x ? 'schneller' : 'langsamer');
      // By the very note that is shown
      expect(ENT_ART.part!(c, clinic.state)).toContain(`Nur noch ${missing}`);
    }
  });
  it('slipping or letting go costs time slowly, not everything', () => {
    const clinic = begin(6);
    const c = clinic.current!;
    finger(clinic, c.pieces[1]!.x, c.pieces[1]!.y);
    seconds(clinic, 4);
    const had = c.parts[0]!;
    expect(had).toBeGreaterThan(0.5);
    finger(clinic, 0, 0, false);
    seconds(clinic, 1);
    expect(c.parts[0]).toBeLessThan(had);
    expect(c.parts[0]).toBeGreaterThan(had - 0.2);
    finger(clinic, c.pieces[1]!.x, c.pieces[1]!.y);
    seconds(clinic, 3.5);
    expect(c.solved).toBe(true);
  });
  it('nobody is told to hold on while the finger is away', () => {
    const clinic = begin(6);
    const c = clinic.current!;
    expect(ENT_ART.part!(c, clinic.state)).toBe(null);
    finger(clinic, c.pieces[1]!.x, c.pieces[1]!.y);
    seconds(clinic, 2);
    expect(ENT_ART.part!(c, clinic.state)).toContain('halten!');
    finger(clinic, 0, 0, false);
    seconds(clinic, 0.1);
    expect(ENT_ART.part!(c, clinic.state)).toContain('Leg den Finger wieder hin');
  });
  it('a trembling finger is good enough, also with `tricky`', () => {
    for (let seed = 1; seed < 8; seed++) {
      const clinic = begin(seed, 'tricky');
      const c = clinic.current!;
      const goal = c.pieces[1]!;
      let q = seed;
      for (let i = 0; i < 120 * 8 && !c.solved; i++) { q = (q * 16807) % 2147483647; finger(clinic, goal.x + (q % 40) - 20, goal.y + ((q >> 7) % 36) - 18); clinic.tick(); }
      expect(c.solved, `seed ${seed}`).toBe(true);
    }
  });
  it('nothing happens by itself', () => { const clinic = begin(2); seconds(clinic, 20); expect(clinic.current!.parts[0]).toBe(0); });
});
