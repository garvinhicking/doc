import { describe, expect, it } from 'vitest';
import { Clinic, STEADY, windAt } from '../../src/core/clinic';
import { NEURO, NEURO_AILMENTS, NEURO_IDS, ROPE } from '../../src/core/neuro';
import { checkPlan } from '../support/clinic-plan';
import { follow, touch, wait } from '../support/clinic-play';

checkPlan('neuro', NEURO, NEURO_IDS);
const begin = (id: string): Clinic => {
  const clinic = new Clinic(NEURO, 3, { ailments: [id] });
  clinic.dispatch({ type: 'start', level: 'easy' });
  follow(clinic, clinic.next()!);
  return clinic;
};

describe('standing on one leg', () => {
  it('sways without a finger, and what was done stays', () => {
    const clinic = begin('rope');
    const c = clinic.current!;
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) { wait(clinic, 0.1); seen.push(c.value); }
    expect(Math.max(...seen)).toBeGreaterThan(STEADY);
    expect(Math.min(...seen)).toBeLessThan(-STEADY);
    expect(c.parts).toEqual([0]);
    for (let i = 0; i < 240; i++) { touch(clinic, (clinic.next() as { at: { x: number; y: number } }).at); clinic.tick(); }
    const done = c.parts[0]!;
    expect(done).toBeGreaterThan(0.2);
    touch(clinic, ROPE, false);
    wait(clinic, 3);
    expect(c.parts[0]).toBe(done);
  });
  it('the finger holds against it; pushing along makes it worse, and nobody ever falls', () => {
    const lean = (help: number): number => {
      const clinic = begin('rope');
      while (Math.abs(windAt(clinic.state.time)) < 0.7) clinic.tick();
      const side = Math.sign(windAt(clinic.state.time));
      for (let i = 0; i < 40; i++) { touch(clinic, { x: ROPE.x - side * help * 160, y: ROPE.y }); clinic.tick(); }
      return Math.abs(clinic.current!.value);
    };
    expect(lean(1)).toBeLessThan(lean(0));
    expect(lean(-1)).toBeGreaterThan(lean(0));
    expect(lean(-3)).toBeLessThanOrEqual(1);
  });
});
describe('clumsy hands on the rope', () => {
  const seconds = (x: number | null): number => {
    const clinic = begin('rope');
    let t = 0;
    for (; t < 90 && clinic.current!.step === 0; t += 1 / 120) { if (x !== null) touch(clinic, { x, y: 640 }); clinic.tick(); }
    return t;
  };
  it('holding still or far out takes longer, but it always works', () => {
    const still = seconds(0);
    expect(still).toBeGreaterThan(9);
    for (const x of [-340, -200, 0, 200, 340]) expect(seconds(x)).toBeLessThan(45);
  });
});
describe('what neurologists do', () => {
  it('eeg: cap, gel, sensors, eyes shut, and only then the thought', () => expect(NEURO_AILMENTS.eeg.moves.map((m) => m.way)).toEqual(['fit', 'tap', 'fit', 'hold', 'guess']));
  it('reflexes are only ever started with the hammer', () => { for (const m of NEURO_AILMENTS.reflex.moves.slice(0, 3)) expect(m).toMatchObject({ tool: 'hammer', way: 'tap' }); });
});
