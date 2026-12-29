import { describe, expect, it } from 'vitest';
import { BOTTLES, CELL, CUPS, DISH, FEWEST, FILTER_TILES, type FilterGame, type Hole, MESH_Y, type SwimGame, type Swimmer, WHEEL, blocking, cupFor, GROUPS, GROUP_TILES, LAB_GAMES, Lab, type LabGame, NET, bunch, hueOf, sticks } from '../../src/core/lab';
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
describe('the filter', () => {
  const game = (l: Lab): FilterGame => l.state.game as FilterGame;
  const choose = (l: Lab, hole: Hole): void => tap(l, FILTER_TILES[game(l).order.indexOf(hole)]!);
  it('the wrong holes tell what goes wrong, and one may choose again', () => {
    const l = begin('filter', 2);
    choose(l, 'tiny');
    choose(l, 'huge');
    expect(l.drainEvents()).toEqual([{ type: 'leaks', hole: 'tiny' }, { type: 'leaks', hole: 'huge' }]);
    expect([game(l).stage, l.state.slips]).toEqual(['choose', 2]);
    choose(l, 'right');
    expect(game(l).stage).toBe('pump');
  });
  it('a lump stops the pump until it is tapped away', () => {
    const l = begin('filter', 3);
    choose(l, 'right');
    const turn = (n: number): void => { for (let i = 0; i < n; i++) { const a = i * 0.3; l.dispatch({ type: 'touch', x: WHEEL.x + Math.cos(a) * 100, y: WHEEL.y + Math.sin(a) * 100 }); l.tick(); } l.dispatch({ type: 'lift' }); };
    turn(400);
    const at = game(l).flow;
    expect([at, blocking(game(l))]).toEqual([game(l).lumps[0]!.at, 0]);
    turn(100);
    expect(game(l).flow).toBe(at);
    l.drainEvents();
    for (let i = 0; i < 2; i++) tap(l, { x: game(l).lumps[0]!.x, y: MESH_Y });
    // The first one only makes it wobble.
    expect(l.drainEvents().map((e) => e.type === 'hit' && e.n)).toEqual([0, 1]);
    turn(20);
    expect(game(l).flow).toBeGreaterThan(at);
  });
});
describe('the swimmers', () => {
  const game = (l: Lab): SwimGame => l.state.game as SwimGame;
  const carry = (l: Lab, i: number, to: { x: number; y: number }): void => { const { x, y } = game(l).swimmers[i]!; l.dispatch({ type: 'touch', x, y }); expect(game(l).held).toBe(i); l.dispatch({ type: 'touch', ...to }); l.dispatch({ type: 'lift' }); };
  it.each(['easy', 'tricky'] as const)('twelve have to go, some for each cup, and others may stay (%s)', (level) => {
    for (let seed = 0; seed < 60; seed++) {
      const { swimmers, wanted } = game(begin('swim', seed, level));
      const n = [0, 1, 2, -1].map((cup) => swimmers.filter((s) => cupFor(s, wanted) === cup).length);
      expect(n.slice(0, 3)).toEqual([5, 3, 4]);
      expect(n[3]).toBeGreaterThanOrEqual(6);
      for (const s of swimmers) { expect(s.still && (s.eyes > 2 || s.tails > 1 || s.prop)).toBe(false); if (level === 'easy' && cupFor(s, wanted) !== 0) expect(s.color).not.toBe(wanted); }
    }
  });
  it('more than two eyes or more than one drive is odd; not moving comes first', () => {
    const s = { still: false, eyes: 2, tails: 1, prop: false, color: 1 };
    expect([s, { ...s, color: 2 }, { ...s, eyes: 3 }, { ...s, tails: 2 }, { ...s, prop: true }, { ...s, still: true }, { ...s, still: true, eyes: 4 }].map((e) => cupFor(e, 1))).toEqual([0, -1, 2, 2, 2, 1, 1]);
  });
  /** One of each kind, far from each other: the wanted colour, a still one, an odd one, and one that may stay. */
  const four = (): Lab => {
    const l = begin('swim', 1);
    const g = l.state.game as unknown as { wanted: number; swimmers: Swimmer[] };
    g.wanted = 0;
    const plain = { a: 0, pace: 0, still: false, eyes: 2, tails: 1, prop: false, cup: -1 };
    g.swimmers = [{ ...plain, x: -150, y: 400, color: 0 }, { ...plain, x: 150, y: 400, color: 0, still: true }, { ...plain, x: -150, y: 600, color: 0, prop: true }, { ...plain, x: 150, y: 600, color: 3 }];
    l.drainEvents();
    return l;
  };
  it('a wrong cup gives it back with the reason, whichever it is', () => {
    for (const [i, right] of [0, 1, 2, -1].entries()) for (const cup of [0, 1, 2]) {
      const l = four();
      carry(l, i, CUPS[cup]!);
      const told = l.drainEvents().filter((e) => e.type === 'wrongCup');
      if (cup === right) { expect([told.length, l.state.points, game(l).swimmers[i]!.cup]).toEqual([0, 1, cup]); continue; }
      expect(told).toMatchObject([{ cup: right }]);
      expect([l.state.points, l.state.slips, game(l).swimmers[i]!.cup]).toEqual([0, 1, -1]);
      expect(Math.hypot(game(l).swimmers[i]!.x - DISH.x, game(l).swimmers[i]!.y - DISH.y)).toBeLessThan(DISH.r);
    }
  });
  it('let go anywhere else it swims on, and nothing counts', () => {
    const l = four();
    carry(l, 0, { x: -900, y: 100 });
    expect([l.state.points, l.state.slips, game(l).held]).toEqual([0, 0, -1]);
    expect(Math.hypot(game(l).swimmers[0]!.x - DISH.x, game(l).swimmers[0]!.y - DISH.y)).toBeLessThan(DISH.r);
  });
  it('is over after the twelfth', () => {
    const l = begin('swim', 7);
    solve(l);
    expect([l.state.phase, game(l).swimmers.filter((s) => s.cup >= 0).length]).toEqual(['done', 12]);
  });
  it('stay in the dish, however long they swim', () => {
    const l = begin('swim', 4, 'tricky');
    for (let n = 0; n < 40; n++) { wait(l, 1); for (const s of game(l).swimmers) expect(Math.hypot(s.x - DISH.x, s.y - DISH.y)).toBeLessThan(DISH.r - 20); }
  });
});
describe('the turns', () => {
  it('bring all before one comes back, whatever happens in between, and begin with the count', () => {
    for (let seed = 0; seed < 30; seed++) {
      const N = LAB_GAMES.length;
      const turns = new Turns(N);
      const met = Array.from({ length: N * 2 }, (_, i) => turns.next(seed + i * 100));
      expect(met[0]).toBe(0);
      expect(new Set(met.slice(0, N)).size).toBe(N);
      expect(new Set(met.slice(N)).size).toBe(N);
      expect(met[N]).not.toBe(met[N - 1]);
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
