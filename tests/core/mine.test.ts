import { describe, expect, it } from 'vitest';
import { BLOW_SECONDS, BONUS, CART, COLS, type Cell, FINALE_SECONDS, GOALS, MINE_SECONDS, Mine, type MineEvent, POCKETS, ROWS, type Spot, WARN_SECONDS, cellAt, nextDig, route } from '../../src/core/mine';

const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const begin = (seed: number, level: 'easy' | 'tricky' = 'easy'): Mine => { const m = new Mine(seed); m.dispatch({ type: 'start', level }); return m; };
const run = (m: Mine, seconds: number, act?: () => void): MineEvent[] => {
  const events: MineEvent[] = [];
  for (let i = 0; i < seconds * 120; i++) { if (i % 30 === 0) act?.(); m.tick(); events.push(...m.drainEvents()); }
  return events;
};
const all = Array.from({ length: COLS * ROWS }, (_, i): Spot => ({ col: i % COLS, row: Math.floor(i / COLS) }));
const TOTAL = MINE_SECONDS + FINALE_SECONDS + 1;

describe('booger mine', () => {
  it.each(seeds)('every place can be reached and a hair is near enough when it tickles (seed %i)', (seed) => {
    const { cells, boogers } = begin(seed).state;
    expect(cells.filter((c) => c === 'hair').length).toBe(6);
    expect(boogers.filter(Boolean).length).toBe(13);
    const shelters = [...all.filter((_, i) => cells[i] === 'hair'), { ...CART }];
    const cost = (way: Spot[]): number => way.reduce((sum, p) => sum + 0.17 + ({ air: 0, hair: 0, snot: 0.24, crust: 0.6 } as Record<Cell, number>)[cells[cellAt(p.col, p.row)]!], 0);
    for (const from of all) {
      const way = route(cells, CART, from);
      if (from.col !== CART.col || from.row !== CART.row) expect(way.at(-1)).toEqual(from);
      expect(Math.min(...shelters.map((to) => cost(route(cells, from, to))))).toBeLessThan(WARN_SECONDS);
    }
  });
  it('digs its way to the place that was tapped', () => {
    const m = begin(1);
    m.dispatch({ type: 'go', col: 0, row: 4 });
    const events = run(m, 5);
    expect(m.state.miner).toMatchObject({ col: 0, row: 4, x: 0, y: 4 });
    expect(events.some((e) => e.type === 'dug')).toBe(true);
    expect(m.state.cells[cellAt(0, 4)]).not.toBe('snot');
  });
  it('changes its mind on the way without jumping', () => {
    const m = begin(2);
    m.dispatch({ type: 'go', col: 0, row: 6 });
    let last = { ...m.state.miner };
    for (let i = 0; i < 600; i++) {
      if (i % 37 === 0) m.dispatch({ type: 'go', col: (i * 7) % COLS, row: (i * 3) % ROWS });
      m.tick();
      expect(Math.hypot(m.state.miner.x - last.x, m.state.miner.y - last.y)).toBeLessThan(0.11);
      last = { ...m.state.miner };
    }
  });
  it('carries four, leaves the fifth and unloads at the cart', () => {
    const m = begin(3);
    Object.assign(m.state, { sneeze: { at: 999, state: 'calm' }, boogers: all.map((p) => (p.row === 5 && p.col < 5 ? 2 : 0)) });
    m.dispatch({ type: 'go', col: 4, row: 5 });
    run(m, 1);
    m.dispatch({ type: 'go', col: 0, row: 5 });
    const events = run(m, 3);
    expect(m.state.miner.bag).toHaveLength(POCKETS);
    expect(events.some((e) => e.type === 'full')).toBe(true);
    expect(m.state.boogers[cellAt(0, 5)]).toBe(2);
    m.dispatch({ type: 'go', ...CART });
    expect(run(m, 3)).toContainEqual({ type: 'unloaded', count: 4, points: 8 });
    expect(m.state).toMatchObject({ points: 8, miner: { bag: [] } });
  });
  it('a sneeze is announced in time; a hair protects, the open does not', () => {
    for (const safe of [true, false]) {
      const m = begin(4);
      const hair = all.find((_, i) => m.state.cells[i] === 'hair')!;
      const open = all.find((p, i) => m.state.cells[i] !== 'hair' && p.row === 1)!;
      const to = safe ? hair : open;
      Object.assign(m.state.miner, { ...to, x: to.col, y: to.row, bag: [1, 2, 3] });
      const events: [number, MineEvent][] = [];
      for (let i = 0; i < 18 * 120; i++) { m.tick(); for (const e of m.drainEvents()) events.push([m.state.time, e]); if (events.some(([, e]) => e.type === 'sneezed')) break; }
      const [warned, sneezed] = ['warned', 'sneezed'].map((type) => events.find(([, e]) => e.type === type)!);
      expect(sneezed![0] - warned![0]).toBeGreaterThanOrEqual(2.5);
      expect(sneezed![1]).toEqual({ type: 'sneezed', safe, lost: safe ? 0 : 3, bonus: safe ? BONUS : 0 });
      expect(m.state.miner.bag).toEqual(safe ? [1, 2, 3] : []);
      expect(m.state.points).toBe(safe ? 3 : 0);
      expect({ col: m.state.miner.col, row: m.state.miner.row }).toEqual(safe ? hair : { ...CART });
      run(m, BLOW_SECONDS + 0.1);
      expect(m.state.sneeze.state).toBe('calm');
    }
  });
  it.each(seeds)('ends with one star without doing anything and with three when played well (seed %i)', (seed) => {
    const lazy = begin(seed);
    expect(run(lazy, TOTAL).at(-1)).toEqual({ type: 'finished', stars: 1 });
    for (const level of ['easy', 'tricky'] as const) {
      const busy = begin(seed, level);
      run(busy, TOTAL, () => { const to = nextDig(busy.state); if (to) busy.dispatch({ type: 'go', ...to }); });
      expect(busy.state).toMatchObject({ phase: 'done', stars: 3 });
      expect(busy.state.time).toBeGreaterThan(55);
      expect(busy.state.time).toBeLessThan(75);
    }
  });
  it('a dawdler who only taps now and then gets two stars', () => {
    const stars = seeds.map((seed) => { const m = begin(seed); let n = 0; run(m, TOTAL, () => { if (n++ % 14 === 0) { const to = nextDig(m.state); if (to) m.dispatch({ type: 'go', ...to }); } }); return [m.state.stars, m.state.points]; });
    const mean = stars.reduce((a, [s]) => a + s!, 0) / stars.length;
    expect(mean, JSON.stringify(stars)).toBeGreaterThan(1.4);
    expect(mean).toBeLessThan(2.7);
    expect(GOALS.easy[0]).toBeLessThan(GOALS.tricky[0]);
  });
  it('listening to the warning pays, even for those who forget the cart', () => {
    const play = (seed: number, careful: boolean): number => {
      const m = begin(seed);
      run(m, TOTAL, () => {
        if (m.state.sneeze.state === 'warn' && !careful) return;
        const to = m.state.miner.bag.length >= POCKETS && m.state.sneeze.state !== 'warn' ? null : nextDig(m.state);
        if (to) m.dispatch({ type: 'go', ...to });
      });
      return m.state.points;
    };
    const mean = (careful: boolean): number => seeds.reduce((sum, seed) => sum + play(seed, careful), 0) / seeds.length;
    expect(mean(true)).toBeGreaterThan(mean(false) + 3);
  });
  it('is the same for the same seed, and ignores nonsense', () => {
    const play = (): string => { const m = begin(8); run(m, 20, () => m.dispatch({ type: 'go', ...nextDig(m.state)! })); return JSON.stringify(m.state); };
    expect(play()).toBe(play());
    const m = begin(1);
    const before = JSON.stringify(m.state);
    for (const [col, row] of [[-1, 0], [99, 0], [0.5, 1], [NaN, 2]] as const) m.dispatch({ type: 'go', col, row });
    m.dispatch({ type: 'start', level: 'tricky' });
    expect(JSON.stringify(m.state)).toBe(before);
  });
});
