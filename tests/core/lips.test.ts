import { describe, expect, it } from 'vitest';
import { LIP_ROUNDS, Lips, STROKE_SECONDS, type LipState, worth } from '../../src/core/lips';

const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Lips => { const l = new Lips(seed); l.dispatch({ type: 'start', level }); return l; };
const wait = (l: Lips, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) l.tick(); };
const pump = (l: Lips, n = 1): void => { for (let i = 0; i < n; i++) { l.dispatch({ type: 'pump' }); wait(l, STROKE_SECONDS + 0.02); } };
/** Goes on until the lips tremble. */
function careful(l: Lips, more = 0): number {
  while (l.state.phase !== 'done') { if (l.state.phase !== 'play') { wait(l, 0.1); continue; } if (Lips.trembles(l.state) && l.state.strokes >= l.state.warnFrom + more) l.dispatch({ type: 'stop' }); else pump(l); }
  return l.state.stars;
}
describe('inflatable lips', () => {
  it('stopping in time keeps what the strokes are worth', () => {
    const l = begin(); (l.state as LipState).limit = 6;
    pump(l, 3);
    l.dispatch({ type: 'stop' });
    expect(l.state).toMatchObject({ points: 6, results: [6], phase: 'banked' });
    expect(worth(4) - worth(3)).toBeGreaterThan(worth(3) - worth(2));
  });
  it('one stroke too many costs this round only, and the next one begins', () => {
    const l = begin(); (l.state as LipState).limit = 3;
    pump(l, 2); l.dispatch({ type: 'stop' }); wait(l, 1.5);
    (l.state as LipState).limit = 2;
    l.drainEvents();
    pump(l, 3);
    expect(l.state).toMatchObject({ points: 3, results: [3, 0], phase: 'flying' });
    expect(l.drainEvents().at(-1)).toEqual({ type: 'flown', lost: 3 });
    wait(l, 2.3);
    expect(l.state).toMatchObject({ phase: 'play', round: 3, strokes: 0 });
  });
  it.each(seeds)('the limit changes from round to round and is always announced (seed %i)', (seed) => {
    for (const level of ['easy', 'tricky'] as const) {
      const l = begin(seed, level);
      const limits: number[] = [];
      while (l.state.phase !== 'done') {
        if (l.state.phase !== 'play') { wait(l, 0.2); continue; }
        const { limit } = l.state;
        limits.push(limit);
        while (l.state.phase === 'play') { if (l.state.strokes >= limit - 1 && l.state.strokes) expect(Lips.trembles(l.state)).toBe(true); if (l.state.strokes < limit - 3) expect(Lips.trembles(l.state)).toBe(false); pump(l); }
      }
      expect(limits).toHaveLength(LIP_ROUNDS);
      expect(new Set(limits).size).toBe(LIP_ROUNDS);
      expect(l.state).toMatchObject({ points: 0, stars: 1, strokes: 0 });
      expect(careful(begin(seed, level))).toBeGreaterThanOrEqual(2);
    }
  });
  it('courage pays: stopping at once is worth two stars or three, one more stroke mostly three, and going on ends in a flight', () => {
    for (const level of ['easy', 'tricky'] as const) {
      const [shy, bold] = [0, 1].map((more) => seeds.filter((seed) => careful(begin(seed, level), more) === 3).length) as [number, number];
      expect(shy).toBeLessThan(28);
      expect(bold).toBeGreaterThan(shy);
      expect(seeds.some((seed) => { const l = begin(seed, level); careful(l, 2); return l.state.results.includes(0); })).toBe(true);
    }
  });
  it('the same number of strokes every time is not enough for three stars', () => {
    for (const seed of seeds) { const l = begin(seed); while (l.state.phase !== 'done') { if (l.state.phase !== 'play') wait(l, 0.2); else if (l.state.strokes >= 3) l.dispatch({ type: 'stop' }); else pump(l); } expect(l.state.stars).toBeLessThan(3); }
  });
  it('a round without a stroke is a nap, not a success', () => { const l = begin(); wait(l, 9.1); expect(l.drainEvents().at(-1)).toEqual({ type: 'slept' }); expect(l.state.results).toEqual([-1]); });
  it('ends by itself with a star', () => { const l = begin(); wait(l, 60); expect(l.state).toMatchObject({ phase: 'done', stars: 1, points: 0 }); });
});
