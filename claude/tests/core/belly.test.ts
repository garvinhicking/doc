import { describe, expect, it } from 'vitest';
import { BELLY, BELLY_TOOLS, Belly, type BellyEvent, CURES, MOUTH, RIM, TROUBLES, type TroubleId, nextCure, onBelly, placeOf } from '../../src/core/belly';
import { cureAll, circle, prepareAll, stroke } from '../support/belly-play';

const begin = (troubles?: TroubleId[], seed = 1, level: 'easy' | 'tricky' = 'tricky'): Belly => {
  const belly = new Belly(seed, troubles && { troubles });
  belly.dispatch({ type: 'start', level });
  belly.drainEvents();
  return belly;
};
const types = (events: BellyEvent[]): string[] => events.map((e) => e.type);
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe('troubles', () => {
  it.each(TROUBLES)('%s sits in the belly and is cured step by step', (id) => {
    expect(onBelly(CURES[id].at.x, CURES[id].at.y, 0.9)).toBe(true);
    const belly = begin([id]);
    cureAll(belly);
    const events = belly.drainEvents();
    expect(events).toContainEqual({ type: 'found', trouble: id });
    expect(events.filter((e) => e.type === 'solved')).toEqual([{ type: 'solved', trouble: id }]);
    expect(belly.state.phase).toBe('relief');
  });
  it.each(seeds)('following the help solves everything, visit after visit (seed %i)', (seed) => {
    const belly = begin(undefined, seed, seed % 2 ? 'easy' : 'tricky');
    let before = '';
    for (let visit = 0; visit < 4; visit++) {
      const ids = belly.state.troubles.map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeGreaterThanOrEqual(1);
      expect(ids.length).toBeLessThanOrEqual(3);
      expect([...ids].sort().join()).not.toBe(before);
      before = [...ids].sort().join();
      const { kind } = belly.state.head.look;
      cureAll(belly);
      expect(belly.state.troubles.every((t) => t.solved)).toBe(true);
      prepareAll(belly);
      expect(belly.state.phase).toBe('done');
      belly.dispatch({ type: 'nextPatient' });
      expect(belly.state.phase).toBe('treat');
      expect(belly.state.head.look.kind).not.toBe(kind);
    }
  });
  it('hears more the closer the stethoscope comes', () => {
    const belly = begin(['bloat']);
    belly.dispatch({ type: 'takeTool', tool: 'stethoscope' });
    belly.drainEvents();
    const near = (x: number, y: number): BellyEvent | undefined => { stroke(belly, [{ x, y }], 90); return belly.drainEvents().find((e) => e.type === 'heard'); };
    expect(near(250, 560)).toMatchObject({ trouble: null });
    expect(near(-40, 540)).toMatchObject({ trouble: 'bloat' });
  });
  it('winds come out with clockwise circles only', () => {
    const belly = begin(['bloat']);
    stroke(belly, [CURES.bloat.at], 0);
    belly.dispatch({ type: 'takeTool', tool: 'stethoscope' });
    stroke(belly, [CURES.bloat.at], 130);
    belly.dispatch({ type: 'takeTool', tool: 'massage' });
    belly.drainEvents();
    stroke(belly, circle(-1));
    expect(types(belly.drainEvents())).toContain('wrongWay');
    expect(belly.state.troubles[0]!.progress).toBe(0);
    stroke(belly, circle(1));
    expect(types(belly.drainEvents())).toContain('farted');
    expect(belly.state.troubles[0]!.progress).toBeGreaterThan(0.3);
  });
  it('a lost catch sinks back into the stomach', () => {
    const belly = begin(['swallowed']);
    belly.dispatch({ type: 'takeTool', tool: 'xray' });
    stroke(belly, [CURES.swallowed.at], 160);
    belly.dispatch({ type: 'takeTool', tool: 'rod' });
    const { x, y } = CURES.swallowed.at;
    belly.dispatch({ type: 'pointer', x, y, down: true });
    belly.dispatch({ type: 'pointer', x, y: y - 90, down: true });
    belly.tick();
    expect(belly.state.troubles[0]!.progress).toBeGreaterThan(0.2);
    belly.dispatch({ type: 'pointer', x, y: y - 90, down: false });
    expect(belly.state.troubles[0]!.progress).toBe(0);
  });
  it.each(BELLY_TOOLS)('the wrong use of %s harms nobody', (tool) => {
    for (const id of TROUBLES) {
      if (CURES[id].steps[0]!.tool === tool) continue;
      const belly = begin([id]);
      belly.dispatch({ type: 'takeTool', tool });
      stroke(belly, [{ x: 0, y: BELLY.y + 40 }, placeOf(belly.state.troubles[0]!), MOUTH], 100);
      expect(belly.state.troubles[0]).toMatchObject({ step: 0, progress: 0, solved: false });
      if (tool !== 'stethoscope') expect(types(belly.drainEvents())).toContain('funny');
    }
  });
});

describe('visit', () => {
  it('begins with one complaint and never more than two with easy', () => {
    for (const seed of seeds) {
      const belly = begin(undefined, seed, 'easy');
      expect(belly.state.troubles).toHaveLength(1);
      expect(begin(undefined, seed).state.troubles.length).toBeGreaterThanOrEqual(2);
    }
  });
  it('needs all three steps before the race: apart, gel, light', () => {
    const belly = begin(['rumble']);
    cureAll(belly);
    for (let i = 0; i < 400; i++) belly.tick();
    expect(belly.state.phase).toBe('prep');
    // A tap does not pull anything apart.
    stroke(belly, [RIM]);
    expect(belly.state.prep).toEqual({ step: 0, progress: 0 });
    belly.drainEvents();
    prepareAll(belly);
    expect(belly.drainEvents().map((e) => (e.type === 'prepared' ? e.step : e.type))).toEqual(['cheeks', 'gel', 'light', 'raceReady']);
  });
  it('the help knows where and with what', () => {
    const belly = begin(['heartburn']);
    expect(nextCure(belly.state)).toMatchObject({ step: { tool: 'stethoscope' }, at: CURES.heartburn.at });
  });
  it('is the same for the same seed and inputs', () => {
    const run = (): string => { const b = begin(undefined, 9); cureAll(b); prepareAll(b); return JSON.stringify([b.state, b.drainEvents()]); };
    expect(run()).toBe(run());
  });
  it('ignores nonsense and commands at the wrong time', () => {
    const belly = begin(['bloat']);
    const before = JSON.stringify(belly.state);
    belly.dispatch({ type: 'nextPatient' });
    belly.dispatch({ type: 'returnTool' });
    belly.dispatch({ type: 'takeTool', tool: 'drill' as never });
    belly.dispatch({ type: 'pointer', x: NaN, y: 0, down: true });
    expect(JSON.stringify(belly.state)).toBe(before);
  });
});
