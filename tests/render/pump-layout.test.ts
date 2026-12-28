import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { PARTS, type Part, Pump, type Shape } from '../../src/core/pump';
import { PUMP } from '../../src/render/beauty-text';
import type { Rect } from '../../src/render/layout';
import { createMineLayout } from '../../src/render/mine-layout';
import { VALVES, drawPumpBody, headSize } from '../../src/render/pump-body';
import { FIGURE, orderCard, orderText, pumpButtons, pumpTarget } from '../../src/render/pump-scene';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
/** The body with everything at one pressure, on the screen. */
function box(air: number): Rect {
  const g = new Graphics();
  drawPumpBody(g, Object.fromEntries(PARTS.map((p) => [p, air])) as Record<Part, number>, 0xffffff, 0xff0000, 0);
  const { minX, minY, maxX, maxY } = g.context.bounds;
  const { x, y, k } = FIGURE;
  return { x: x + minX * k, y: y + minY * k, w: (maxX - minX) * k, h: (maxY - minY) * k };
}

describe.each([[1334, false], [1600, false], [1779, true], [2600, true]] as const)('body pump at width %i', (width, compact) => {
  const l = createMineLayout(width, compact);
  const half = width / 2;
  const all = [...Object.values(pumpButtons(half)), orderCard(half), l.caption, l.counter, l.help, l.options, l.gauge];
  it('keeps levers, order and gauges apart and on the screen', () => all.forEach((a, i) => {
    expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(half + 1);
    all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
  }));
  it('has room for a balloon and for a skeleton', () => {
    for (const air of [-1, 0, 1]) for (const other of [...Object.values(pumpButtons(half)), orderCard(half), l.gauge]) expect(apart(box(air), other), JSON.stringify([air, box(air), other])).toBe(true);
    // The head grows upwards.
    expect(FIGURE.y + (319 - 277 * headSize(1)) * FIGURE.k).toBeGreaterThan(l.caption.y + l.caption.h);
  });
  it('every part and every lever is found by a finger', () => {
    for (const part of PARTS) expect(pumpTarget(half, FIGURE.x + VALVES[part][0] * FIGURE.k, FIGURE.y + VALVES[part][1] * FIGURE.k)).toEqual({ part });
    for (const [button, r] of Object.entries(pumpButtons(half))) expect(pumpTarget(half, r.x + r.w / 2, r.y + r.h / 2)).toEqual({ button });
    expect(pumpTarget(half, -300, 900)).toBeNull();
  });
});
describe('words of the pump', () => {
  it('say what is wanted, or point at the picture', () => {
    expect(orderText({ armLeft: 'full', armRight: 'full', legLeft: 'empty', legRight: 'empty' })).toBe('„Arme wie Popcorn, Beine wie Stelzen!“');
    expect(orderText({ armLeft: 'full' })).toBe(PUMP.picture);
    for (let seed = 1; seed <= 60; seed++) { const p = new Pump(seed); p.dispatch({ type: 'start', level: 'easy' }); expect(orderText(p.state.order as Partial<Record<Part, Shape>>)).toMatch(/^„.*!“$/); }
  });
  it('end with the warning about real pumps', () => { for (const text of PUMP.verdicts) expect(text).toMatch(/Pump.*nur für Reifen und Bälle|Luftpumpen nur für Reifen und Bälle/i); });
});
