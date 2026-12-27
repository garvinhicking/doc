import { describe, expect, it } from 'vitest';
import { loadArrangement, saveArrangement } from '../../src/app/arrangement';
import { TRAYS } from '../../src/core/content';
import { type Layout, type Rect, createLayout } from '../../src/render/layout';
import { type Offsets, PANELS, handleAt, movable, movePanels, panelRects } from '../../src/render/panels';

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
      for (const b of [l.counter, l.help, l.mute, l.fullscreen]) {
        const free = Math.hypot(h.x - Math.max(b.x, Math.min(b.x + b.w, h.x)), h.y - Math.max(b.y, Math.min(b.y + b.h, h.y)));
        expect(free).toBeGreaterThan(h.r * 0.9);
      }
      expect(Math.abs(h.x) + h.r <= width / 2 && h.y - h.r >= 0 && h.y + h.r <= 1000).toBe(true);
      const box = panelRects(l)[panel];
      expect(h.x > box.x - 60 && h.x < box.x + box.w && h.y > box.y - 60 && h.y < box.y + box.h + 60).toBe(true);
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
