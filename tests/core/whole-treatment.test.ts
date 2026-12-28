import { describe, expect, it } from 'vitest';
import { nextStep, remainingTeeth } from '../../src/core/game';
import { Driver } from '../support/play';

describe('whole treatment', () => {
  it.each([0, 1, 2, 3, 4, 5])('is always solvable by following the help, for several patients (part %i)', (part) => {
    for (let seed = part * 10; seed < part * 10 + 10; seed++) {
      const d = new Driver(seed);
      expect(d.autoplay(), `seed ${seed}`).toBeLessThan(400);
      expect([d.s.phase, remainingTeeth(d.s), nextStep(d.s).type]).toEqual(['party', 0, 'none']);
      const look = d.s.patient.look;
      d.do({ type: 'takeTool', tool: 'drill' }, { type: 'nextPatient' });
      expect([d.s.tool.active, d.s.patientNumber]).toEqual([null, 1]);
      d.wait(3.1).do({ type: 'nextPatient' });
      expect([d.s.phase, d.s.patientNumber, d.s.lamps.every((l) => l.on && l.aligned)]).toEqual(['lights', 2, false]);
      expect([d.s.patient.look.guise, d.s.patient.look.kind]).not.toEqual([look.guise, look.kind]);
    }
  });
});
