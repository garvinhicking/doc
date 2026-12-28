import { describe, expect, it } from 'vitest';
import { HUNT_SECONDS, Hunt, type HuntEvent, LENS_REACH, LOOK_SECONDS, PER_ROOM, ROOM } from '../../src/core/hunt';

const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Hunt => { const h = new Hunt(seed); h.dispatch({ type: 'start', level }); return h; };
const run = (h: Hunt, seconds: number): HuntEvent[] => { for (let i = 0; i < seconds * 120; i++) h.tick(); return h.drainEvents(); };
const rest = (h: Hunt, x: number, y: number, seconds: number): HuntEvent[] => { h.dispatch({ type: 'lens', x, y, down: true }); return run(h, seconds); };
/** Looks at one thing after the other, for so many seconds each, like somebody who does not know. */
export function search(h: Hunt, each: number): number {
  for (let i = 0; h.state.phase === 'play'; i++) { const { items } = h.state; const item = items[(i * 7) % items.length]!; rest(h, item.x, item.y, each); }
  return h.state.points;
}

describe('hunt for glasses', () => {
  it.each(seeds)('every room hides three, away from the lens and within reach (seed %i)', (seed) => {
    const h = begin(seed);
    for (let room = 1; room <= 4; room++) {
      expect(h.state.room).toBe(room);
      const hidden = h.state.items.filter((i) => i.glasses);
      expect(hidden).toHaveLength(PER_ROOM);
      expect(hidden.some((i) => i.x < 0) && hidden.some((i) => i.x >= 0)).toBe(true);
      for (const item of h.state.items) {
        expect(item.x).toBeGreaterThan(ROOM.left);
        expect(item.x).toBeLessThan(ROOM.right);
        // Things never share a place under the lens.
        for (const other of h.state.items) if (other !== item) expect(Math.hypot(item.x - other.x, item.y - other.y)).toBeGreaterThan(LENS_REACH * 1.7);
      }
      for (const item of hidden) rest(h, item.x, item.y, LOOK_SECONDS + 0.05);
      expect(h.state.points).toBe(room * PER_ROOM);
      run(h, 1);
    }
  });
  it('resting finds, wiping does not', () => {
    const h = begin();
    const item = h.state.items.find((i) => i.glasses)!;
    for (let x = item.x - 120; x < item.x + 120; x += 10) { h.dispatch({ type: 'lens', x, y: item.y, down: true }); h.tick(); }
    expect(h.state.points).toBe(0);
    expect(rest(h, item.x + 20, item.y - 20, LOOK_SECONDS + 0.05)).toContainEqual({ type: 'found', index: h.state.items.indexOf(item), left: 2 });
    // Once is enough.
    expect(rest(h, item.x, item.y, 1).filter((e) => e.type === 'found')).toEqual([]);
  });
  it('without a finger the lens finds nothing', () => {
    const h = begin();
    const item = h.state.items.find((i) => i.glasses)!;
    h.dispatch({ type: 'lens', x: item.x, y: item.y, down: false });
    run(h, 2);
    expect(h.state.points).toBe(0);
  });
  it('the customer bumps into walls and stays in the room', () => {
    const h = begin();
    expect(run(h, 20).filter((e) => e.type === 'bumped').length).toBeGreaterThan(1);
    expect(Math.abs(h.state.walker.x)).toBeLessThanOrEqual(ROOM.right);
  });
  it.each(seeds)('ends with one star for nothing, and with more for searching (seed %i)', (seed) => {
    expect(run(begin(seed), HUNT_SECONDS + 0.1).at(-1)).toEqual({ type: 'finished', stars: 1 });
    const h = begin(seed);
    search(h, 0.75);
    expect(h.state.stars).toBeGreaterThanOrEqual(2);
  });
  it('is the same for the same seed and ignores nonsense', () => {
    const play = (): string => { const h = begin(4); search(h, 0.6); return JSON.stringify(h.state); };
    expect(play()).toBe(play());
    const h = begin(1);
    const before = JSON.stringify(h.state);
    h.dispatch({ type: 'lens', x: NaN, y: 1, down: true });
    h.dispatch({ type: 'start', level: 'tricky' });
    expect(JSON.stringify(h.state)).toBe(before);
  });
});
