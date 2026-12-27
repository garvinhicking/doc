import { LOUPE, LOUPE_RADIUS } from '../../src/core/fine';
import { Camera } from '../../src/render/camera';
import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { LAMP_RADIUS, type Rect, createLayout } from '../../src/render/layout';

const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const cases = [1334, 1440, 1600, 1778, 2222, 2500].flatMap((width) => [[false, false], [true, false], [false, true], [true, true]].flatMap(([compact, lit]) => TRAYS.map((tools, tray) => ({ width, tray, tools, compact, lit }))));

describe.each(cases)('layout at width $width, tray $tray, compact $compact, lit $lit', ({ width, tools, compact, lit }) => {
  const l = createLayout(width, tools, compact, lit);
  const small: Rect[] = [l.counter, l.help, l.fullscreen, l.mute];
  // Lamps and switches leave once all is lit; orders come then.
  const controls: Rect[] = [...(l.rail ? [] : [l.trayPrev, l.trayNext]), ...l.pins.map((p) => p.rect), ...(lit ? l.orders.map((o) => o.rect) : l.switches), l.caption, ...l.slots.map((s) => s.rect)];

  it('keeps every control on screen and at finger size', () => {
    for (const r of [...controls, ...small]) {
      expect(r.x >= -width / 2 && r.x + r.w <= width / 2 && r.y >= 0 && r.y + r.h <= 1002).toBe(true);
      expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(small.includes(r) ? 56 : 100);
    }
  });

  it('moves the tools of phones beside the face and the orders to the edge', () => {
    expect(l.rail !== null).toBe(compact && width >= 1760);
    if (!l.rail) return;
    for (const o of l.orders) expect(lit && overlap(o.rect, l.tray)).toBe(false);
    expect(l.tray.x).toBeGreaterThanOrEqual(380);
    for (const o of l.orders) expect(o.rect.x).toBeGreaterThan(l.tray.x + l.tray.w);
    expect(l.bubble.x + l.bubble.w).toBeCloseTo(width / 2 - 18);
  });

  it('lays the bib where nothing else is', () => {
    if (lit) return;
    for (const r of [...small, ...l.switches, l.caption, ...(l.rail ? [l.tray] : [])]) expect(overlap(l.bib, r)).toBe(false);
    if (l.rail) expect(l.bib.y + l.bib.h).toBeLessThan(800);
  });

  it('comes closer on phones, with all teeth and the whole glass in view', () => {
    expect(l.zoom > 1.05).toBe(l.rail !== null);
    const camera = new Camera();
    camera.zoom = l.zoom;
    const reach = LOUPE_RADIUS + 24;
    const [top, bottom] = [camera.toScreen({ x: 0, y: LOUPE.y - reach }), camera.toScreen({ x: reach, y: LOUPE.y + reach })];
    expect(top.y).toBeGreaterThan(0);
    expect(bottom.y).toBeLessThan(1000);
    if (!l.rail) return;
    expect(bottom.x).toBeLessThanOrEqual(l.tray.x);
    const mouth = camera.toScreen({ x: 270, y: 790 });
    expect(mouth.x).toBeLessThan(l.tray.x);
    expect(mouth.y).toBeLessThan(900);
    for (const p of l.pins) expect(p.rect.x + p.rect.w).toBeLessThan(-bottom.x);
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
    [...controls, ...small, l.name, mouth].forEach((a, i, all) => all.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  it('keeps the buttons of party and photo wall apart and at finger size', () => {
    for (const group of [[l.next, l.wall], [l.finish, l.wallPrev, l.wallClose, l.wallNext]]) group.forEach((a, i) => {
      expect(a.x >= -width / 2 && a.x + a.w <= width / 2 && a.y + a.h <= 1000 && Math.min(a.w, a.h) >= 100).toBe(true);
      for (const b of group.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    });
  });
});
