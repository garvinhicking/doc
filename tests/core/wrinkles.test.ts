import { describe, expect, it } from 'vitest';
import { BACK_SECONDS, CHASE_SECONDS, Chase, type ChaseEvent, type ChaseState, PUG_EARS, type Wrinkle } from '../../src/core/wrinkles';

const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Chase => { const c = new Chase(seed); c.dispatch({ type: 'start', level }); return c; };
const put = (c: Chase, ...places: [number, number][]): void => { (c.state as ChaseState).wrinkles = places.map(([x, y], id): Wrinkle => ({ id: 100 + id, x, y, homeX: x, homeY: y, size: 1, gold: false, hidden: 0 })); };
const finger = (c: Chase, id: number, x: number, y: number, down = true): void => c.dispatch({ type: 'finger', id, x, y, down });
/** Strokes one wrinkle after the other behind the nearer ear, with a rest in between. */
function play(c: Chase, rest: number): number {
  const wait = (seconds: number): void => { for (let i = 0; i < seconds * 120; i++) c.tick(); };
  while (c.state.phase !== 'done') {
    if (c.state.phase === 'back') { wait(0.1); continue; }
    const w = c.state.wrinkles.find((e) => e.hidden <= 0);
    if (!w) { wait(0.1); continue; }
    const ear = PUG_EARS[w.x < 0 ? 0 : 1]!;
    const { x, y } = w;
    finger(c, 1, x, y);
    for (let i = 1; i <= 10; i++) { finger(c, 1, x + ((ear.x - x) * i) / 10, y + ((ear.y - y) * i) / 10); wait(0.05); }
    finger(c, 1, 0, 0, false);
    wait(rest);
  }
  return c.state.stars;
}

describe('wrinkle chase', () => {
  it('a stroke drives a wrinkle behind the ear, and another one turns up', () => {
    for (const steps of [1, 40]) {
      const c = begin();
      put(c, [100, 400]);
      finger(c, 1, 100, 400);
      for (let i = 1; i <= steps; i++) finger(c, 1, 100 + (300 * i) / steps, 400 - (50 * i) / steps);
      expect(c.state).toMatchObject({ points: 1, tucked: 1 });
      expect(c.state.wrinkles).toHaveLength(1);
      expect(c.state.wrinkles[0]!.hidden).toBeGreaterThan(0);
    }
  });
  it('pressed, it only pops up somewhere else and costs nothing', () => {
    const c = begin();
    put(c, [100, 400]);
    finger(c, 1, 105, 400); finger(c, 1, 108, 402); finger(c, 1, 108, 402, false);
    expect(c.drainEvents()).toEqual([{ type: 'hopped', x: 100, y: 400 }]);
    expect(c.state.points).toBe(0);
    expect(Math.hypot(c.state.wrinkles[0]!.x - 100, c.state.wrinkles[0]!.y - 400)).toBeGreaterThan(40);
  });
  it('two fingers push two wrinkles', () => {
    const c = begin();
    put(c, [-150, 500], [150, 500]);
    finger(c, 1, -150, 500); finger(c, 2, 150, 500);
    finger(c, 1, -210, 500); finger(c, 2, 210, 500);
    expect(c.state.wrinkles.map((w) => Math.round(w.x))).toEqual([-210, 210]);
  });
  it('two that meet become a big one that is worth more', () => {
    const c = begin();
    put(c, [0, 420], [150, 420]);
    finger(c, 1, 0, 420);
    for (let x = 10; x <= 400; x += 10) finger(c, 1, x, 420 - x / 6);
    expect(c.drainEvents().map((e) => e.type)).toEqual(['merged', 'tucked']);
    expect(c.state).toMatchObject({ points: 3, tucked: 2 });
    expect(c.state.wrinkles).toHaveLength(2);
  });
  it('let go, it slips back; at the rim it stays in the face', () => {
    const c = begin();
    put(c, [0, 500]);
    finger(c, 1, 0, 500); finger(c, 1, 0, 1200); finger(c, 1, 0, 1200, false);
    expect(c.state.wrinkles[0]!.y).toBeLessThanOrEqual(770.1);
    for (let i = 0; i < 1200; i++) c.tick();
    expect(Math.abs(c.state.wrinkles[0]!.y - 500)).toBeLessThan(2);
  });
  it.each(seeds)('always ends with a fair number of stars (seed %i)', (seed) => {
    const idle = begin(seed);
    const events: ChaseEvent[] = [];
    for (let i = 0; i < (CHASE_SECONDS + BACK_SECONDS) * 120 + 5; i++) { idle.tick(); events.push(...idle.drainEvents()); }
    expect(events).toEqual([{ type: 'called' }, { type: 'finished', stars: 1 }]);
    for (const level of ['easy', 'tricky'] as const) expect(play(begin(seed, level), 0.5)).toBe(3);
    expect(play(begin(seed), 3.2)).toBe(2);
  });
  it('a stroke straight outwards tucks it as well', () => {
    for (let y = 330; y <= 600; y += 30) for (const side of [-1, 1]) {
      const c = begin();
      put(c, [side * 120, y]);
      finger(c, 1, side * 120, y); finger(c, 1, side * 560, y);
      expect(c.state.tucked, `${y}`).toBe(1);
    }
  });
  it('is the same for the same seed and ignores nonsense', () => {
    const run = (): string => { const c = begin(7); play(c, 0.6); return JSON.stringify(c.state); };
    expect(run()).toBe(run());
    const c = begin(1);
    const before = JSON.stringify(c.state);
    finger(c, 1, NaN, 3); finger(c, 9, 0, 0, false);
    expect(JSON.stringify(c.state)).toBe(before);
  });
});
