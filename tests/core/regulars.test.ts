import { describe, expect, it } from 'vitest';
import { Driver } from '../support/play';

/** Long rounds without playing them out: every patient is healed at once. */
function visits(seed: number, count: number) {
  const d = new Driver(seed);
  d.do({ type: 'start' });
  return Array.from({ length: count }, () => {
    const { patient, teeth } = d.s;
    const problems = teeth.flatMap((t) => (t.problem ? [t.problem] : []));
    const { name, returning, hard } = patient;
    const visit = { name, returning, hard, guise: patient.look.guise, look: JSON.stringify(patient.look), problems };
    Object.assign(d.s, { phase: 'party', canContinue: true });
    d.do({ type: 'nextPatient' });
    return visit;
  });
}
const rounds = [1, 2, 3, 4, 5, 6].map((seed) => visits(seed, 60));

describe('regulars and hard cases', () => {
  it('regulars look the same, keep their name, bring new teeth trouble and take a break', () => {
    let seen = 0;
    for (const round of rounds) round.forEach((v, i) => {
      if (!v.returning) return;
      seen++;
      const before = round.slice(0, i).map((o) => o.name).lastIndexOf(v.name);
      const last = round[before]!;
      expect([last.look, v.guise]).toEqual([v.look, null]);
      expect(i - before).toBeGreaterThan(3);
      expect(v.problems.filter((p) => last.problems.includes(p))).toEqual([]);
    });
    expect(seen).toBeGreaterThan(20);
  });

  it('never gives two people the same name', () => {
    for (const round of rounds) {
      const faces = new Map<string, string>();
      for (const v of round) if (!v.guise) expect(faces.set(v.name, faces.get(v.name) ?? v.look).get(v.name)).toBe(v.look);
    }
  });

  it('hard cases are rare, big and never close together', () => {
    let seen = 0;
    for (const round of rounds) {
      const at = round.flatMap((v, i) => (v.hard ? [i] : []));
      seen += at.length;
      for (const i of at) expect([6, 7]).toContain(new Set(round[i]!.problems).size);
      at.forEach((i, k) => expect(i).toBeGreaterThanOrEqual(k ? at[k - 1]! + 4 : 4));
      for (const v of round) if (!v.hard) expect(v.problems.length).toBeLessThan(6);
    }
    expect(seen).toBeGreaterThan(10);
  });
});
