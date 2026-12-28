import { expect, it } from 'vitest';
import { isChild } from '../../src/core/look';
import type { ObstacleId } from '../../src/core/obstacles';
import { Driver } from './play';

/** Many visits take a while, so several files share the seeds. */
export function obstacleRounds(from: number, to: number): void {
  const seen = new Set<ObstacleId | undefined>();
  it.each(Array.from({ length: to - from }, (_, i) => from + i))('fit the patient and never come first (seed %i)', (seed) => {
    const d = new Driver(seed);
    expect(d.s.obstacle).toBe(null);
    for (let i = 0; i < 5; i++) {
      expect(d.autoplay(), `seed ${seed}`).toBeLessThan(300);
      d.wait(3.1).do({ type: 'nextPatient' });
      const id = d.s.obstacle?.id;
      seen.add(id);
      const { kind } = d.s.patient.look;
      if (id === 'cigarette' || id === 'pipe') expect(isChild(kind)).toBe(false);
      if (id === 'longBeard') expect(kind).toBe('man');
    }
  });
  it('appear sometimes, but not always', () => {
    expect(seen.has(undefined)).toBe(true);
    expect(seen.size).toBeGreaterThan(5);
  });
}
