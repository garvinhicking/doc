import { describe, expect, it } from 'vitest';
import { BEAT, Clinic } from '../../src/core/clinic';
import { AILMENTS, PADS, VEINS, BREATHS, COMPRESSIONS, INJURIES, TRAUMA } from '../../src/core/trauma';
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
  it('blood: strap, feel, clean, needle, draw, strap off before the needle, press', () => {
    expect(AILMENTS.blood.moves.map((m) => [m.tool, m.way])).toEqual([['strap', 'turn'], [null, 'seek'], ['spray', 'rub'], ['syringe', 'seek'], [null, 'pull'], [null, 'pull'], ['sponge', 'hold'], [null, 'choose']]);
  });
  it('ecg: red on the right arm of the patient, yellow on the left, both above green and black', () => {
    const [red, yellow, green, black] = PADS as [typeof PADS[0], typeof PADS[0], typeof PADS[0], typeof PADS[0]];
    expect([red!.x < 0, yellow!.x > 0, green!.x > 0, black!.x < 0]).toEqual([true, true, true, true]);
    expect(Math.max(red!.y, yellow!.y)).toBeLessThan(Math.min(green!.y, black!.y));
  });
  it('ct: no metal, then in, then still, then the picture', () => expect(AILMENTS.ct.moves.map((m) => m.way)).toEqual(['fit', 'pull', 'hold', 'dial']));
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

describe('blood pressure', () => {
  const pumped = (): Clinic => {
    const clinic = begin(1, ['pressure']);
    while (!clinic.current || clinic.current.step < 2) follow(clinic, clinic.next()!);
    clinic.drainEvents();
    return clinic;
  };
  it('one more pump is no mistake, and air that is out stays out', () => {
    const clinic = pumped();
    const bulb = AILMENTS.pressure.moves[2]!.at[0]!;
    stroke(clinic, [bulb]);
    expect(clinic.drainEvents().some((e) => e.type === 'slipped')).toBe(false);
    touch(clinic, bulb);
    wait(clinic, 0.8);
    touch(clinic, bulb, false);
    expect(clinic.drainEvents().filter((e) => e.type === 'slipped')).toHaveLength(1);
    const { value } = clinic.current!;
    expect(value).toBeGreaterThan(0.25);
    touch(clinic, bulb);
    wait(clinic, 0.9);
    touch(clinic, bulb, false);
    expect(clinic.current!.parts).toEqual([1, 0]);
  });
});

describe('taking blood', () => {
  it('spray and swab go where the vein is', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const clinic = begin(seed, ['blood']);
      while (!clinic.state.cases[0]!.solved) {
        const hint = clinic.next()!;
        if (hint.kind === 'move' && [2, 3, 6].includes(clinic.current!.step)) expect(hint.at).toEqual(VEINS[clinic.current!.variant]);
        follow(clinic, hint);
      }
    }
  });
  /** Ready for a step, with the right tool. */
  const at = (step: number, seed = 1): Clinic => {
    const clinic = begin(seed, ['blood']);
    while (!clinic.current || clinic.current.step < step) follow(clinic, clinic.next()!);
    const { tool } = AILMENTS.blood.moves[step]!;
    if (tool) clinic.dispatch({ type: 'takeTool', tool });
    clinic.drainEvents();
    return clinic;
  };
  it('the vein is felt more clearly the closer the finger gets, and stays after a moment', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const clinic = at(1, seed);
      const c = clinic.current!;
      const vein = VEINS[c.variant]!;
      const felt = [200, 120, 60].map((far) => { touch(clinic, { x: vein.x + far, y: vein.y }); wait(clinic, 0.1); return c.value; });
      expect(felt[0]).toBeLessThan(felt[1]!);
      expect(felt[1]).toBeLessThan(felt[2]!);
      expect(clinic.drainEvents().some((e) => e.type === 'sought')).toBe(true);
      expect(c.step).toBe(1);
      touch(clinic, vein);
      wait(clinic, 0.9);
      expect(c.step).toBe(2);
    }
  });
  it('the needle beside the vein only makes them giggle', () => {
    const clinic = at(3);
    const c = clinic.current!;
    const vein = VEINS[c.variant]!;
    touch(clinic, { x: vein.x + 90, y: vein.y });
    wait(clinic, 2);
    expect(clinic.drainEvents().filter((e) => e.type === 'missed')).toHaveLength(1);
    expect([c.step, c.parts]).toEqual([3, [0]]);
    touch(clinic, vein);
    wait(clinic, 0.7);
    expect(c.step).toBe(4);
  });
  it('the plunger follows slowly, stays where it is let go, and goes on from there', () => {
    const clinic = at(4);
    const c = clinic.current!;
    const { at: starts, to: ends, amount } = AILMENTS.blood.moves[4]!;
    const [from, to] = [starts[0]!, ends![0]!];
    touch(clinic, from);
    touch(clinic, to);
    expect(c.parts[0]).toBe(0);
    wait(clinic, amount / 3);
    expect(c.parts[0]).toBeCloseTo(1 / 3, 1);
    touch(clinic, to, false);
    const half = c.parts[0]!;
    wait(clinic, 1);
    expect([c.parts[0], clinic.drainEvents().some((e) => e.type === 'slipped')]).toEqual([half, false]);
    // Where it began there is nothing to hold any more once it is far out.
    const now = clinic.next()!.at;
    expect(now.x).toBeCloseTo(from.x + (to.x - from.x) * half, 5);
    touch(clinic, now);
    touch(clinic, to);
    wait(clinic, amount);
    expect(c.step).toBe(5);
  });
});
