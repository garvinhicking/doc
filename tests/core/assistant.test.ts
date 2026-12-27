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

describe('assistant', () => {
  it('exists only for two and only while treating', () => {
    const alone = new Driver().ready().do(TEDDY);
    expect([alone.s.helpers.length, alone.has('helperTaken')]).toEqual([0, false]);
    const early = new Driver().do({ type: 'start', players: ['Mia', 'Tom'] }).do(TEDDY);
    expect(early.s.helpers.some((h) => h.held)).toBe(false);
  });

  it('teddy calms and keeps the mouth open', () => {
    const d = pair();
    (d.s.patient as { fear: number }).fear = 0.9;
    d.do(TEDDY).wait(25);
    expect([d.s.patient.fear, d.has('fidget')]).toEqual([0, false]);
  });

  it('sucker dries the open mouth only', () => {
    const d = pair();
    (d.s.patient as { saliva: number }).saliva = 0.9;
    d.do({ ...SUCKER, y: 200 }).wait(0.5);
    expect(d.s.helpers[1]!.working).toBe(false);
    d.do(SUCKER).wait(2);
    expect(d.s.patient.saliva).toBeLessThan(0.05);
  });

  it('returns home when dropped', () => {
    const d = pair().do(TEDDY, { type: 'dropHelper', helper: 'teddy' });
    expect(d.s.helpers[0]).toEqual({ id: 'teddy', pos: HELPER_HOME.teddy, held: false, working: false });
    expect(helperAt(d.s.helpers, HELPER_HOME.teddy)).toBe('teddy');
  });

  it('teamwork is a third faster and praised once', () => {
    const progress = (help: boolean): [number, number] => {
      const d = pair();
      const i = d.firstSick();
      if (help) d.do(TEDDY);
      d.hold('drill', () => d.tooth(i), 1);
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
