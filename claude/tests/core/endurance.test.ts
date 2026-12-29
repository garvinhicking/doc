import { isChild } from '../../src/core/look';
import { describe, expect, it } from 'vitest';
import { Driver } from '../support/play';

describe('long rounds', () => {
  it.each([1, 2, 3, 4, 5, 6])('heals twelve patients in a row by following the hints, seed %i', (seed) => {
    const d = new Driver(seed);
    for (let patient = 1; patient <= 12; patient++) {
      expect(d.s.patientNumber).toBe(patient);
      // Only milk teeth come loose and grow again.
      if (!isChild(d.s.patient.look.kind)) expect(d.s.teeth.some((t) => t.problem === 'wobbly')).toBe(false);
      const seconds = d.autoplay(400);
      expect(d.s.phase, `patient ${patient}: ${d.s.patient.look.guise ?? 'human'}, ${d.s.obstacle?.id ?? 'free mouth'}`).toBe('party');
      expect(seconds).toBeLessThan(300);
      d.wait(3.2).do({ type: 'nextPatient' });
    }
  });
});
