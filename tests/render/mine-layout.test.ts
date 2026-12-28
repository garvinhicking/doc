import { describe, expect, it } from 'vitest';
import { COLS, ROWS } from '../../src/core/mine';
import { type Rect, contains } from '../../src/render/layout';
import { CELL_H, CELL_W, cellOf, createMineLayout, placeOfCell } from '../../src/render/mine-layout';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
describe.each([[1334, false], [1440, false], [1600, false], [1779, true], [2600, true]] as const)('mine layout at width %i', (width, compact) => {
  const l = createMineLayout(width, compact);
  const all = [l.counter, l.help, l.options, l.caption, l.pockets, l.gauge];
  it('keeps everything apart, on the screen and off the mine', () => {
    all.forEach((a, i) => {
      expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
      expect(a.y + a.h).toBeLessThanOrEqual(1000);
      all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
    });
    for (let i = 0; i < COLS * ROWS; i++) { const { x, y } = placeOfCell(i % COLS, Math.floor(i / COLS)); for (const r of all) expect(contains(r, x, y)).toBe(false); }
    expect(placeOfCell(0, 0).x - CELL_W / 2).toBeGreaterThan(-width / 2);
  });
});
it('a finger anywhere on a cell means this cell, a little beside the mine the nearest one, far away none', () => {
  for (let i = 0; i < COLS * ROWS; i++) {
    const [col, row] = [i % COLS, Math.floor(i / COLS)];
    const { x, y } = placeOfCell(col, row);
    for (const [dx, dy] of [[0, 0], [0.45, 0.45], [-0.45, -0.45]] as const) expect(cellOf(x + dx * CELL_W, y + dy * CELL_H)).toEqual({ col, row });
  }
  expect(cellOf(-600, 200)).toEqual({ col: 0, row: 0 });
  expect(cellOf(0, 40)).toBeNull();
});
