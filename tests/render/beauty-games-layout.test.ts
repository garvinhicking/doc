import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { SHEET } from '../../src/core/mirror-cut';
import { BELT, BELT_NOSES, NoseBelt } from '../../src/core/nose-belt';
import { HANDLES, REST, Rubber, type RubberState, SHAPES, goalOf } from '../../src/core/rubber';
import { drawNose } from '../../src/render/beauty-art';
import { noseAt, riderAt, shelfAt } from '../../src/render/belt-scene';
import type { Rect } from '../../src/render/layout';
import { type LipButton, lipButtons, lipTarget } from '../../src/render/lip-scene';
import { createMineLayout } from '../../src/render/mine-layout';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
describe.each([[1334, false], [1600, false], [1779, true], [2600, true]] as const)('games of the beauty surgeon at width %i', (width, compact) => {
  const l = createMineLayout(width, compact);
  const half = width / 2;
  const frame = [l.caption, l.counter, l.help, l.options, l.gauge];
  it('lips: both buttons are free, on the screen and found', () => {
    const { pump, stop } = lipButtons(half);
    expect(apart(pump, stop)).toBe(true);
    for (const [name, r] of Object.entries(lipButtons(half)) as [LipButton, Rect][]) {
      expect(Math.abs(r.x + r.w / 2) + r.w / 2).toBeLessThanOrEqual(half);
      for (const other of frame) expect(apart(r, other)).toBe(true);
      expect(lipTarget(half, r.x + r.w / 2, r.y + r.h / 2)).toBe(name);
      // The face in the middle stays free.
      expect(Math.min(Math.abs(r.x), Math.abs(r.x + r.w))).toBeGreaterThan(330);
    }
  });
  it('belt: every nose of the shelf is on the screen and clear of the gauges', () => {
    for (let i = 0; i < BELT_NOSES; i++) {
      const { x, y } = shelfAt(i);
      expect(noseAt(x, y)).toBe(i);
      expect(Math.abs(x) + 82).toBeLessThan(half);
      expect(y + 84).toBeLessThan(l.gauge.y);
    }
  });
  it('cut and rubber: sheet, shadows and handles stay between note and gauges', () => {
    expect(SHEET.top - 34).toBeGreaterThan(l.caption.y + l.caption.h);
    expect(SHEET.bottom + 34).toBeLessThan(l.gauge.y);
    for (const shape of Object.keys(SHAPES)) for (const h of HANDLES) { const { x, y } = goalOf(shape, h); expect(y).toBeGreaterThan(l.caption.y + l.caption.h + 20); expect(y).toBeLessThan(l.gauge.y - 40); expect(Math.abs(x)).toBeLessThan(half - 60); }
  });
});
it('a finger finds the rider it means, but only while a nose is missing', () => {
  const b = new NoseBelt(2);
  b.dispatch({ type: 'start', level: 'easy' });
  const [r] = b.state.riders;
  expect(riderAt(b.state, r!.x + 60, BELT.y)).toBe(r!.id);
  expect(riderAt(b.state, r!.x, 760)).toBeNull();
  b.dispatch({ type: 'put', rider: r!.id, nose: r!.want });
  expect(riderAt(b.state, r!.x, BELT.y)).toBeNull();
});
it('handles are far enough apart for fingers', () => {
  const r = new Rubber(1);
  r.dispatch({ type: 'start', level: 'easy' });
  for (const h of HANDLES) { const { x, y } = REST[h]; for (const [dx, dy] of [[25, 0], [-25, 0], [0, 25], [0, -25]] as const) expect(Rubber.handleAt(r.state as RubberState, x + dx, y + dy)).toBe(h); }
});
it('every nose looks different', () => {
  const pictures = [0, 1, 2, 3, 4, 5, 6].map((kind) => { const g = new Graphics(); drawNose(g, kind, 0, 0, 1, 0); return JSON.stringify(g.context.bounds) + g.context.instructions.length; });
  expect(new Set(pictures).size).toBe(7);
});
