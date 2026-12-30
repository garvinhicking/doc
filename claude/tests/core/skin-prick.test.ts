import { expect, it } from 'vitest';
import { DROPS, SKIN } from '../../src/core/skin';

it('every drop is pricked before anybody waits, with one touch each', () => {
  const { moves } = SKIN.ailments.allergy!;
  expect(moves.map((m) => [m.tool, m.way])).toEqual([['testdrops', 'tap'], ['pricker', 'tap'], [null, 'hold'], [null, 'guess'], ['cloth', 'hold']]);
  expect(moves[1]).toMatchObject({ at: DROPS, amount: 1 });
});
