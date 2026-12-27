import { describe, expect, it } from 'vitest';
import type { ProblemId, ToolId } from '../../src/core/content';
import { TRAYS } from '../../src/core/content';
import { type Level, nextStep } from '../../src/core/game';
import { toScenePoint } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import { browPoint } from '../../src/core/mess';
import { Driver } from '../support/play';

/** A tooth whose next step needs this tool. */
function at(problem: ProblemId, step: number, tool: ToolId): { d: Driver; i: number; press: (dx: number, down?: boolean) => void } {
  const d = new Driver(3, [problem]).ready();
  const i = d.firstSick(() => true, problem);
  (d.s.teeth[i] as { step: number }).step = step;
  d.do({ type: 'takeTool', tool });
  const press = (dx: number, down = true): void => {
    const p = toScenePoint(d.tooth(i), d.s.patient.head);
    d.game.dispatch({ type: 'pointer', x: p.x + dx, y: p.y, down });
  };
  return { d, i, press };
}

/** Progress after half a second of a movement. */
function gain(problem: ProblemId, step: number, tool: ToolId, offset: (tick: number) => number, down: (tick: number) => boolean = () => true): number {
  const { d, i, press } = at(problem, step, tool);
  let tick = 0;
  d.wait(0.5, () => press(offset(tick), down(tick++)));
  const tooth = d.s.teeth[i]!;
  return tooth.step - step + tooth.progress;
}
const still = (): number => 0;
const swing = (tick: number): number => (Math.abs((tick % 24) - 12) - 6) * 6;

describe('techniques', () => {
  it.each([['plaque', 1, 'brush'], ['rotten', 1, 'pliers']] as const)('%s: moving beats holding, holding still works', (problem, step, tool) => {
    const lazy = gain(problem, step, tool, still);
    expect(lazy).toBeGreaterThan(0.04);
    expect(gain(problem, step, tool, swing)).toBeGreaterThan(lazy * 2.5);
  });

  it('every tap pushes the crown on', () => {
    const lazy = gain('broken', 2, 'crown', still);
    expect(gain('broken', 2, 'crown', still, (tick) => tick % 20 < 12)).toBeGreaterThan(lazy + 0.4);
  });

  it('the syringe wants a calm hand', () => {
    expect(gain('rotten', 0, 'syringe', still)).toBeGreaterThan(gain('rotten', 0, 'syringe', swing) * 2);
  });

  it('counts the same at 60 and 120 touch points per second', () => {
    const smooth = (tick: number): number => Math.sin(tick / 6) * 30;
    const fine = gain('plaque', 1, 'brush', smooth);
    const coarse = gain('plaque', 1, 'brush', (tick) => smooth(tick - (tick % 2)));
    expect(Math.abs(fine - coarse)).toBeLessThan(fine * 0.1);
  });

  it('stays on the tooth when the brush swings past it', () => {
    const { d, i, press } = at('plaque', 1, 'brush');
    let tick = 0;
    d.wait(0.3, () => {
      press(Math.sin(tick++ / 8) * 85);
      if (tick > 3) expect(d.s.tool.contact).toEqual({ kind: 'tooth', tooth: i });
    });
  });
});

it('tugging beside the tooth is not saved up', () => {
  const { d, i, press } = at('rotten', 1, 'pliers');
  let tick = 0;
  d.wait(1.5, () => d.game.dispatch({ type: 'pointer', x: 700 + swing(tick++), y: 300, down: true }));
  d.wait(0.1, () => press(0));
  expect(d.s.teeth[i]!.progress).toBeLessThan(0.15);
});

it('trembling does not stop the syringe, swinging does and says so', () => {
  const run = (offset: (tick: number) => number): [number, boolean] => {
    const { d, i, press } = at('rotten', 0, 'syringe');
    let tick = 0;
    d.wait(0.7, () => press(offset(tick++)));
    return [d.s.teeth[i]!.progress, d.has('shaky')];
  };
  const [calm, warned] = run((tick) => (tick % 2 ? 4 : -4));
  expect([calm > 0.4, warned]).toEqual([true, false]);
  expect(run(swing)[1]).toBe(true);
});

it('stays with the tooth in work instead of an earlier begun one', () => {
  const d = new Driver(3, ['cavity', 'broken']).ready();
  const [a, b] = [d.firstSick(), d.firstSick(() => true, 'broken')];
  d.hold('drill', () => d.tooth(a), 0.6).hold('dryer', () => d.tooth(b), 0.6).do({ type: 'returnTool' });
  expect(nextStep(d.s)).toMatchObject({ tooth: b });
  d.hold('drill', () => d.tooth(a), 0.3).do({ type: 'returnTool' });
  expect(nextStep(d.s)).toMatchObject({ tooth: a });
});

describe('levels', () => {
  /** Ready to treat, with a finished drill step whose successor lies on the same tray, then plaque foam. */
  const played = (level: Level): Driver => {
    const d = new Driver(3, ['broken']).do({ type: 'start', level }).ready();
    return d.wait(0.2);
  };

  it('easy brings the tray, tricky does not', () => {
    const easy = played('easy');
    const { d, i } = { d: easy, i: easy.firstSick(() => true, 'broken') };
    d.hold('dryer', () => d.tooth(i), 3).wait(0.1);
    expect(d.s.teeth[i]!.step).toBe(1);
    expect(TRAYS[d.s.tray]).toContain('glue');

    const tricky = played('tricky');
    tricky.hold('dryer', () => tricky.tooth(i), 3).wait(0.1);
    expect(TRAYS[tricky.s.tray]).toContain('dryer');
  });

  it('never fights a child who turns the trays', () => {
    const d = played('easy');
    for (let i = 0; i < 4; i++) {
      d.do({ type: 'turnTray', direction: 1 });
      const { tray } = d.s;
      expect(d.wait(1).s.tray).toBe(tray);
    }
  });

  it('shaving for fun leaves the tray alone', () => {
    const d = played('easy');
    d.do({ type: 'turnTray', direction: 1 }, { type: 'turnTray', direction: 1 }, { type: 'turnTray', direction: 1 }, { type: 'takeTool', tool: 'razor' });
    const { tray } = d.s;
    d.hold('razor', browPoint(d.s.patient.look as Look, 1), 1).wait(0.3);
    expect([d.has('shaved'), d.s.tray === tray]).toEqual([true, true]);
  });

  it('easy never asks to look for a tray after a finished step', () => {
    for (let seed = 1; seed < 6; seed++) {
      const d = new Driver(seed).do({ type: 'start', level: 'easy' });
      let turns = 0;
      const before = d.game.dispatch.bind(d.game);
      d.game.dispatch = (c) => { if (c.type === 'turnTray') turns++; before(c); };
      d.autoplay();
      expect([d.s.phase, turns, nextStep(d.s).type]).toEqual(['party', 0, 'none']);
    }
  });
});
