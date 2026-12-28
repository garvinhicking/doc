import { describe, expect, it } from 'vitest';
import { BEAT, Clinic, DESK, TRAY_LIMIT } from '../../src/core/clinic';
import { AILMENTS, BREATHS, COMPRESSIONS, INJURIES, TRAUMA } from '../../src/core/trauma';
import { follow, healAll, stroke, touch, wait } from '../support/clinic-play';

const begin = (seed: number, ailments?: readonly string[], level: 'easy' | 'tricky' = 'easy'): Clinic => {
  const clinic = new Clinic(TRAUMA, seed, ailments && { ailments });
  clinic.dispatch({ type: 'start', level });
  return clinic;
};
describe('trauma', () => {
  it.each(INJURIES)('%s is healed by following the help', (id) => {
    const clinic = begin(1, [id]);
    healAll(clinic);
    expect(clinic.state.cases[0]!.solved).toBe(true);
  });
  it.each(INJURIES)('%s has all its places on the desk and few enough tools', (id) => {
    const { moves, zone } = AILMENTS[id];
    expect(TRAUMA.zones[zone]).toBeDefined();
    for (const { x, y } of moves.flatMap((m) => [...m.at, ...(m.to ?? [])])) {
      expect(x).toBeGreaterThanOrEqual(DESK.left);
      expect(x).toBeLessThanOrEqual(DESK.right);
      expect(y).toBeGreaterThanOrEqual(DESK.top);
      expect(y).toBeLessThanOrEqual(DESK.bottom);
    }
    const tools = new Set(moves.flatMap((m) => m.tool ?? []));
    expect(tools.size).toBeLessThanOrEqual(TRAY_LIMIT);
    for (const tool of tools) expect(TRAUMA.tools).toContain(tool);
  });
  it.each(Array.from({ length: 40 }, (_, i) => i + 1))('visit after visit ends well (seed %i)', (seed) => {
    const clinic = begin(seed, undefined, seed % 2 ? 'easy' : 'tricky');
    for (let visit = 0; visit < 5; visit++) { healAll(clinic); wait(clinic, 1.1); clinic.dispatch({ type: 'nextPatient' }); }
  });
  it('every tool is good for something', () => {
    const used = new Set(INJURIES.flatMap((id) => AILMENTS[id].moves.map((m) => m.tool)));
    expect(TRAUMA.tools.filter((t) => !used.has(t))).toEqual([]);
  });
});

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
  it('a pulled muscle gets ice, support and rest high up', () => {
    expect(AILMENTS.muscle.moves.map((m) => m.tool)).toEqual(['ice', 'tape', null]);
    const { at, to } = AILMENTS.muscle.moves[2]!;
    expect(to![0]!.y).toBeLessThan(at[0]!.y);
  });
  it('resuscitation: speak, call 112, press 30 times, breathe twice', () => {
    const [speak, call, press, breathe] = AILMENTS.cpr.moves;
    expect(speak!.way).toBe('tap');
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
    expect(clinic.state).toMatchObject({ phase: 'near', zone: 'chest' });
    while (clinic.current!.step < 2) follow(clinic, clinic.next()!);
    for (let i = 0; i < 30; i++) { stroke(clinic, [{ x: 40, y: 500 }], 0); wait(clinic, 0.1 + (i % 5) * 0.3); }
    expect(clinic.current!.step).toBe(3);
    healAll(clinic);
  });
});
