import { describe, expect, it } from 'vitest';
import { Clinic } from '../../src/core/clinic';
import { BARRIERS, END_SECONDS, LANES, MAX_HITS, RIDES, RIDE_SECONDS, Ride, type RideEvent, type RideKind, rideComes, rideShare } from '../../src/core/ride';
import { STEP } from '../../src/core/stepper';
import { TRAUMA } from '../../src/core/trauma';

const LEVELS = ['easy', 'tricky'] as const;
const begin = (kind: RideKind, seed: number, level: 'easy' | 'tricky' = 'easy'): Ride => { const r = new Ride(seed, kind); r.dispatch({ type: 'start', level }); return r; };
/** Runs to the end and returns what happened. */
function run(r: Ride, act: (r: Ride) => void = () => undefined, limit = 200): RideEvent[] {
  const events: RideEvent[] = [];
  for (let t = 0; t < limit && r.state.phase !== 'done'; t += STEP) { act(r); r.tick(); events.push(...r.drainEvents()); }
  return events;
}
const dodge = (r: Ride): void => r.dispatch({ type: 'lane', lane: r.next() });

describe.each(RIDES)('ride by %s', (kind) => {
  it.each(LEVELS)('can be done without a scratch in about a minute, past everything there is (%s)', (level) => {
    for (let seed = 0; seed < 60; seed++) {
      const r = begin(kind, seed, level);
      const events = run(r, dodge);
      expect([r.state.phase, r.state.hits, r.state.stars, r.failed], `seed ${seed}`).toEqual(['done', 0, 3, false]);
      const seconds = r.state.time - END_SECONDS;
      expect(seconds).toBeGreaterThan(58);
      expect(seconds).toBeLessThan(66);
      expect(new Set(r.state.hurdles.map((h) => h.kind))).toEqual(new Set(BARRIERS[kind]));
      expect(events.filter((e) => e.type === 'ouch').length).toBeGreaterThanOrEqual(2);
    }
  });
  it('never closes all lanes, uses all of them, and hits whoever stays where they are', () => {
    for (let seed = 0; seed < 60; seed++) for (const level of LEVELS) {
      const { hurdles } = begin(kind, seed, level).state;
      for (const { at } of hurdles) expect(new Set(hurdles.filter((h) => h.at === at).map((h) => h.lane)).size).toBeLessThan(LANES);
      expect(new Set(hurdles.map((h) => h.lane)).size).toBe(LANES);
      for (let lane = 0; lane < LANES; lane++) {
        const r = begin(kind, seed, level);
        run(r, () => r.dispatch({ type: 'lane', lane }));
        expect(r.failed).toBe(true);
      }
    }
  });
  it('four hits and it is over: no arrival, no stars', () => {
    const r = begin(kind, 3);
    const events = run(r);
    expect(events.filter((e) => e.type === 'crashed').map((e) => e.hits)).toEqual([1, 2, 3, 4]);
    expect(events.some((e) => e.type === 'arrived')).toBe(false);
    expect([r.state.hits, r.state.stars, r.failed, rideShare(r.state) < 1]).toEqual([MAX_HITS, 0, true, true]);
  });
});

describe('obstacles from outside', () => {
  it('come on top, and nothing comes twice before everything was there', () => {
    const more = Array.from({ length: 40 }, (_, i) => `x${i}`);
    for (let seed = 0; seed < 20; seed++) {
      const r = new Ride(seed, 'spaceship', more);
      r.dispatch({ type: 'start', level: 'tricky' });
      const kinds = r.state.hurdles.map((h) => h.kind);
      expect(new Set(kinds).size).toBe(kinds.length);
      expect(kinds.some((k) => k.startsWith('x'))).toBe(true);
    }
  });
});

describe('a crash', () => {
  it('stops the ride, which then slowly gathers speed; it counts only once, and the lane chosen meanwhile is kept', () => {
    const r = begin('boat', 5);
    while (r.state.hits === 0) r.tick();
    const { way, lane } = r.state;
    const by = lane === 0 ? 1 : -1;
    r.dispatch({ type: 'step', by });
    for (let i = 0; i < 120; i++) r.tick();
    expect([r.state.way, r.state.speed, r.state.pos]).toEqual([way, 0, lane]);
    for (let i = 0; i < 120; i++) r.tick();
    expect(r.state.pos).toBe(lane + by);
    expect(r.state.speed).toBeGreaterThan(0);
    expect(r.state.speed).toBeLessThan(0.6);
    expect(r.state.hits).toBe(1);
  });
  it('costs stars but not the arrival', () => {
    const r = begin('ambulance', 8);
    run(r, () => { if (r.state.hits > 0) dodge(r); });
    expect([r.state.hits, r.state.stars, r.state.way >= RIDE_SECONDS]).toEqual([1, 2, true]);
  });
});

describe('before the visit', () => {
  it('every other one begins with a ride', () => {
    let n = 0;
    for (let seed = 0; seed < 500; seed++) for (let patient = 1; patient <= 10; patient++) if (rideComes(seed * 7919, patient)) n++;
    expect(n / 5000).toBeGreaterThan(0.46);
    expect(n / 5000).toBeLessThan(0.54);
  });
  it('somebody else comes in for an angel, but not in the middle of a treatment', () => {
    const c = new Clinic(TRAUMA, 4);
    c.dispatch({ type: 'start', level: 'easy' });
    const { head } = c.state;
    c.dispatch({ type: 'replace' });
    expect(c.state.head).not.toBe(head);
    expect([c.state.phase, c.state.patient, c.state.cases.length > 0]).toEqual(['over', 1, true]);
    const second = c.state.head;
    c.dispatch({ type: 'enter', zone: c.state.cases[0]!.zone });
    c.dispatch({ type: 'replace' });
    expect(c.state.head).toBe(second);
  });
});
