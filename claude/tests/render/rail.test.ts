import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { createLayout } from '../../src/render/layout';
import { RailScroll, trayAt, visibleSlots } from '../../src/render/rail';

const shelf = (width = 2400) => createLayout(width, TRAYS[0]!, true, true).rail!;
const settle = (scroll: RailScroll, rail: ReturnType<typeof shelf>) => { for (let i = 0; i < 240; i++) scroll.update(rail, 1 / 60); };

describe.each([1778, 2015, 2400, 2600])('shelf on a phone, width %i', (width) => {
  it('reaches every tool and every tray by scrolling', () => {
    const rail = shelf(width);
    const seen = new Set<string>();
    const trays = new Set<number>();
    for (rail.scroll = 0; rail.scroll < rail.max; rail.scroll += 20) {
      visibleSlots(rail).forEach((s) => seen.add(s.tool));
      trays.add(trayAt(rail));
    }
    rail.scroll = rail.max;
    trays.add(trayAt(rail));
    visibleSlots(rail).forEach((s) => seen.add(s.tool));
    expect(seen).toEqual(new Set(TRAYS.flat()));
    expect([...trays]).toEqual([0, 1, 2, 3]);
  });

  it.each([0, 1, 2, 3])('drives to tray %i and stays there', (tray) => {
    const rail = shelf(width);
    const scroll = new RailScroll();
    scroll.follow(rail, tray);
    settle(scroll, rail);
    expect(trayAt(rail)).toBe(tray);
    expect(visibleSlots(rail).map((s) => s.tool)).toContain(TRAYS[tray]![0]);
  });
});

describe('driving to a tool', () => {
  it('shows even the last tool of every tray, also while the lamps hang above', () => {
    for (const lit of [true, false]) TRAYS.forEach((tools, tray) => tools.forEach((tool) => {
      const rail = createLayout(2400, tools, true, lit).rail!;
      const scroll = new RailScroll();
      scroll.follow(rail, tray, tool);
      settle(scroll, rail);
      expect(visibleSlots(rail).find((s) => s.tool === tool)?.rect.h).toBeGreaterThan(150);
    }));
  });

  it('does not take the shelf out of the hand', () => {
    const rail = shelf();
    const scroll = new RailScroll();
    scroll.grab();
    scroll.drag(50, 0.2);
    scroll.follow(rail, 3);
    settle(scroll, rail);
    scroll.release();
    settle(scroll, rail);
    expect(rail.scroll).toBeLessThan(60);
  });
});

describe('scrolling', () => {
  it('follows the finger, glides on and stops at the ends', () => {
    const rail = shelf();
    const scroll = new RailScroll();
    scroll.grab();
    for (let i = 0; i < 10; i++) { scroll.drag(20, 1 / 60); scroll.update(rail, 1 / 60); }
    expect(rail.scroll).toBe(200);
    scroll.release();
    scroll.update(rail, 1 / 60);
    expect(rail.scroll).toBeGreaterThan(205);
    expect(scroll.grab()).toBe(true);
    scroll.drag(-9000, 1);
    settle(scroll, rail);
    expect(rail.scroll).toBe(0);
    scroll.push(99999);
    settle(scroll, rail);
    expect(rail.scroll).toBe(rail.max);
  });

  it('goes back when the finger wanted a tool after all', () => {
    const rail = shelf();
    const scroll = new RailScroll();
    scroll.push(300);
    settle(scroll, rail);
    scroll.grab();
    scroll.drag(200, 0.02);
    scroll.undo(300);
    settle(scroll, rail);
    expect(rail.scroll).toBeCloseTo(300, 3);
  });

  it('never waits for a place beyond the end', () => {
    const scroll = new RailScroll();
    scroll.follow(createLayout(2400, TRAYS[3]!, true, false).rail!, 3, 'razor');
    settle(scroll, shelf());
    expect(scroll.grab()).toBe(false);
  });

  it('a finger that rests before letting go does not fling', () => {
    const rail = shelf();
    const scroll = new RailScroll();
    scroll.grab();
    scroll.drag(100, 0.05);
    settle(scroll, rail);
    scroll.release();
    settle(scroll, rail);
    expect(rail.scroll).toBeCloseTo(100, 3);
  });
});
