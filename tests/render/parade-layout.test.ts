import { expect, it } from 'vitest';
import { PARADE_COLS, PARADE_ROWS } from '../../src/core/parade';
import { createMineLayout } from '../../src/render/mine-layout';
import { bubbleAt, placeOfBubble } from '../../src/render/parade-scene';

it('every bubble is found by its finger, stays off the frame and is big enough', () => {
  for (let i = 0; i < PARADE_COLS * PARADE_ROWS; i++) {
    const { x, y } = placeOfBubble(i);
    for (const [dx, dy] of [[0, 0], [60, 60], [-60, -60]] as const) expect(bubbleAt(x + dx, y + dy)).toBe(i);
    for (const [width, compact] of [[1334, false], [1600, false], [1779, true], [2600, true]] as const) {
      const l = createMineLayout(width, compact);
      expect(Math.abs(x) + 66).toBeLessThan(width / 2);
      expect(y - 66).toBeGreaterThan(l.caption.y + l.caption.h);
      expect(y + 66).toBeLessThan(l.gauge.y);
    }
  }
  expect(bubbleAt(0, 40)).toBeNull();
  expect(bubbleAt(700, 400)).toBeNull();
});
