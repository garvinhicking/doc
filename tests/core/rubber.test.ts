import { describe, expect, it } from 'vitest';
import { HANDLES, type Handle, PEGS, REST, RUBBER_SECONDS, Rubber, type RubberState, SHAPES, STRETCH, goalOf } from '../../src/core/rubber';

const seeds = Array.from({ length: 25 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Rubber => { const r = new Rubber(seed); r.dispatch({ type: 'start', level }); return r; };
const wait = (r: Rubber, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) r.tick(); };
const finger = (r: Rubber, id: number, x: number, y: number, down = true): void => r.dispatch({ type: 'finger', id, x, y, down });
const at = (r: Rubber, h: Handle): number => Math.hypot(r.state.handles[h].x - REST[h].x, r.state.handles[h].y - REST[h].y);
function pull(r: Rubber, h: Handle, hold: number, keep = false): void {
  const { x, y } = r.state.handles[h];
  const goal = goalOf(r.state.shape, h);
  finger(r, 1, x, y);
  for (let i = 1; i <= 8; i++) { finger(r, 1, x + ((goal.x - x) * i) / 8, y + ((goal.y - y) * i) / 8); wait(r, 0.03); }
  wait(r, hold);
  if (!keep) finger(r, 1, 0, 0, false);
}
/** One finger: pegs on everything but the last handle, which is held. */
function solve(r: Rubber, think: number): void {
  const { points } = r.state;
  const wanted = Object.keys(SHAPES[r.state.shape]!) as Handle[];
  wanted.forEach((h, i) => { if (r.state.points > points || r.state.phase !== 'play') return; wait(r, think); pull(r, h, i === wanted.length - 1 ? 0.8 : 0.5, i === wanted.length - 1); });
  finger(r, 1, 0, 0, false);
}
describe('rubber face', () => {
  it('let go, it springs back', () => {
    const r = begin();
    finger(r, 1, 0, 680); finger(r, 1, 0, 780); wait(r, 0.1);
    expect(at(r, 'chin')).toBeCloseTo(100);
    finger(r, 1, 0, 780, false); wait(r, 2);
    expect(at(r, 'chin')).toBeLessThan(2);
  });
  it('kept still for a moment it is pegged and stays; a tap takes the peg off', () => {
    const r = begin();
    finger(r, 1, 0, 680); finger(r, 1, 0, 780); wait(r, 0.6); finger(r, 1, 0, 780, false); wait(r, 2);
    expect(r.state.pegs).toEqual(['chin']);
    expect(at(r, 'chin')).toBeCloseTo(100);
    finger(r, 1, 0, 780); wait(r, 0.1); finger(r, 1, 0, 780, false); wait(r, 2);
    expect(r.state.pegs).toEqual([]);
    expect(at(r, 'chin')).toBeLessThan(2);
  });
  it('trembling and rolling off do not stop a peg', () => {
    const r = begin();
    finger(r, 1, 0, 680); finger(r, 1, 0, 780);
    for (let i = 0; i < 12; i++) { finger(r, 1, (i % 2) * 14, 780 + (i % 3) * 5); wait(r, 0.05); }
    expect(r.state.pegs).toEqual(['chin']);
    finger(r, 1, 18, 796); finger(r, 1, 0, 0, false); wait(r, 1);
    expect(r.state.pegs).toEqual(['chin']);
    expect(at(r, 'chin')).toBeGreaterThan(80);
  });
  it('there are fewer pegs than handles', () => {
    expect(PEGS).toBeLessThan(HANDLES.length);
    const r = begin();
    (r.state as RubberState).shape = 'star';
    for (const h of ['top', 'earLeft', 'earRight', 'chin'] as const) { finger(r, 1, REST[h].x, REST[h].y); finger(r, 1, REST[h].x * 1.4, REST[h].y + (h === 'top' ? -60 : 60)); wait(r, 0.6); finger(r, 1, 0, 0, false); }
    expect(r.state.pegs).toHaveLength(PEGS);
    expect(r.drainEvents().some((e) => e.type === 'noPegs')).toBe(true);
  });
  it('two fingers pull two handles', () => {
    const r = begin();
    finger(r, 1, -215, 450); finger(r, 2, 215, 450); finger(r, 1, -300, 450); finger(r, 2, 300, 450); wait(r, 0.05);
    expect([at(r, 'earLeft'), at(r, 'earRight')].map(Math.round)).toEqual([85, 85]);
  });
  it.each(Object.keys(SHAPES))('the shape %s is done with one finger and never by itself', (shape) => {
    for (const level of ['easy', 'tricky'] as const) {
      const r = begin(3, level);
      (r.state as RubberState).shape = shape;
      wait(r, 1);
      expect(r.state.points).toBe(0);
      solve(r, 0.1);
      expect(r.state.points).toBe(1);
      for (const [dx, dy] of Object.values(SHAPES[shape]!) as [number, number][]) expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(STRETCH);
    }
  });
  it.each(seeds)('is fair: three stars for a child that keeps going, one for nobody (seed %i)', (seed) => {
    for (const level of ['easy', 'tricky'] as const) { const r = begin(seed, level); while (r.state.phase === 'play') { wait(r, 0.9); solve(r, level === 'easy' ? 0.7 : 0.4); } expect(r.state.stars).toBe(3); }
    const idle = begin(seed);
    wait(idle, RUBBER_SECONDS + 2);
    expect(idle.state).toMatchObject({ phase: 'done', stars: 1, points: 0 });
    for (const h of HANDLES) expect(at(idle, h)).toBe(0);
  });
  it('afterwards the face is what it was', () => {
    const r = begin();
    finger(r, 1, 0, 680); finger(r, 1, 0, 780); wait(r, 0.6);
    (r.state as RubberState).since -= RUBBER_SECONDS;
    wait(r, 3);
    for (const h of HANDLES) expect(at(r, h)).toBeLessThan(1);
  });
});
