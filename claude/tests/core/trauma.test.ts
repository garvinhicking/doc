import { describe, expect, it } from 'vitest';
import { BEAT, Clinic } from '../../src/core/clinic';
import { AILMENTS, BREATHS, COMPRESSIONS, INJURIES, TRAUMA } from '../../src/core/trauma';
import { checkPlan } from '../support/clinic-plan';
import { follow, healAll, stroke, touch, wait } from '../support/clinic-play';

const begin = (seed: number, ailments?: readonly string[], level: 'easy' | 'tricky' = 'easy'): Clinic => {
  const clinic = new Clinic(TRAUMA, seed, ailments && { ailments });
  clinic.dispatch({ type: 'start', level });
  return clinic;
};
checkPlan('trauma', TRAUMA, INJURIES);

describe('medicine', () => {
  it('burns want water, never ice', () => {
    expect(AILMENTS.burn.moves[0]).toMatchObject({ tool: 'water' });
    expect(AILMENTS.burn.moves.some((m) => m.tool === 'ice')).toBe(false);
    const clinic = begin(1, ['burn'], 'tricky');
    clinic.dispatch({ type: 'enter', zone: 'hand' });
    Object.assign(clinic.state, { tray: ['water', 'ice'] });
    clinic.dispatch({ type: 'takeTool', tool: 'ice' });
    clinic.drainEvents();
    touch(clinic, AILMENTS.burn.moves[0]!.at[0]!);
    wait(clinic, 3);
    expect(clinic.state.cases[0]!.parts.every((v) => v === 0)).toBe(true);
    expect(clinic.drainEvents()).toContainEqual({ type: 'funny', tool: 'ice', id: 'burn' });
  });
  it('burns get a clean cloth but no salve', () => expect(AILMENTS.burn.moves.map((m) => m.tool)).toEqual(['water', null, 'bandage']));
  it('shards come out before anything is rubbed', () => expect(AILMENTS.cut.moves.map((m) => m.tool)).toEqual(['tweezers', 'sponge', 'needle', null]));
  it('the strap comes off once the tube is full', () => expect(AILMENTS.blood.moves.map((m) => m.way)).toEqual(['turn', 'tap', 'rub', 'hold', 'pull', 'choose']));
  it('a pulled muscle gets ice, support and rest high up', () => {
    expect(AILMENTS.muscle.moves.map((m) => m.tool)).toEqual(['ice', 'tape', null]);
    const { at, to } = AILMENTS.muscle.moves[2]!;
    expect(to![0]!.y).toBeLessThan(at[0]!.y);
  });
  it('resuscitation: speak, look for breath, call 112, press 30 times, breathe twice', () => {
    const [speak, look, call, press, breathe] = AILMENTS.cpr.moves;
    expect(speak!.way).toBe('tap');
    expect(look).toMatchObject({ way: 'hold', tool: null });
    expect(call!.way).toBe('sequence');
    expect(call!.at[0]).toEqual(call!.at[1]);
    expect(call!.at[2]!.x).toBeGreaterThan(call!.at[1]!.x);
    expect(press).toMatchObject({ way: 'beat', amount: COMPRESSIONS });
    expect(breathe!.at).toHaveLength(BREATHS);
    expect([COMPRESSIONS, BREATHS]).toEqual([30, 2]);
    const perMinute = 60 / BEAT.ideal;
    expect(perMinute).toBeGreaterThanOrEqual(100);
    expect(perMinute).toBeLessThanOrEqual(120);
  });
  it('wakes everybody up, however wild the pressing', () => {
    const clinic = begin(2, ['cpr']);
    expect(clinic.state.phase).toBe('alarm');
    wait(clinic, 2.1);
    expect(clinic.state).toMatchObject({ phase: 'near', zone: 'chest' });
    while (clinic.current!.step < 3) follow(clinic, clinic.next()!);
    for (let i = 0; i < 30; i++) { stroke(clinic, [{ x: 40, y: 500 }], 0); wait(clinic, 0.1 + (i % 5) * 0.3); }
    expect(clinic.current!.step).toBe(4);
    healAll(clinic);
  });
});
