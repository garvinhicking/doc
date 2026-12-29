import { describe, expect, it } from 'vitest';
import { TRAYS } from '../../src/core/content';
import { createBellyLayout } from '../../src/render/belly-layout';
import { createClinicLayout } from '../../src/render/clinic-layout';
import { movePanels } from '../../src/render/panels';
import { type Rect, createLayout } from '../../src/render/layout';
import { choiceCells, createSalonLayout } from '../../src/render/salon-layout';
import { type Spot, type Surroundings, keepClear, triggerHome } from '../../src/render/trigger-layout';

const devices = [[1334, false], [1440, false], [1778, false], [1500, true], [1778, true], [2165, true], [2480, true]] as const;
const covers = ({ x, y, size }: Spot, r: Rect): boolean => x + size / 2 > r.x && x - size / 2 < r.x + r.w && y + size / 2 > r.y && y - size / 2 < r.y + r.h;

describe.each(devices)('button that sets off the tool, width %i, compact %s', (width, compact) => {
  const dentist = createLayout(width, TRAYS[0]!, compact, true);
  const salon = createSalonLayout(width, 2, compact, true);
  const clinic = createClinicLayout(width, compact);
  const belly = createBellyLayout(width, compact);
  const all: [string, Surroundings, Rect[]][] = [
    ['dentist', dentist, [...dentist.pins.map((p) => p.rect), dentist.caption, dentist.bubble, dentist.tray]],
    ['salon', salon, [salon.choices, salon.caption, salon.wishes, salon.tray]],
    ['clinic', clinic, [clinic.back, clinic.caption, clinic.list, clinic.tray]],
    ['belly', belly, [belly.caption, belly.list, belly.tray]],
  ];
  it.each(all)('%s: has a free place that a thumb can hit', (_, layout, others) => {
    const home = triggerHome(layout);
    expect(home.size).toBeGreaterThanOrEqual(110);
    for (const r of [layout.counter, layout.options, ...others]) expect(covers(home, r)).toBe(false);
  });
  it('does not move or shrink when a child moves the panels', () => {
    const moved = movePanels(createLayout(width, TRAYS[0]!, compact, true), { note: { x: 0, y: -600 }, pins: { x: 300, y: -300 } });
    expect(triggerHome(moved)).toEqual(triggerHome(dentist));
  });
  it('stays on the screen and off the corner wherever it is dragged', () => {
    for (const x of [-9000, -width / 2 + 200, 0, 9000]) for (const y of [-9000, 60, 500, 9000]) {
      const at = keepClear(clinic, { x, y, size: 150 });
      expect(Math.abs(at.x) + 75).toBeLessThanOrEqual(width / 2);
      expect(at.y - 75).toBeGreaterThanOrEqual(0);
      expect(at.y + 75).toBeLessThanOrEqual(1000);
      expect(covers(at, clinic.options) || covers(at, clinic.counter)).toBe(false);
    }
  });
  it('leaves the choices of the salon big enough', () => {
    for (const tool of ['dye', 'clipper', 'pin', 'ring', 'shadow'] as const) for (const cell of choiceCells(salon, tool)) expect(cell.w).toBeGreaterThanOrEqual(compact ? 66 : 60);
  });
});
