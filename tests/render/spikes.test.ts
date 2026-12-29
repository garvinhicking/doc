import { type Container, Graphics, buildLine } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { CHECKUP } from '../../src/core/checkup';
import { type Case, Clinic, type ClinicState, type Plan, type Point } from '../../src/core/clinic';
import { CLINIC_PLANS } from '../../src/core/puzzles';
import { BEAUTY_ART } from '../../src/render/beauty-art';
import { CHECKUP_ART } from '../../src/render/checkup-art';
import { createClinicLayout } from '../../src/render/clinic-layout';
import type { ClinicArt, Moment } from '../../src/render/clinic-scene';
import { ENT_ART } from '../../src/render/ent-art';
import { progressRing } from '../../src/render/ink';
import { NEURO_ART } from '../../src/render/neuro-art';
import { OPTICS_ART } from '../../src/render/optics-art';
import { SKIN_ART } from '../../src/render/skin-art';
import { TRAUMA_ART } from '../../src/render/trauma-art';

/**
 * Two points of a line at the very same place have no direction. The library makes corners out of that which are no numbers;
 * some graphics chips leave them out, others draw a long spike across the picture.
 */
export function broken(g: Graphics): number {
  let n = 0;
  for (const { action, data } of g.context.instructions) {
    if (action !== 'stroke') continue;
    const { path, style } = data as unknown as { path: { shapePath: { shapePrimitives: { shape: { points?: number[]; closePath: boolean } }[] } }; style: never };
    for (const { shape } of path.shapePath.shapePrimitives) {
      if (!shape.points) continue;
      const corners: number[] = [];
      buildLine(shape.points, style, false, shape.closePath, corners, []);
      if (corners.some((v) => !Number.isFinite(v))) n++;
    }
  }
  return n;
}
const all = (c: Container): number => (c instanceof Graphics ? broken(c) : 0) + c.children.reduce((a, child) => a + all(child), 0);

const ARTS: Record<string, ClinicArt> = { trauma: TRAUMA_ART, ent: ENT_ART, skin: SKIN_ART, optics: OPTICS_ART, beauty: BEAUTY_ART, neuro: NEURO_ART, checkup: CHECKUP_ART };
const cases = Object.entries({ ...CLINIC_PLANS, checkup: CHECKUP } as Record<string, Plan>).flatMap(([name, plan]) => Object.keys(plan.ailments).map((id) => ({ name, plan, id })));

describe('no line shoots across the picture', () => {
  it('a start that is drawn twice is what breaks it', () => {
    const [twice, once] = [new Graphics(), new Graphics()];
    twice.moveTo(20, 0).arc(0, 0, 20, 0, 3).stroke({ width: 8 });
    once.circle(400, 400, 9).stroke({ width: 3 }).beginPath().arc(0, 0, 20, 0, 3).stroke({ width: 8 });
    expect([broken(twice), broken(once)]).toEqual([1, 0]);
  });
  it('rings of progress', () => { for (const share of [0, 0.001, 0.3, 0.999, 1]) { const g = new Graphics(); progressRing(g, 40, 300, 60, share); expect(broken(g)).toBe(0); } });
  it.each(cases)('$name: $id, every step', ({ name, plan, id }) => {
    const art = ARTS[name]!;
    const { zone, moves } = plan.ailments[id]!;
    const bad: string[] = [];
    for (let step = 0; step <= moves.length; step++) for (const done of [0, 0.3, 0.8]) for (const down of [true, false]) {
      const clinic = new Clinic(plan, 5, { ailments: [id] });
      clinic.dispatch({ type: 'start', level: 'easy' });
      const state = clinic.state as ClinicState;
      const c = state.cases[0] as Case;
      const move = moves[step];
      Object.assign(state, { phase: 'near', zone });
      const pieces: Point[] = move?.way === 'surf' ? [{ x: -100, y: 500 }, { x: 120, y: 330 }] : (move?.at ?? []).map((p) => ({ ...p }));
      Object.assign(c, { step: Math.min(step, moves.length - 1), solved: !move, parts: (move ?? moves.at(-1)!).at.map(() => done), value: done, target: move?.way === 'dial' ? 0.5 : -1, pieces, answers: (move ?? moves.at(-1)!).at.map(() => 0) });
      Object.assign(state.tool, { ...(move?.at[0] ?? { x: 0, y: 400 }), down, working: down, active: move?.tool ?? null });
      const still = new Graphics();
      const m: Moment = { state, time: 3.1 + done, jelly: done, layout: createClinicLayout(1180, false), move: move ?? null, calm: false, dancing: false, still: (_, draw) => draw(still) };
      const [back, front] = [new Graphics(), new Graphics()];
      art.near(back, front, c, m);
      if (move?.way === 'choose' || move?.way === 'guess') for (let i = 0; i < 4; i++) art.tile(front, c, i, i * 150, 720, m);
      const n = broken(back) + broken(front) + broken(still);
      if (n) bad.push(`step ${step}, ${done}, ${down ? 'down' : 'up'}: ${n}`);
    }
    expect(bad).toEqual([]);
  });
  it.each(Object.entries(ARTS))('tools of %s', (name, art) => {
    for (const tool of ({ ...CLINIC_PLANS, checkup: CHECKUP } as Record<string, Plan>)[name]!.tools) {
      const t = art.tool(tool);
      for (const working of [true, false]) t.update(1.3, working, 0.4);
      expect(all(t.view), tool).toBe(0);
    }
  });
});
