import { expect, it } from 'vitest';
import { Salon } from '../../src/core/salon';
import { followHelp } from './salon-play';

/** Long rounds, spread over several files so they run side by side. */
export const roundsWithHelp = (seeds: readonly number[]): void => {
  it.each(seeds)('following the help makes all wishes come true (seed %i)', (seed) => {
    const salon = new Salon(seed);
    salon.dispatch({ type: 'start', level: seed % 2 ? 'easy' : 'tricky' });
    for (let customer = 0; customer < 4; customer++) {
      const { wishes } = salon.state;
      expect(wishes.length).toBeGreaterThanOrEqual(2);
      expect(wishes.length).toBeLessThanOrEqual(5);
      for (const { wish, progress } of wishes) expect(progress, wish.type).toBeLessThan(1);
      const before = salon.state.head.look;
      followHelp(salon);
      expect(salon.state.wishes.filter((w) => w.progress < 1).map((w) => w.wish)).toEqual([]);
      salon.dispatch({ type: 'finish' });
      expect(salon.state).toMatchObject({ phase: 'party', stars: 3 });
      for (let i = 0; i < 130; i++) salon.tick();
      salon.dispatch({ type: 'nextCustomer' });
      expect(salon.state.phase).toBe('style');
      expect(salon.state.head.look.kind).not.toBe(before.kind);
      expect(salon.state.head.look.background).not.toBe(before.background);
    }
  });
};
