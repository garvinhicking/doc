import { describe, expect, it } from 'vitest';
import { BELLY, CURES, MOUTH, RIM, SWITCH, TROUBLES } from '../../src/core/belly';
import { type Rect, contains } from '../../src/render/layout';
import { createBellyLayout } from '../../src/render/belly-layout';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
describe.each([[1334, false, 0.768], [1440, false, 0.82], [1600, false, 0.8], [1779, true, 0.375], [2164, true, 0.39], [2600, true, 0.33]] as const)('belly layout at width %i', (width, compact, scale) => {
  const l = createBellyLayout(width, compact);
  const all = [l.counter, l.help, l.options, l.caption, l.list, l.tray];
  it('keeps everything apart and on the screen', () => all.forEach((a, i) => {
    expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
    all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
  }));
  it('covers no place where something is to be done', () => {
    for (const p of [MOUTH, RIM, SWITCH, ...TROUBLES.map((id) => CURES[id].at), { x: BELLY.rx, y: BELLY.y }, { x: -BELLY.rx, y: BELLY.y }]) for (const r of all) expect(contains(r, p.x, p.y)).toBe(false);
  });
  it('has tools big enough for fingers', () => { for (const s of l.slots) expect(Math.min(s.rect.w, s.rect.h) * scale).toBeGreaterThanOrEqual(43); });
});
