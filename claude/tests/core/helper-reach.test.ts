import { describe, expect, it } from 'vitest';
import { createHelpers, helperAt } from '../../src/core/assistant';
import { TOOTH_COUNT, spotBox } from '../../src/core/geometry';

describe('helpers beside the mouth', () => {
  it('never catch a finger that works on a tooth, with or without lift', () => {
    for (let i = 0; i < TOOTH_COUNT; i++) {
      const { x, y } = spotBox(i, 1);
      for (const lift of [0, 56, 70]) expect(helperAt(createHelpers(), { x, y: y + lift }), `tooth ${i}, lift ${lift}`).toBe(null);
    }
  });

  it('can be grabbed where they sit', () => {
    expect(helperAt(createHelpers(), { x: 283, y: 776 })).toBe('sucker');
    expect(helperAt(createHelpers(), { x: -318, y: 770 })).toBe('teddy');
  });
});
