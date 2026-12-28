import { describe, expect, it } from 'vitest';
import { Clinic } from '../../src/core/clinic';
import { COMPLAINT_IDS, ENT, ENT_AILMENTS } from '../../src/core/ent';
import { checkPlan } from '../support/clinic-plan';
import { stroke } from '../support/clinic-play';

checkPlan('ent', ENT, COMPLAINT_IDS);

describe('ear, nose and throat', () => {
  it('begins every operation with sleeping gas', () => {
    for (const id of ['septum', 'grommet', 'tonsils'] as const) expect(ENT_AILMENTS[id].moves[0]!.tool).toBe('gas');
  });
  it('a bleeding nose: head forward, pinch, cool the neck', () => {
    const [bow, pinch, cool] = ENT_AILMENTS.bleed.moves;
    expect(bow).toMatchObject({ way: 'pull', tool: null });
    expect(bow!.to![0]!.y).toBeGreaterThan(bow!.at[0]!.y);
    expect(pinch).toMatchObject({ way: 'hold', tool: null });
    expect(cool).toMatchObject({ tool: 'coldpack' });
  });
  it('tonsils go to sleep both and end with ice cream', () => {
    expect(ENT_AILMENTS.tonsils.moves[0]!.at).toHaveLength(2);
    expect(ENT_AILMENTS.tonsils.moves.at(-1)!.tool).toBe('icecream');
  });
  it('the wrong animal is no harm and the right one is always among the pictures', () => {
    for (let seed = 1; seed < 20; seed++) {
      const clinic = new Clinic(ENT, seed, { ailments: ['hearing'] });
      clinic.dispatch({ type: 'start', level: 'easy' });
      clinic.dispatch({ type: 'enter', zone: 'test' });
      const c = clinic.current!;
      const { at } = ENT_AILMENTS.hearing.moves[0]!;
      expect(c.answers).toHaveLength(3);
      clinic.drainEvents();
      stroke(clinic, [at[(c.answers[0]! + 1) % 4]!]);
      expect(c.parts).toEqual([0, 0, 0]);
      expect(clinic.drainEvents().map((e) => e.type)).toContain('missed');
      stroke(clinic, [at[c.answers[0]!]!]);
      expect(c.parts).toEqual([1, 0, 0]);
    }
  });
});
