import { describe, expect, it } from 'vitest';
import { CHOICES, SALON_TRAYS, type SalonTool } from '../../src/core/salon-content';
import type { Rect } from '../../src/render/layout';
import { choiceCells, choicePanel, createSalonLayout } from '../../src/render/salon-layout';

const apart = (a: Rect, b: Rect): boolean => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
/** Width, compact, pixels per unit. */
const SCREENS = [[1334, false, 0.768], [1440, false, 0.82], [1600, false, 0.8], [2164, true, 0.39], [1779, true, 0.375], [2600, true, 0.33]] as const;

describe.each(SCREENS)('salon layout at width %i', (width, compact, scale) => {
  const tools = SALON_TRAYS.flat() as SalonTool[];
  it('keeps all controls apart and on the screen', () => {
    for (const tray of SALON_TRAYS.keys()) for (const tool of [null, ...tools]) {
      const l = createSalonLayout(width, tray, compact);
      const panel = choicePanel(l, tool);
      const all = [l.counter, l.help, l.options, l.name, l.caption, l.wishes, ...l.views.map((v) => v.rect), l.finish, l.tray, ...(panel ? [panel] : [])];
      all.forEach((a, i) => {
        expect(Math.abs(a.x + a.w / 2) + a.w / 2).toBeLessThanOrEqual(width / 2);
        all.slice(i + 1).forEach((b) => expect(apart(a, b), JSON.stringify([a, b])).toBe(true));
      });
      for (const [a, b] of [[l.before, l.caption], [l.before, l.name], [l.after, l.next], [l.next, l.quit]] as const) expect(apart(a, b)).toBe(true);
    }
  });
  it('leaves the head free', () => {
    const l = createSalonLayout(width, 0, compact);
    expect(l.wishes.x).toBeGreaterThan(340);
    expect(l.caption.x + l.caption.w).toBeLessThan(-340);
  });
  it('has buttons big enough for fingers', () => {
    for (const tray of SALON_TRAYS.keys()) {
      const l = createSalonLayout(width, tray, compact);
      for (const r of [l.finish, l.next, l.quit, ...l.views.map((v) => v.rect), ...l.slots.map((s) => s.rect)]) expect(Math.min(r.w, r.h) * scale).toBeGreaterThanOrEqual(40);
    }
    const l = createSalonLayout(width, 0, compact);
    for (const tool of Object.keys(CHOICES) as SalonTool[]) for (const c of choiceCells(l, tool)) expect(c.w * scale, tool).toBeGreaterThanOrEqual(38);
  });
});
