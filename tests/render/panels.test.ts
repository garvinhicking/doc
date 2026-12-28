import { describe, expect, it } from 'vitest';
import { loadArrangement, saveArrangement } from '../../src/app/arrangement';
import { TRAYS } from '../../src/core/content';
import { type Layout, type Rect, createLayout } from '../../src/render/layout';
import { springScale } from '../../src/render/controls';
import { type Offsets, PANELS, boxAt, handleAt, movable, movePanels, panelRects } from '../../src/render/panels';

const make = (width: number, compact: boolean, offsets: Offsets = {}, lit = true): Layout => movePanels(createLayout(width, TRAYS[0]!, compact, lit), offsets);
const devices = [[1334, false], [1440, false], [1778, false], [1500, true], [1778, true], [2015, true], [2480, true]] as const;
const inside = (r: Rect, width: number): boolean => r.x >= -width / 2 && r.x + r.w <= width / 2 && r.y >= 0 && r.y + r.h <= 1014;

describe.each(devices)('panels, width %i, compact %s', (width, compact) => {
  it('stay where they were without being moved', () => {
    const { handles: _, ...plain } = createLayout(width, TRAYS[0]!, compact, true);
    expect(make(width, compact)).toMatchObject(plain);
  });

  it.each(PANELS)('%s stays on the screen however far it is dragged, with everything in it', (panel) => {
    for (const x of [-9000, 0, 9000]) for (const y of [-9000, 0, 9000]) {
      const l = make(width, compact, { [panel]: { x, y } });
      expect(inside(panelRects(l)[panel], width)).toBe(true);
      const parts = { tools: l.slots, orders: l.orders, note: [{ rect: l.caption }], pins: l.pins }[panel].map((p) => p.rect);
      const box = panelRects(l)[panel];
      for (const r of parts) expect(r.x >= box.x - 1 && r.x + r.w <= box.x + box.w + 1 && r.y >= box.y - 1 && r.y + r.h <= box.y + box.h + 1).toBe(true);
    }
  });

  it('have a grip in the upper left corner that is easy to tell from the rest', () => {
    for (const lit of [true, false]) {
      const l = make(width, compact, {}, lit);
      const panels = movable('treat', lit);
      for (const h of l.handles.filter((e) => panels.includes(e.panel))) {
        const box = panelRects(l)[h.panel];
        expect(Math.hypot(h.x - box.x, h.y - box.y)).toBeLessThan(70);
        expect(h.x - h.r >= -width / 2 && h.y - h.r >= 0).toBe(true);
        expect(handleAt(l, panels, h.x, h.y)).toBe(h.panel);
      }
      const buttons = [...l.slots, ...l.pins, ...(lit ? l.orders : []), { rect: l.help }, { rect: l.caption }].map((e) => e.rect);
      for (const r of buttons) expect(handleAt(l, panels, r.x + r.w / 2, r.y + r.h / 2)).toBe(null);
    }
  });
});

describe.each(devices)('grips of moved panels, width %i, compact %s', (width, compact) => {
  it.each(PANELS)('%s can always be moved back', (panel) => {
    for (const lit of [true, false]) for (let x = -2400; x <= 2400; x += 120) for (let y = -900; y <= 900; y += 90) {
      const l = make(width, compact, { [panel]: { x, y } }, lit);
      const h = l.handles.find((e) => e.panel === panel)!;
      for (const b of [l.counter, l.help, l.options]) {
        const free = Math.hypot(h.x - Math.max(b.x, Math.min(b.x + b.w, h.x)), h.y - Math.max(b.y, Math.min(b.y + b.h, h.y)));
        expect(free).toBeGreaterThan(h.r * 0.9);
      }
      expect(Math.abs(h.x) + h.r <= width / 2 && h.y - h.r >= 0 && h.y + h.r <= 1000).toBe(true);
      const box = panelRects(l)[panel];
      expect(h.x > box.x - 60 && h.x < box.x + box.w && h.y > box.y - 60 && h.y < box.y + box.h + 60).toBe(true);
    }
  });
});

describe.each(devices)('neighbours of moved panels, width %i, compact %s', (width, compact) => {
  const places = [-1, -0.6, -0.3, 0, 0.3, 1].flatMap((x) => [-1, -0.5, 0, 1].map((y) => ({ x: x * width, y: y * 1000 })));

  it.each(PANELS)('%s keeps clear of the corner and all its buttons stay big enough', (panel) => {
    for (const offset of places) {
      const l = make(width, compact, { [panel]: offset });
      const box = panelRects(l)[panel];
      const parts = { tools: [...l.slots.map((s) => s.rect), ...(l.rail ? [] : [l.trayPrev, l.trayNext, l.sign])], orders: l.orders.map((o) => o.rect), note: [l.caption], pins: l.pins.map((p) => p.rect) }[panel];
      for (const rect of [box, ...parts]) for (const b of [l.counter, l.help, l.options]) {
        expect(rect.x < b.x + b.w && b.x < rect.x + rect.w && rect.y < b.y + b.h && b.y < rect.y + rect.h).toBe(false);
      }
      for (const rect of parts) expect(rect.y).toBeGreaterThanOrEqual(0);
      for (const rect of parts) expect(Math.min(rect.w, rect.h)).toBeGreaterThanOrEqual(76);
    }
  });

  it('hides grips below another panel, the uppermost one always has its grip', () => {
    for (const offset of places) for (const panel of PANELS) {
      const l = make(width, compact, { [panel]: offset });
      const seen = l.handles.filter((h) => !h.covered);
      expect(seen.map((h) => h.panel)).toContain('tools');
      for (const h of seen) if (h.panel !== 'tools') expect(h.x > l.tray.x && h.x < l.tray.x + l.tray.w && h.y > l.tray.y && h.y < l.tray.y + l.tray.h).toBe(false);
    }
  });
});

describe('arrangement', () => {
  it('survives a reload, apart for phone and tablet', () => {
    const data = new Map<string, string>();
    const store = () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
    saveArrangement(store, { phone: { pins: { x: 40, y: -20 } }, tablet: {} });
    expect(loadArrangement(store)).toEqual({ phone: { pins: { x: 40, y: -20 } }, tablet: {} });
  });

  it.each(['', 'null', '[]', '{"phone":3,"tablet":{"pins":{"x":"a","y":1},"note":null,"gone":{"x":1,"y":1}}}'])('ignores what it cannot read: %s', (text) => {
    expect(loadArrangement(() => ({ getItem: () => text, setItem: () => undefined }))).toEqual({ phone: {}, tablet: {} });
  });

  it('works without storage', () => {
    const blocked = () => { throw new Error('blocked'); };
    expect(loadArrangement(blocked)).toEqual({ phone: {}, tablet: {} });
    expect(() => saveArrangement(blocked, { phone: {}, tablet: {} })).not.toThrow();
  });
});

describe.each(devices)('background of the boxes, width %i, compact %s', (width, compact) => {
  const l = make(width, compact);
  it('can be hit for every box, by a finger without a tool', () => {
    const hits = new Map<string, number>();
    for (let x = -width / 2; x < width / 2; x += 8) for (let y = 0; y < 1000; y += 8) { const box = boxAt(l, x, y, true); if (box) hits.set(box, (hits.get(box) ?? 0) + 1); }
    // As much as a finger tip at least.
    for (const panel of PANELS) expect(hits.get(panel) ?? 0, panel).toBeGreaterThan(30);
  });
  it('is never a button, and never beside a box while a tool is in the hand', () => {
    for (const { rect: r } of [...l.slots, ...l.pins, ...l.orders]) expect(boxAt(l, r.x + r.w / 2, r.y + r.h / 2, true)).toBeNull();
    const { bubble: b } = l;
    expect([boxAt(l, b.x - 10, b.y + b.h / 2, true), boxAt(l, b.x - 10, b.y + b.h / 2, false)]).toEqual(['orders', null]);
  });
});

describe('spring of a button', () => {
  it('dives in at once, swings a little over and ends as it was', () => {
    expect(springScale(0)).toBeCloseTo(0.76);
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => springScale(i / 100)))).toBeGreaterThan(1.02);
    expect(springScale(0.55)).toBeCloseTo(1, 1);
  });
});
