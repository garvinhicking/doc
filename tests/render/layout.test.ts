import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { type Rect, createLayout } from '../../src/render/layout';

const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe.each([1334, 1440, 1600, 1778, 2222])('layout at width %i', (width) => {
  const l = createLayout(width, TRAYS[0]!);
  const controls: Rect[] = [l.counter, l.help, l.fullscreen, l.mute, ...l.switches, l.caption, ...l.orders.map((o) => o.rect), ...l.slots.map((s) => s.rect)];

  it('keeps every control on screen and at finger size', () => {
    for (const r of controls) {
      expect(r.x >= -width / 2 && r.x + r.w <= width / 2 && r.y >= 0 && r.y + r.h <= 1002).toBe(true);
      expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(100);
    }
  });

  it('has no overlapping controls and leaves the mouth free', () => {
    const mouth: Rect = { x: -270, y: 490, w: 540, h: 300 };
    [...controls, mouth].forEach((a, i, all) => all.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });
});
