import { describe, expect, it } from 'vitest';
import { COLS, ROWS } from '../../src/core/mine';
import type { Rect } from '../../src/render/layout';
import { CELL_H, CELL_W, cellOf, createMineLayout, onScreen } from '../../src/render/mine-layout';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
describe.each([[1334, false, 0.768], [1440, false, 0.82], [1600, false, 0.8], [1779, true, 0.375], [2164, true, 0.39], [2600, true, 0.33]] as const)('layout of the little games at width %i', (width, compact, scale) => {
  it.each([[true, 'mine'], [false, 'parade']] as const)('keeps everything apart, on the screen and off the grid (tall: %s, %s)', (tall, _) => {
    const l = createMineLayout(width, compact, tall);
    // The parade shows its streak where the mine has its pockets.
    const all = [l.counter, l.help, l.options, l.caption, l.pockets, l.gauge];
    all.forEach((a, i) => {
      expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
      expect(a.y + a.h).toBeLessThanOrEqual(1000);
      all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
    });
    if (!tall) return;
    const [first, last] = [onScreen(l, 0, 0), onScreen(l, COLS - 1, ROWS - 1)];
    const grid = { x: first.x - (CELL_W * l.grid.k) / 2, y: first.y - (CELL_H * l.grid.k) / 2, w: last.x - first.x + CELL_W * l.grid.k, h: last.y - first.y + CELL_H * l.grid.k };
    expect(grid.x).toBeGreaterThanOrEqual(-width / 2);
    expect(grid.y + grid.h).toBeLessThanOrEqual(1000);
    for (const r of all) expect(apart(grid, r), JSON.stringify([grid, r])).toBe(true);
    // The narrowest phone in the world has the smallest cells.
    expect(CELL_W * l.grid.k * scale).toBeGreaterThanOrEqual(width === 2600 ? 39 : 44);
  });
  it('a finger anywhere on a cell means this cell, a little beside the mine the nearest one, far away none', () => {
    const l = createMineLayout(width, compact, true);
    for (let i = 0; i < COLS * ROWS; i++) {
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      const { x, y } = onScreen(l, col, row);
      for (const [dx, dy] of [[0, 0], [0.45, 0.45], [-0.45, -0.45]] as const) expect(cellOf(l, x + dx * CELL_W, y + dy * CELL_H)).toEqual({ col, row });
    }
    expect(cellOf(l, onScreen(l, 0, 0).x - 60, onScreen(l, 0, 0).y)).toEqual({ col: 0, row: 0 });
    expect(cellOf(l, 0, 0)).toBeNull();
  });
});
