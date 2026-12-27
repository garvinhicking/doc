import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { LAMP_RADIUS, type Rect, createLayout } from '../../src/render/layout';

const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const cases = [1334, 1440, 1600, 1778, 2222].flatMap((width) => TRAYS.map((tools, tray) => ({ width, tray, tools })));

describe.each(cases)('layout at width $width, tray $tray', ({ width, tools }) => {
  const l = createLayout(width, tools);
  const controls: Rect[] = [l.counter, l.help, l.fullscreen, l.mute, ...l.switches, l.trayPrev, l.trayNext, l.caption, ...l.orders.map((o) => o.rect), ...l.slots.map((s) => s.rect)];

  it('keeps every control on screen and at finger size', () => {
    for (const r of controls) {
      expect(r.x >= -width / 2 && r.x + r.w <= width / 2 && r.y >= 0 && r.y + r.h <= 1002).toBe(true);
      expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(100);
    }
  });

  it('keeps switches clear of the lamp heads', () => {
    for (const lamp of l.lamps) for (const r of l.switches) {
      const dx = Math.max(r.x - lamp.x, 0, lamp.x - r.x - r.w);
      const dy = Math.max(r.y - lamp.y, 0, lamp.y - r.y - r.h);
      expect(Math.hypot(dx, dy)).toBeGreaterThan(LAMP_RADIUS);
    }
  });

  it('has no overlapping controls and leaves the mouth free', () => {
    const mouth: Rect = { x: -270, y: 490, w: 540, h: 300 };
    [...controls, mouth].forEach((a, i, all) => all.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  it('keeps the buttons of party and photo wall apart and at finger size', () => {
    for (const group of [[l.next, l.wall], [l.finish, l.wallPrev, l.wallClose, l.wallNext]]) group.forEach((a, i) => {
      expect(a.x >= -width / 2 && a.x + a.w <= width / 2 && a.y + a.h <= 1000 && Math.min(a.w, a.h) >= 100).toBe(true);
      for (const b of group.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    });
  });
});
