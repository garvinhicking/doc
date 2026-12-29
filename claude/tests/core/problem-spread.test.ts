import { describe, expect, it } from 'vitest';
import { LIP_PROBLEMS, type ProblemId, MOUTH_PROBLEMS, PROBLEMS, SPECIAL_SPOTS, TONGUE_PROBLEMS } from '../../src/core/content';
import { LIPS, TONGUE, TOOTH_COUNT, isUpper } from '../../src/core/geometry';
import { Driver } from '../support/play';

describe('problems of the patients', () => {
  const seen = new Set<string>();
  it.each([0, 1, 2, 3, 4])('spreads three to five different problems over both jaws (part %i)', (part) => {
    for (let seed = part * 5; seed < part * 5 + 5; seed++) {
      const d = new Driver(seed);
      for (let patient = 0; patient < 4; patient++) {
        const sick = d.s.teeth.flatMap((t, spot) => (t.problem ? [{ spot, problem: t.problem }] : []));
        expect(sick.length >= 3 && sick.length <= 5).toBe(true);
        if (!d.s.patient.look.guise) expect(new Set(sick.map((x) => x.problem)).size).toBe(sick.length);
        expect(sick.some((x) => isUpper(x.spot)) && sick.some((x) => !isUpper(x.spot) && x.spot < TOOTH_COUNT)).toBe(true);
        for (const { spot, problem } of sick) {
          expect(spot === TONGUE).toBe(TONGUE_PROBLEMS.includes(problem));
          expect(spot === LIPS).toBe(LIP_PROBLEMS.includes(problem));
          if (patient) seen.add(problem);
        }
        expect(d.autoplay(), `seed ${seed}, patient ${patient}`).toBeLessThan(400);
        d.wait(3.1).do({ type: 'nextPatient' });
      }
    }
  });
  it('uses every problem', () => {
    for (const problem of Object.keys(PROBLEMS)) if (!(problem in SPECIAL_SPOTS) && !MOUTH_PROBLEMS.includes(problem as ProblemId)) expect(seen).toContain(problem);
  });
});
