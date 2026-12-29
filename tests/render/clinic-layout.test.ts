import { describe, expect, it } from 'vitest';
import { BEAUTY } from '../../src/core/beauty';
import { DESK, TRAY_LIMIT, ZONE_SLACK, type Plan } from '../../src/core/clinic';
import { ENT } from '../../src/core/ent';
import { NEURO } from '../../src/core/neuro';
import { OPTICS } from '../../src/core/optics';
import { SKIN } from '../../src/core/skin';
import { TRAUMA } from '../../src/core/trauma';
import { createClinicLayout, toolSlots } from '../../src/render/clinic-layout';
import { type Rect, contains } from '../../src/render/layout';

const PLANS: Record<string, Plan> = { trauma: TRAUMA, ent: ENT, skin: SKIN, optics: OPTICS, beauty: BEAUTY, neuro: NEURO };
const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
describe.each([[1334, false, 0.768], [1440, false, 0.82], [1600, false, 0.8], [1779, true, 0.375], [2164, true, 0.39], [2600, true, 0.33]] as const)('clinic layout at width %i', (width, compact, scale) => {
  const l = createClinicLayout(width, compact);
  const all = [l.counter, l.help, l.options, l.back, l.caption, l.list, l.tray];
  it('keeps everything apart and on the screen', () => all.forEach((a, i) => {
    expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
    all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
  }));
  it('leaves the desk free', () => {
    for (const x of [DESK.left, 0, DESK.right]) for (const y of [DESK.top, 400, DESK.bottom]) for (const r of all) expect(contains(r, x, y)).toBe(false);
  });
  it('has tools big enough for fingers, however many there are', () => {
    for (let n = 1; n <= TRAY_LIMIT; n++) {
      const slots = toolSlots(l, Array.from({ length: n }, (_, i) => String(i)));
      for (const { rect } of slots) {
        expect(Math.min(rect.w, rect.h) * scale).toBeGreaterThanOrEqual(43);
        expect(rect.x).toBeGreaterThanOrEqual(l.tray.x);
        expect(rect.x + rect.w).toBeLessThanOrEqual(l.tray.x + l.tray.w);
      }
    }
  });
  it.each(Object.keys(PLANS))('shows every place of the overview of %s, none behind something else', (id) => {
    const zones = Object.values(PLANS[id]!.zones);
    for (const { at, r } of zones) {
      expect((r + ZONE_SLACK) * 2 * scale).toBeGreaterThanOrEqual(42);
      // In the overview there is no tray and no way back.
      for (const box of all.slice(0, 6)) if (box !== l.back) expect(contains(box, at.x, at.y)).toBe(false);
    }
  });
});
it.each(Object.keys(PLANS))('places of %s that hurt together can be told apart', (id) => {
  const { zones, urgent, ailments } = PLANS[id]!;
  const list = Object.entries(zones).filter(([zone]) => urgent === undefined || zone !== ailments[urgent]!.zone);
  list.forEach(([a, p], i) => list.slice(i + 1).forEach(([b, q]) => expect(Math.hypot(p.at.x - q.at.x, p.at.y - q.at.y), `${a} ${b}`).toBeGreaterThan(80)));
});
