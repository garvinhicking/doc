import { describe, expect, it } from 'vitest';
import type { ProblemId, ToolId } from '../../src/core/content';
import { atHand } from '../../src/core/content';
import { type Level, nextStep } from '../../src/core/game';
import { toScenePoint } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import { browPoint } from '../../src/core/mess';
import { STEP } from '../../src/core/stepper';
import { Motion, TUG_WORK, pace } from '../../src/core/techniques';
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
  it('moving beats holding, holding still works', () => {
    for (const technique of ['rub', 'tug'] as const) expect(pace(technique, 0)).toBeGreaterThan(0.2);
    expect(pace('rub', 500)).toBeGreaterThan(pace('rub', 0) * 2.5);
    // One change of direction with every stroke.
    const motion = new Motion();
    motion.press();
    for (let tick = 1; tick < 120; tick++) motion.move(swing(tick) - swing(tick - 1), 0);
    expect(motion.take('tug')).toBeGreaterThan(TUG_WORK * 5);
  });

  it('every tap pushes the crown on', () => {
    const lazy = gain('goldTooth', 2, 'crown', still);
    expect(gain('goldTooth', 2, 'crown', still, (tick) => tick % 20 < 12)).toBeGreaterThan(lazy + 0.12);
  });

  it('counts the same at 60 and 120 touch points per second', () => {
    const smooth = (tick: number): number => Math.sin(tick / 6) * 30;
    const speed = (offset: (tick: number) => number): number => { const motion = new Motion(); motion.press(); for (let tick = 1; tick < 60; tick++) { motion.move(offset(tick) - offset(tick - 1), 0); motion.tick(STEP); } return motion.speed; };
    const fine = speed(smooth);
    expect(Math.abs(fine - speed((tick) => smooth(tick - (tick % 2))))).toBeLessThan(fine * 0.25);
  });
});

it('stays with the tooth in work instead of an earlier begun one', () => {
  const d = new Driver(3, ['cavity', 'missing']).ready();
  const [a, b] = [d.firstSick(), d.firstSick(() => true, 'missing')];
  d.hold('drill', () => d.tooth(a), 1.2).hold('glue', () => d.tooth(b), 0.6).do({ type: 'returnTool' });
  expect(nextStep(d.s)).toMatchObject({ tooth: b });
  d.hold('drill', () => d.tooth(a), 0.8).do({ type: 'returnTool' });
  expect(nextStep(d.s)).toMatchObject({ tooth: a });
});

describe('levels', () => {
  /** Ready to treat, with a finished drill step whose successor lies on the same tray, then plaque foam. */
  const played = (level: Level): Driver => {
    const d = new Driver(3, ['blueberry']).do({ type: 'start', level }).ready();
    return d.wait(0.2);
  };

  it('easy brings the tray, tricky does not', () => {
    const easy = played('easy');
    const { d, i } = { d: easy, i: easy.firstSick(() => true, 'blueberry') };
    for (let n = 0; n < 9; n++) { if (!d.s.patient.mouthWanted || d.s.patient.tongueWanted) d.do({ type: 'order', order: 'aah' }).wait(0.8); if (d.s.teeth[i]!.step === 0) d.hold('shower', () => d.tooth(i), 1); }
    d.wait(0.1);
    expect(d.s.teeth[i]!.step).toBe(1);
    expect(atHand(d.s.tray, 'toothpaste')).toBe(true);

    const tricky = played('tricky');
    tricky.hold('shower', () => tricky.tooth(i), 3).wait(0.1);
    expect(tricky.s.tray).toBe(0);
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
