import { describe, expect, it } from 'vitest';
import { AIM_FAR, BLINK_SECONDS, CRUISE, Race, type RaceEvent, type RaceLevel, type RaceState, ghostAt, progress } from '../../src/core/race';
import { BALL, type Obstacle, PIECE, PLANS, SECTIONS, createTrack } from '../../src/core/race-track';
import { Rng } from '../../src/core/rng';
import { drive, steerAlongLine } from '../support/race-play';

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
const LEVELS = ['simple', 'easy', 'tricky'] as const;
const begin = (seed = 1, level: RaceLevel = 'easy', players?: string[]): Race => {
  const race = new Race(seed);
  race.dispatch({ type: 'start', level, ...(players && { players }) });
  return race;
};
const open = (race: Race): RaceState => race.state as RaceState;
const wait = (race: Race, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) race.tick(); };
/** Straight and empty, on the way, so that one thing can be tried. */
const labOf = (level: RaceLevel, ...obstacles: Omit<Obstacle, 'variant'>[]): Race => {
  const race = begin(1, level);
  const s = open(race);
  s.track.pieces.forEach((p) => { p.bendX = p.bendY = 0; });
  s.track.obstacles = obstacles.map((o) => ({ ...o, variant: 0 }));
  wait(race, 3.1);
  race.drainEvents();
  return race;
};
const lab = (...obstacles: Omit<Obstacle, 'variant'>[]): Race => labOf('easy', ...obstacles);
const types = (events: RaceEvent[]): string[] => events.map((e) => e.type);

describe.each(LEVELS)('track (%s)', (level) => {
  it('is the same for the same seed and another one for another seed', () => {
    const make = (seed: number): string => JSON.stringify(createTrack(Rng.fromSeed(seed), PLANS[level]));
    expect(make(4)).toBe(make(4));
    expect(new Set(seeds.map(make)).size).toBe(seeds.length);
  });
  it('leads through all sections once, in order, and winds to all sides', () => {
    for (const seed of seeds) {
      const { pieces } = createTrack(Rng.fromSeed(seed), PLANS[level]);
      expect(pieces.map((p) => p.section).filter((x, i, all) => x !== all[i - 1])).toEqual([...SECTIONS]);
      for (const key of ['bendX', 'bendY'] as const) {
        expect(Math.max(...pieces.map((p) => p[key]))).toBeGreaterThan(0.2);
        expect(Math.min(...pieces.map((p) => p[key]))).toBeLessThan(-0.2);
      }
    }
  });
  it('always leaves a free way and has every kind of obstacle', () => {
    for (const seed of seeds) {
      const { obstacles, line } = createTrack(Rng.fromSeed(seed), PLANS[level]);
      expect(new Set(obstacles.map((o) => o.kind)).size).toBe(4);
      for (const o of obstacles) if (o.kind !== 'cloud') {
        const p = line[o.z / PIECE]!;
        expect(Math.hypot(p.x - o.x, p.y - o.y)).toBeGreaterThan(o.size + BALL);
      }
    }
  });
  it('can be driven without a crash and takes about two minutes, one with `simple`', () => {
    for (const seed of seeds.slice(0, 30)) {
      const race = begin(seed, level);
      drive(race, steerAlongLine);
      const [result] = race.state.results;
      expect(result!.crashes, `seed ${seed}`).toBe(0);
      expect(result!.stars).toBe(3);
      expect(result!.seconds).toBeGreaterThan(level === 'simple' ? 50 : 100);
      expect(result!.seconds).toBeLessThan(level === 'simple' ? 70 : 140);
    }
  });
  it('asks for steering: whoever does nothing crashes, and still arrives with a star', () => {
    for (const seed of seeds.slice(0, 12)) {
      const race = begin(seed, level);
      drive(race, () => undefined);
      expect(race.state.phase).toBe('party');
      expect(race.state.results[0]!.crashes).toBeGreaterThan(level === 'simple' ? 0 : 3);
      expect(race.state.results[0]!.stars).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('stars', () => {
  it.each(LEVELS)('hammering the snare without steering is not worth it (%s)', (level) => {
    let [three, caught, all] = [0, 0, 0];
    for (const seed of seeds.slice(0, 40)) {
      const race = begin(seed, level);
      drive(race, (r) => r.dispatch({ type: 'snare' }));
      const [result] = race.state.results;
      three += result!.stars === 3 ? 1 : 0;
      caught += result!.caught;
      all += race.state.track.obstacles.filter((o) => o.kind === 'polyp').length;
    }
    expect(three).toBeLessThanOrEqual(6);
    expect(caught / all).toBeLessThan(0.45);
  });
  it('says why nothing was caught', () => {
    const miss = (x: number, z: number): RaceEvent[] => { const race = lab({ kind: 'polyp', z, x, y: 0, size: 0.2 }); while (race.state.run.z < 50) race.tick(); race.dispatch({ type: 'snare' }); return race.drainEvents(); };
    expect(miss(0, 75)).toEqual([{ type: 'snapped', miss: 'far' }]);
    expect(miss(0.8, 58)).toEqual([{ type: 'snapped', miss: 'side' }]);
    expect(miss(0, 20 * 10)).toEqual([{ type: 'snapped', miss: 'none' }]);
  });
});

describe('driving', () => {
  it('reaches every side and drifts back to the middle', () => {
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const race = lab();
      race.dispatch({ type: 'steer', x: x * 0.5, y: y * 0.5 });
      wait(race, 1.5);
      expect(race.state.run.x * x + race.state.run.y * y).toBeGreaterThan(0.5);
      race.dispatch({ type: 'steer', x: 0, y: 0 });
      wait(race, 4);
      expect(Math.hypot(race.state.run.x, race.state.run.y)).toBeLessThan(0.08);
    }
  });
  it('is pushed outwards by bends', () => {
    const race = lab();
    open(race).track.pieces.forEach((p) => { p.bendX = 0.5; });
    wait(race, 4);
    expect(race.state.run.x).toBeLessThan(-0.4);
  });
  it('changes speed only a little and never stops', () => {
    const speed = (pedal?: 'gas' | 'brake'): number => {
      const race = lab();
      if (pedal) race.dispatch({ type: 'pedal', pedal, down: true });
      wait(race, 8);
      return race.state.run.speed;
    };
    expect(speed()).toBeCloseTo(CRUISE.easy, 1);
    expect(speed('gas')).toBeGreaterThan(CRUISE.easy * 1.15);
    expect(speed('gas')).toBeLessThan(CRUISE.easy * 1.4);
    expect(speed('brake')).toBeLessThan(CRUISE.easy * 0.8);
    expect(speed('brake')).toBeGreaterThan(CRUISE.easy * 0.5);
  });
  it('blinks after a crash, takes no second one and starts again by itself', () => {
    const race = lab({ kind: 'polyp', z: 40, x: 0, y: 0, size: 0.3 }, { kind: 'polyp', z: 44, x: 0, y: 0, size: 0.3 });
    wait(race, 4);
    expect(types(race.drainEvents())).toEqual(['crashed']);
    expect(race.state.run.blinkUntil).toBeGreaterThan(race.state.run.time - BLINK_SECONDS - 4);
    expect(race.state.run.speed).toBeLessThan(CRUISE.easy);
    wait(race, 4);
    expect(race.state.run.speed).toBeCloseTo(CRUISE.easy, 1);
    expect(race.state.run.crashes).toBe(1);
  });
  it('crashes into the wall when nobody holds against a bend', () => {
    const race = lab();
    open(race).track.pieces.forEach((p) => { p.bendX = 1; });
    wait(race, 4);
    expect(types(race.drainEvents())).toContain('crashed');
    expect(Math.hypot(race.state.run.x, race.state.run.y)).toBeLessThanOrEqual(1);
  });
  it('slips on beetroot juice, for a moment', () => {
    const moved = (slippery: boolean): number => {
      const race = lab(...(slippery ? [{ kind: 'puddle' as const, z: 30, x: 0, y: 0, size: 0.3 }] : []));
      while (race.state.run.z < 31) race.tick();
      race.dispatch({ type: 'steer', x: 0.6, y: 0 });
      wait(race, 0.5);
      const early = race.state.run.x;
      wait(race, 3);
      expect(race.state.run.x).toBeGreaterThan(0.7);
      return early;
    };
    expect(moved(true)).toBeLessThan(moved(false) * 0.5);
  });
  it('gets lumps on the lens and wind from clouds', () => {
    const race = lab({ kind: 'lump', z: 40, x: 0, y: 0, size: 0.2 }, { kind: 'cloud', z: 80, x: 0, y: 0, size: 0.3 });
    while (race.state.run.z < 41) race.tick();
    expect(race.state.run.smearUntil).toBeGreaterThan(race.state.run.time);
    while (race.state.run.z < 95) race.tick();
    expect(race.state.run.speed).toBeGreaterThan(CRUISE.easy * 1.2);
    expect(types(race.drainEvents())).toEqual(['smeared', 'boosted']);
  });
  it('snares a polyp in time and goes on at full speed', () => {
    const race = lab({ kind: 'polyp', z: 60, x: 0.1, y: 0, size: 0.3 });
    race.dispatch({ type: 'snare' });
    expect(types(race.drainEvents())).toEqual(['snapped']);
    while (race.state.run.z < 50) race.tick();
    race.dispatch({ type: 'snare' });
    expect(types(race.drainEvents())).toEqual(['snared']);
    const { speed } = race.state.run;
    wait(race, 1.5);
    expect(race.state.run.crashes).toBe(0);
    expect(race.state.run.speed).toBeGreaterThanOrEqual(speed);
    expect(race.state.run.caught).toEqual([0]);
  });
  it('needs a moment before the snare is ready again', () => {
    const race = lab();
    for (let i = 0; i < 5; i++) race.dispatch({ type: 'snare' });
    expect(types(race.drainEvents())).toEqual(['snapped']);
    wait(race, 2);
    race.dispatch({ type: 'snare' });
    expect(types(race.drainEvents())).toEqual(['snapped']);
  });
});

describe('the easiest level', () => {
  const simple = (...obstacles: Omit<Obstacle, 'variant'>[]): Race => labOf('simple', ...obstacles);
  const off = (race: Race, x: number, y: number): number => Math.hypot(race.state.run.x - x, race.state.run.y - y);
  it('is half as long as the next one', () => expect(PLANS.simple.pieces * 2).toBe(PLANS.easy.pieces));
  it('follows the finger at once and stays there, much faster than the others', () => {
    const race = simple();
    race.dispatch({ type: 'aim', to: { x: 0.6, y: -0.4 } });
    wait(race, 0.25);
    expect(off(race, 0.6, -0.4)).toBeLessThan(0.03);
    wait(race, 3);
    expect(off(race, 0.6, -0.4)).toBeLessThan(0.001);
    const slow = lab();
    slow.dispatch({ type: 'steer', x: 1, y: 0 });
    wait(slow, 0.25);
    expect(slow.state.run.x).toBeLessThan(0.2);
  });
  it('stays in a hard bend and never touches the wall while the finger is down', () => {
    const race = simple();
    open(race).track.pieces.forEach((p) => { p.bendX = 1; });
    race.dispatch({ type: 'aim', to: { x: -3, y: 0 } });
    wait(race, 4);
    expect(off(race, -AIM_FAR, 0)).toBeLessThan(0.001);
    expect(race.state.run.crashes).toBe(0);
  });
  it('drifts back when let go, without being flung away', () => {
    const race = simple();
    race.dispatch({ type: 'aim', to: { x: 0.8, y: 0 } });
    wait(race, 0.03);
    race.dispatch({ type: 'aim', to: null });
    let far = 0;
    for (let i = 0; i < 480; i++) { race.tick(); far = Math.max(far, race.state.run.x); }
    expect(far).toBeLessThan(0.75);
    expect(off(race, 0, 0)).toBeLessThan(0.08);
  });
  it('knows aiming only here, and no nonsense', () => {
    const easy = lab();
    easy.dispatch({ type: 'aim', to: { x: 0.5, y: 0 } });
    expect(easy.state.aim).toBeNull();
    const race = simple();
    race.dispatch({ type: 'aim', to: { x: NaN, y: 0 } });
    expect(race.state.aim).toBeNull();
  });
});

describe('round', () => {
  it('counts down before it goes', () => {
    const race = begin();
    race.drainEvents();
    wait(race, 3.1);
    expect(race.drainEvents()).toEqual([{ type: 'count', left: 3 }, { type: 'count', left: 2 }, { type: 'count', left: 1 }, { type: 'go' }]);
  });
  it('lets two players drive the same track, the second one with a ghost', () => {
    const race = begin(7, 'easy', ['Mia', '']);
    expect(race.state).toMatchObject({ phase: 'call', player: 0, players: ['Mia', 'Flitzedarm'] });
    const go = (): void => { wait(race, 1); race.dispatch({ type: 'beginTurn' }); };
    go();
    const track = JSON.stringify(race.state.track);
    drive(race, steerAlongLine);
    expect(race.state).toMatchObject({ phase: 'call', player: 1 });
    expect(JSON.stringify(race.state.track)).toBe(track);
    go();
    drive(race, (r) => {
      steerAlongLine(r);
      const ghost = ghostAt(r.state);
      // Driving the same way means driving inside the ghost.
      if (ghost && r.state.phase === 'drive') expect(Math.abs(ghost.z - r.state.run.z)).toBeLessThan(1);
    });
    expect(race.state.phase).toBe('party');
    expect(race.state.results).toHaveLength(2);
    wait(race, 1.1);
    race.dispatch({ type: 'again' });
    expect(race.state).toMatchObject({ phase: 'call', player: 0, round: 2, results: [], ghost: [] });
    expect(JSON.stringify(race.state.track)).not.toBe(track);
  });
  it('shows half of the way at half time', () => {
    const race = begin();
    open(race).run.z = race.state.track.length / 2;
    expect(progress(race.state)).toBe(0.5);
  });
  it('ignores nonsense and commands at the wrong time', () => {
    const race = begin();
    const before = JSON.stringify(race.state);
    for (const command of [{ type: 'again' }, { type: 'beginTurn' }, { type: 'snare' }, { type: 'steer', x: NaN, y: 0 }] as const) race.dispatch(command);
    expect(JSON.stringify(race.state)).toBe(before);
    race.dispatch({ type: 'steer', x: 30, y: 40 });
    expect(race.state.steer).toEqual({ x: 0.6, y: 0.8 });
  });
});
