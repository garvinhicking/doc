import { describe, expect, it } from 'vitest';
import { BOTTLES, CELL, DISH, FEWEST, GROUPS, GROUP_TILES, LAB_GAMES, Lab, type LabGame, NET, bunch, hueOf, sticks } from '../../src/core/lab';
import { Turns } from '../../src/core/finales';
import { STEP } from '../../src/core/stepper';

const wait = (l: Lab, seconds: number): void => { for (let i = Math.round(seconds / STEP); i > 0; i--) l.tick(); };
const begin = (kind: LabGame, seed = 1, level: 'easy' | 'tricky' = 'easy'): Lab => { const l = new Lab(seed, kind); l.dispatch({ type: 'start', level }); return l; };
const tap = (l: Lab, p: { x: number; y: number }): void => { l.dispatch({ type: 'touch', x: p.x, y: p.y }); l.tick(); l.dispatch({ type: 'lift' }); l.tick(); };
/** Does what the question mark says. */
function solve(l: Lab, limit = 120): number {
  let t = 0;
  for (; t < limit && l.state.phase !== 'done'; t += STEP) {
    const hint = l.next();
    if (!hint) l.dispatch({ type: 'lift' });
    else if (hint.hold) l.dispatch({ type: 'touch', x: hint.x, y: hint.y });
    else { tap(l, hint); wait(l, 0.15); t += 0.15; }
    l.tick();
  }
  return t;
}

describe.each(LAB_GAMES)('laboratory: %s', (kind) => {
  it.each(['easy', 'tricky'] as const)('is solved by following the help, with three stars (%s)', (level) => {
    for (let seed = 0; seed < 25; seed++) {
      const l = begin(kind, seed, level);
      const seconds = solve(l);
      expect([l.state.phase, l.state.points, l.state.stars], `seed ${seed}`).toEqual(['done', l.state.goal, 3]);
      expect(seconds).toBeLessThan(75);
    }
  });
  it('wild tapping does no harm, and it can be finished afterwards with one star at least', () => {
    for (let seed = 1; seed < 9; seed++) {
      const l = begin(kind, seed, 'tricky');
      let x = seed * 77;
      let points = 0;
      for (let i = 0; i < 500 && l.state.phase === 'play'; i++) {
        x = (x * 16807) % 2147483647;
        tap(l, { x: (x % 1000) - 500, y: 200 + ((x >> 8) % 640) });
        expect(l.state.points).toBeGreaterThanOrEqual(points);
        ({ points } = l.state);
      }
      solve(l);
      expect(l.state.phase).toBe('done');
      expect(l.state.stars).toBeGreaterThanOrEqual(1);
    }
  });
  it('does nothing by itself', () => { const l = begin(kind); wait(l, 20); expect([l.state.phase, l.state.points]).toEqual(['play', 0]); });
});

describe('counting', () => {
  it('has far more red cells than white ones, all in the dish, however long they drift', () => {
    for (let seed = 0; seed < 20; seed++) {
      const l = begin('count', seed, 'tricky');
      wait(l, 30);
      const g = l.state.game;
      if (g.kind !== 'count') throw new Error();
      const n = (sort: string): number => g.cells.filter((c) => c.sort === sort).length;
      expect(n('red')).toBeGreaterThan(n('white') * 2);
      for (const c of g.cells) expect(Math.hypot(c.x - DISH.x, c.y - DISH.y)).toBeLessThan(DISH.r - CELL + 6);
    }
  });
  it('first all white ones, then the platelets; a red one only giggles', () => {
    const l = begin('count', 4);
    const g = l.state.game;
    if (g.kind !== 'count') throw new Error();
    const alone = g.cells.find((c) => c.sort === 'red' && g.cells.every((o) => o.sort !== 'white' || Math.hypot(o.x - c.x, o.y - c.y) > 70))!;
    tap(l, alone);
    expect([l.state.points, l.state.slips]).toEqual([0, 1]);
    while (g.sort === 'white') tap(l, l.next()!);
    expect(g.cells.filter((c) => c.sort === 'white').every((c) => c.done)).toBe(true);
    expect(g.cells.filter((c) => c.sort === 'plate').some((c) => c.done)).toBe(false);
  });
});
describe('mixing', () => {
  it('pours while the finger stays, and never runs over', () => {
    const l = begin('stain');
    l.dispatch({ type: 'touch', ...BOTTLES.blue });
    wait(l, 9);
    const g = l.state.game;
    if (g.kind !== 'stain') throw new Error();
    expect(g.blue + g.pink).toBeLessThanOrEqual(1 + 1e-9);
    expect(hueOf(g)).toBe(0);
    l.dispatch({ type: 'lift' });
    l.dispatch({ type: 'touch', ...BOTTLES.pink });
    wait(l, 0.5);
    expect(hueOf(g)).toBeGreaterThan(0.1);
  });
  it('says so if the colour is right but there is too little of it', () => {
    const l = begin('stain', 2);
    const g = l.state.game;
    if (g.kind !== 'stain') throw new Error();
    const pour = (what: 'blue' | 'pink', seconds: number): void => { l.dispatch({ type: 'touch', ...BOTTLES[what] }); wait(l, seconds); l.dispatch({ type: 'lift' }); };
    pour('blue', 1 - g.target); l.drainEvents(); pour('pink', g.target * 0.6);
    pour('pink', g.target * 0.4);
    const told = l.drainEvents().map((e) => e.type);
    expect(told.some((t) => t === 'little' || t === 'right')).toBe(true);
    expect(g.stage === 'swirl').toBe(told.includes('right'));
  });
  it('is swirled only once the colour is right', () => {
    const l = begin('stain', 5);
    tap(l, { x: 0, y: 400 });
    const g = (): { stage?: string } => l.state.game as { stage?: string };
    expect(g().stage).toBe('mix');
    for (let i = 0; i < 4000 && g().stage === 'mix'; i++) { const h = l.next(); if (h) l.dispatch({ type: 'touch', x: h.x, y: h.y }); else l.dispatch({ type: 'lift' }); l.tick(); }
    expect(g().stage).toBe('swirl');
    expect(l.state.points).toBe(0);
  });
});
describe('blood groups', () => {
  it('stick exactly where they should', () => expect(GROUPS.map((g) => [g, sticks(g, 0), sticks(g, 1)])).toEqual([['A', true, false], ['B', false, true], ['AB', true, true], ['0', false, false]]));
  it('all turn up, and nothing sticking is an answer as well', () => {
    const met = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const l = begin('clump', seed);
      const g = l.state.game;
      if (g.kind !== 'clump') throw new Error();
      met.add(g.group);
      while (g.fields.some((f) => f.result === 'open')) { tap(l, l.next()!); wait(l, 0.05); }
      expect(g.fields.map((f) => f.result)).toEqual([0, 1].map((f) => (sticks(g.group, f) ? 'clump' : 'clear')));
      expect(l.state.slips).toBe(0);
    }
    expect([...met].sort()).toEqual([...GROUPS].sort());
  });
});
describe('answers', () => {
  it('wait until both dishes are tried; a wrong one only counts as a slip', () => {
    const l = begin('clump', 3);
    const g = l.state.game;
    if (g.kind !== 'clump') throw new Error();
    const right = GROUPS.indexOf(g.group);
    tap(l, GROUP_TILES[right]!);
    expect([l.drainEvents().map((e) => e.type), l.state.points]).toEqual([['early'], 0]);
    while (g.fields.some((f) => f.result === 'open')) tap(l, l.next()!);
    tap(l, GROUP_TILES[(right + 1) % 4]!);
    expect([l.state.points, l.state.slips]).toEqual([0, 1]);
    tap(l, GROUP_TILES[right]!);
    expect([l.state.points, l.state.slips]).toEqual([1, 1]);
  });
});
describe('the net', () => {
  it('finds bunches and only takes three or more', () => {
    const grid = Array.from({ length: NET.cols * NET.rows }, (_, i) => (i % 2) + (Math.floor(i / NET.cols) % 2 ? 2 : 0));
    for (const i of [0, 1, NET.cols]) grid[i] = 9;
    expect(bunch(grid, 0).sort((a, b) => a - b)).toEqual([0, 1, NET.cols]);
    expect(bunch(grid, 5)).toEqual([5]);
    expect(FEWEST).toBe(3);
  });
  it('is always full, and there is always something to knot, if need be after a shake', () => {
    let shuffled = 0;
    for (let seed = 0; seed < 60; seed++) {
      const l = begin('net', seed, 'tricky');
      while (l.state.phase === 'play') {
        const g = l.state.game;
        if (g.kind !== 'net') throw new Error();
        expect(g.grid).toHaveLength(NET.cols * NET.rows);
        expect(g.grid.every((v) => v >= 0 && v < 5)).toBe(true);
        for (const e of l.drainEvents()) if (e.type === 'shuffled') shuffled++;
        const at = l.next();
        if (at) tap(l, at); else wait(l, 0.2);
      }
    }
    expect(shuffled).toBeGreaterThan(0);
  });
});
describe('the turns', () => {
  it('bring all five before one comes back, whatever happens in between, and begin with the count', () => {
    for (let seed = 0; seed < 30; seed++) {
      const turns = new Turns(LAB_GAMES.length);
      const met = Array.from({ length: 10 }, (_, i) => turns.next(seed + i * 100));
      expect(met[0]).toBe(0);
      expect(new Set(met.slice(0, 5)).size).toBe(5);
      expect(new Set(met.slice(5)).size).toBe(5);
      expect(met[5]).not.toBe(met[4]);
    }
  });
});
describe('the safari', () => {
  it('has round ones giggle when somebody stays on them', () => {
    const l = begin('safari', 3);
    const g = l.state.game;
    if (g.kind !== 'safari') throw new Error();
    const alone = g.cells.find((c) => c.sort === 'red' && g.cells.every((o) => o.sort === 'red' || Math.hypot(o.x - c.x, o.y - c.y) > 120))!;
    for (let i = 0; i < 180; i++) { l.dispatch({ type: 'touch', x: alone.x, y: alone.y }); l.tick(); }
    expect([l.state.slips, l.state.points]).toEqual([1, 0]);
  });
  it('takes a picture only when the finder rests on something special', () => {
    const l = begin('safari', 3);
    const g = l.state.game;
    if (g.kind !== 'safari') throw new Error();
    const c = g.cells.find((e) => e.sort !== 'red')!;
    l.dispatch({ type: 'touch', x: c.x, y: c.y });
    wait(l, 0.2);
    expect(l.state.points).toBe(0);
    wait(l, 0.4);
    expect([l.state.points, c.done]).toEqual([1, true]);
    // It stays where it is; nobody is sorted out.
    expect(g.cells).toContain(c);
  });
});
