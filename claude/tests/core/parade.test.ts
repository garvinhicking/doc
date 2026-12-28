import { describe, expect, it } from 'vitest';
import { PARADE_COLS, PARADE_ROWS, PARADE_SECONDS, Parade, type ParadeEvent, type ParadeState, RIPE, STREAK } from '../../src/core/parade';

const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Parade => { const p = new Parade(seed); p.dispatch({ type: 'start', level }); return p; };
const set = (p: Parade, index: number, size: number, kind: 'plain' | 'gold' | 'beetle' = 'plain'): void => { (p.state as ParadeState).bubbles[index] = { size, speed: 0.1, kind }; };
/** Pops one ripe bubble every so often. */
function play(p: Parade, every: number): number {
  for (let i = 0; i < (PARADE_SECONDS + 0.5) * 120; i++) {
    if (i % Math.round(every * 120) === 0) { const index = p.state.bubbles.findIndex((b) => b.size > RIPE && b.kind !== 'beetle'); if (index >= 0) p.dispatch({ type: 'tap', index }); }
    p.tick();
  }
  return p.state.stars;
}

describe('popping parade', () => {
  it('ripe ones pop for a point, golden ones for three', () => {
    const p = begin();
    set(p, 3, RIPE + 0.1); set(p, 4, 0.9, 'gold');
    p.dispatch({ type: 'tap', index: 3 });
    p.dispatch({ type: 'tap', index: 4 });
    expect(p.state.points).toBe(4);
    expect(p.drainEvents().map((e) => e.type)).toEqual(['popped', 'popped']);
    expect(p.state.bubbles[3]!.size).toBeLessThan(0);
  });
  it('small ones only squeak, stay, and end the streak', () => {
    const p = begin();
    set(p, 0, 0.8); set(p, 1, 0.3);
    p.dispatch({ type: 'tap', index: 0 });
    p.dispatch({ type: 'tap', index: 1 });
    expect(p.state).toMatchObject({ points: 1, streak: 0, best: 1 });
    expect(p.state.bubbles[1]!.size).toBe(0.3);
  });
  it('a streak gets a bonus', () => {
    const p = begin();
    for (let i = 0; i < STREAK; i++) { set(p, i, 0.8); p.dispatch({ type: 'tap', index: i }); }
    expect(p.state.points).toBe(STREAK + 2);
  });
  it('the beetle flies away and costs nothing', () => {
    const p = begin();
    set(p, 0, 0.8); set(p, 1, 0.8, 'beetle');
    p.dispatch({ type: 'tap', index: 0 });
    p.dispatch({ type: 'tap', index: 1 });
    expect(p.state).toMatchObject({ points: 1, streak: 1 });
    expect(p.drainEvents().at(-1)).toEqual({ type: 'flew', index: 1 });
  });
  it.each(seeds)('always has something to pop and ends with a fair number of stars (seed %i)', (seed) => {
    const idle = begin(seed);
    const events: ParadeEvent[] = [];
    let [hungry, longest] = [0, 0];
    for (let i = 0; i < PARADE_SECONDS * 120 + 5; i++) {
      idle.tick();
      events.push(...idle.drainEvents());
      hungry = idle.state.bubbles.some((b) => b.size > RIPE && b.kind !== 'beetle') ? 0 : hungry + 1;
      longest = Math.max(longest, hungry);
    }
    expect(longest / 120).toBeLessThan(3);
    expect(events.at(-1)).toEqual({ type: 'finished', stars: 1 });
    for (const level of ['easy', 'tricky'] as const) expect(play(begin(seed, level), 0.45)).toBe(3);
    expect(play(begin(seed), 1.4)).toBe(2);
  });
  it('is the same for the same seed and ignores nonsense', () => {
    const run = (): string => { const p = begin(7); play(p, 0.7); return JSON.stringify(p.state); };
    expect(run()).toBe(run());
    const p = begin(1);
    const before = JSON.stringify(p.state);
    for (const index of [-1, 999, 0.5, NaN]) p.dispatch({ type: 'tap', index });
    expect(JSON.stringify(p.state)).toBe(before);
    expect(p.state.bubbles).toHaveLength(PARADE_COLS * PARADE_ROWS);
  });
});
