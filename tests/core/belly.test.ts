import { describe, expect, it } from 'vitest';
import { BELLY, BELLY_TOOLS, Belly, type BellyEvent, CURES, LISTEN_REACH, MOUTH, RIM, TROUBLES, type TroubleId, nextCure, onBelly, placeOf } from '../../src/core/belly';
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
    // Only breath is measured at the mouth.
    expect(onBelly(CURES[id].at.x, CURES[id].at.y, 0.9)).toBe(id !== 'breath');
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
    stroke(belly, [CURES.bloat.at], 260);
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

describe('listening', () => {
  const SECOND = 120;
  const listen = (belly: Belly, x: number, y: number, ticks: number): void => {
    belly.dispatch({ type: 'pointer', x, y, down: true });
    for (let i = 0; i < ticks; i++) belly.tick();
  };
  const ears = (ids: TroubleId[], level: 'easy' | 'tricky' = 'easy'): Belly => { const belly = begin(ids, 1, level); belly.dispatch({ type: 'takeTool', tool: 'stethoscope' }); return belly; };
  const { x, y } = CURES.bloat.at;

  it('shows without a sound how near it is, and names nothing far away', () => {
    const belly = ears(['bloat']);
    const near = [180, 150, 120, 40, -60, -150].map((at) => { listen(belly, at, y, 1); return { ...belly.state.hears! }; });
    for (let i = 1; i < near.length; i++) expect(near[i]!.near).toBeGreaterThan(near[i - 1]!.near);
    expect(near[0]!.trouble).toBeNull();
    expect(near.at(-1)).toMatchObject({ trouble: 'bloat', near: 1, findable: true, x, y });
    belly.dispatch({ type: 'pointer', x, y, down: false });
    belly.tick();
    expect(belly.state.hears).toBeNull();
  });
  it.each(['easy', 'tricky'] as const)('finds nothing just beside the place, however long it takes (%s)', (level) => {
    const belly = ears(['bloat'], level);
    listen(belly, x + LISTEN_REACH[level] + 2, y, 10 * SECOND);
    expect(belly.state.troubles[0]).toMatchObject({ step: 0, progress: 0 });
    listen(belly, x + LISTEN_REACH[level] - 2, y, 1.8 * SECOND);
    expect(belly.state.troubles[0]!.step).toBe(0);
    listen(belly, x, y, 0.4 * SECOND);
    expect(belly.state.troubles[0]!.step).toBe(1);
  });
  it('is harder with tricky', () => expect(LISTEN_REACH.tricky).toBeLessThan(LISTEN_REACH.easy));
  it('forgives a short slip, but forgets after a while, also without a finger', () => {
    const belly = ears(['bloat']);
    listen(belly, x, y, SECOND);
    listen(belly, x + 150, y, 0.2 * SECOND);
    expect(belly.state.troubles[0]!.progress).toBeGreaterThan(0.3);
    expect(belly.state.troubles[0]!.progress).toBeLessThan(0.45);
    belly.dispatch({ type: 'pointer', x, y, down: false });
    for (let i = 0; i < 2 * SECOND; i++) belly.tick();
    expect(belly.state.troubles[0]).toMatchObject({ step: 0, progress: 0 });
  });
  it('what is found already does not drown what is new', () => {
    const belly = ears(['bloat', 'rumble']);
    listen(belly, x, y, 2.2 * SECOND);
    expect(belly.state.troubles[0]!.step).toBe(1);
    listen(belly, x, y, 1);
    expect(belly.state.hears!.trouble).toBe('rumble');
  });
  it('comes steadily closer to what is new, even past something found already', () => {
    const belly = ears(['bloat', 'rumble']);
    listen(belly, x, y, 2.2 * SECOND);
    const { at } = CURES.rumble;
    let before = -1;
    for (let k = 0; k <= 10; k++) {
      listen(belly, -200 + (at.x + 200) * (k / 10), 500 + (at.y - 500) * (k / 10), 1);
      expect(belly.state.hears!.near).toBeGreaterThan(before);
      before = belly.state.hears!.near;
    }
  });
  it.each(['bloat', 'rumble'] as const)('the ring belongs to %s if that is what is listened to, and is seen running empty', (id) => {
    const belly = ears(['bloat', 'rumble']);
    const { at } = CURES[id];
    listen(belly, at.x, at.y, SECOND);
    expect(belly.state.hears!.heard).toBeCloseTo(0.5, 1);
    listen(belly, 100, 400, 0.3 * SECOND);
    expect(belly.state.hears!.heard).toBeCloseTo(0.3, 1);
    listen(belly, 100, 400, SECOND);
    expect(belly.state.hears!.heard).toBe(0);
  });
  it('tells when staying is of no use', () => {
    const belly = ears(['swallowed']);
    listen(belly, CURES.swallowed.at.x, CURES.swallowed.at.y, 3 * SECOND);
    expect(belly.state.hears).toMatchObject({ trouble: 'swallowed', findable: false, heard: 0 });
  });
  it('names what can be heard when two sit in the same place', () => {
    const belly = ears(['swallowed', 'heartburn']);
    listen(belly, CURES.heartburn.at.x, CURES.heartburn.at.y, 1);
    expect(belly.state.hears!.trouble).toBe('heartburn');
  });
  it('the finger finds nothing by chance, but goes on with what was heard', () => {
    const belly = ears(['bloat']);
    const finger = { x, y };
    belly.dispatch({ type: 'pointer', x: x + 150, y, down: true, finger });
    for (let i = 0; i < 4 * SECOND; i++) belly.tick();
    expect(belly.state.troubles[0]!.progress).toBe(0);
    listen(belly, x, y, SECOND);
    belly.dispatch({ type: 'pointer', x: x + 150, y, down: true, finger });
    belly.tick();
    // What is shown is shown where the work is done.
    expect(belly.state.hears).toMatchObject({ x, y, near: 1 });
    for (let i = 0; i < 1.2 * SECOND; i++) belly.tick();
    expect(belly.state.troubles[0]!.step).toBe(1);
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
  it('can begin with getting ready for the race when nothing hurts', () => {
    for (const level of ['easy', 'tricky'] as const) {
      const b = new Belly(5, { ready: true });
      b.dispatch({ type: 'start', level });
      expect([b.state.phase, b.state.troubles.length, b.state.prep.step]).toEqual(['prep', 0, 0]);
      b.drainEvents();
      prepareAll(b);
      expect(b.drainEvents().map((e) => (e.type === 'prepared' ? e.step : e.type))).toEqual(['cheeks', 'gel', 'light', 'raceReady']);
    }
  });
});
