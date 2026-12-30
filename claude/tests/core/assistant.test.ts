import { describe, expect, it } from 'vitest';
import { HELPER_HOME, helperAt } from '../../src/core/assistant';
import type { GuiseId } from '../../src/core/guises';
import { Driver } from '../support/play';

/** Two players, mouth open, first patient. */
function pair(guise?: GuiseId): Driver {
  const d = new Driver(4, ['cavity'], undefined, guise).do({ type: 'start', players: ['Mia', 'Tom'] }).wait(1);
  return d.do({ type: 'beginTurn' }).ready();
}
const TEDDY = { type: 'moveHelper', helper: 'teddy', x: -200, y: 420 } as const;
const SUCKER = { type: 'moveHelper', helper: 'sucker', x: 0, y: 620 } as const;

/** Keeps a helper moving a little, as a child would. */
const rub = (d: Driver, at: { type: 'moveHelper'; helper: 'teddy' | 'sucker'; x: number; y: number }): (() => void) => {
  let tick = 0;
  return () => d.game.dispatch({ ...at, x: at.x + Math.sin(tick++ / 10) * 30 });
};

describe('assistant', () => {
  it('parked helpers stop working', () => {
    const d = pair();
    d.wait(0.5, rub(d, TEDDY));
    expect(d.s.helpers[0]!.working).toBe(true);
    expect(d.wait(1.5).s.helpers[0]!.working).toBe(false);
  });

  it('does nothing at its resting place or in front of the teeth', () => {
    const d = pair();
    for (const at of [{ ...TEDDY, ...HELPER_HOME.teddy }, { ...TEDDY, x: 0, y: 620 }]) {
      d.wait(1, rub(d, at));
      expect(d.s.helpers[0]!.working).toBe(false);
    }
  });

  it('calls the assistant when the patient needs help', () => {
    const d = pair();
    (d.s.patient as { fear: number }).fear = 0.8;
    d.wait(0.1);
    expect([d.has('helperWanted'), d.s.helpers[0]!.wanted]).toEqual([true, true]);
    expect(d.do(TEDDY).s.helpers[0]!.wanted).toBe(false);
  });

  it('a near miss beside the face still grabs, the corner teeth stay free', () => {
    const d = pair();
    expect(helperAt(d.s.helpers, { x: -318, y: 666 })).toBe('teddy');
    expect(helperAt(d.s.helpers, { x: -230, y: 760 })).toBe(null);
  });

  it('the dog keeps its habits', () => {
    const d = pair('dog');
    d.wait(30, rub(d, TEDDY));
    expect(d.has('fidget')).toBe(true);
  });

  it('exists only for two and only while treating', () => {
    const alone = new Driver().ready().do(TEDDY);
    expect([alone.s.helpers.length, alone.has('helperTaken')]).toEqual([0, false]);
    const early = new Driver().do({ type: 'start', players: ['Mia', 'Tom'] }).do(TEDDY);
    expect(early.s.helpers.some((h) => h.held)).toBe(false);
  });

  it('teddy calms and keeps the mouth open', () => {
    const d = pair();
    (d.s.patient as { fear: number }).fear = 0.9;
    d.wait(25, rub(d, TEDDY));
    expect([d.s.patient.fear, d.has('fidget')]).toEqual([0, false]);
  });

  it('sucker dries the open mouth only', () => {
    const d = pair();
    (d.s.patient as { saliva: number }).saliva = 0.9;
    d.do({ ...SUCKER, y: 200 }).wait(0.5);
    expect(d.s.helpers[1]!.working).toBe(false);
    d.wait(2, rub(d, SUCKER));
    expect(d.s.patient.saliva).toBeLessThan(0.05);
  });

  it('returns home when dropped', () => {
    const d = pair().do(TEDDY, { type: 'dropHelper', helper: 'teddy' });
    expect(d.s.helpers[0]).toEqual({ id: 'teddy', pos: HELPER_HOME.teddy, held: false, energy: 0, wanted: expect.any(Boolean), working: false });
    expect(helperAt(d.s.helpers, HELPER_HOME.teddy)).toBe('teddy');
  });

  it('teamwork is a third faster and praised once', () => {
    const progress = (help: boolean): [number, number] => {
      const d = pair();
      const i = d.firstSick();
      const stroke = help ? rub(d, TEDDY) : () => {};
      d.wait(0.3, stroke);
      Object.assign(d.s.teeth[i]!, { problem: 'missing', step: 0 });
      d.hold('glue', () => { stroke(); return d.tooth(i); }, 0.6);
      return [d.s.teeth[i]!.progress, d.log.filter((e) => e.type === 'teamwork').length];
    };
    const [alone, none] = progress(false);
    const [team, once] = progress(true);
    expect(team / alone).toBeCloseTo(1.35, 1);
    expect([none, once]).toEqual([0, 1]);
  });

  it('roles swap with the next patient', () => {
    const d = pair().do(TEDDY);
    d.autoplay();
    expect(d.s.helpers.some((h) => h.held)).toBe(false);
    d.wait(5).do({ type: 'nextPatient' });
    expect([d.s.player, d.s.helpers.length]).toEqual([1, 2]);
  });
});
