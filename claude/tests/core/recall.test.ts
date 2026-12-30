import { describe, expect, it } from 'vitest';
import { FOLD_REACH, LOOK_AGAIN, type Memory, PAIRS, PICTURES, Recall, SCREWS, SCREW_SECONDS, TONES, foldsFor, isTone } from '../../src/core/recall';
import { STEP } from '../../src/core/stepper';

const wait = (r: Recall, seconds: number): void => { for (let i = Math.round(seconds / STEP); i > 0; i--) r.tick(); };
const tap = (r: Recall, at: { x: number; y: number }): void => { r.dispatch({ type: 'touch', x: at.x, y: at.y }); r.tick(); r.dispatch({ type: 'lift' }); };
const open = (seed = 1, level: 'easy' | 'tricky' = 'easy', used: readonly Memory[] = []): Recall => {
  const r = new Recall(seed, used);
  r.dispatch({ type: 'start', level });
  for (const p of SCREWS) { r.dispatch({ type: 'touch', ...p }); wait(r, SCREW_SECONDS + 0.05); r.dispatch({ type: 'lift' }); }
  return r;
};
/** Two folds that do not fit, or do. */
const two = (r: Recall, same: boolean): [number, number] => {
  const { folds } = r.state;
  const a = folds.findIndex((f) => !f.found);
  return [a, folds.findIndex((f, i) => i !== a && !f.found && (f.memory === folds[a]!.memory) === same)];
};

describe('the stock of memories', () => {
  it('has 30 different pictures and 10 different sounds', () => {
    expect([new Set(PICTURES).size, new Set(TONES).size]).toEqual([30, 10]);
    expect(PICTURES.some((p) => isTone(p))).toBe(false);
  });
  it.each(['easy', 'tricky'] as const)('every head has each memory twice and something to hear (%s)', (level) => {
    for (let seed = 0; seed < 40; seed++) {
      const { folds } = open(seed, level).state;
      const count = new Map<string, number>();
      for (const f of folds) count.set(f.memory, (count.get(f.memory) ?? 0) + 1);
      expect([count.size, [...count.values()].every((n) => n === 2)]).toEqual([PAIRS[level], true]);
      expect(folds.some((f) => isTone(f.memory))).toBe(true);
    }
  });
  it('nothing comes again before everything has been there', () => {
    const used: Memory[] = [];
    for (let round = 0; round < 10; round++) {
      const now = open(round, 'easy', used).memories;
      expect(now.filter((m) => used.includes(m))).toEqual([]);
      used.push(...now);
    }
    expect(used.filter((m) => !isTone(m))).toHaveLength(30);
    // And then it starts over with the oldest ones.
    const again = open(99, 'easy', used).memories;
    expect(again).toHaveLength(4);
    for (const m of again) expect(used.indexOf(m)).toBeLessThan(8);
  });
  it.each([4, 6])('%i pairs lie far enough apart for fingers', (pairs) => {
    const folds = foldsFor(pairs);
    folds.forEach((a, i) => folds.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(FOLD_REACH * 1.9)));
  });
});

describe('playing', () => {
  it('the lid opens once all screws are out, and what was drilled stays drilled', () => {
    const r = new Recall(1);
    r.dispatch({ type: 'start', level: 'easy' });
    tap(r, { x: 0, y: 500 });
    expect(r.state.folds.some((f) => f.seen)).toBe(false);
    r.dispatch({ type: 'touch', ...SCREWS[0] });
    wait(r, SCREW_SECONDS / 2);
    r.dispatch({ type: 'lift' });
    wait(r, 1);
    expect(r.state.screws[0]).toBeCloseTo(0.5, 1);
    expect(r.state.phase).toBe('lid');
    expect(open().state.phase).toBe('play');
  });
  it('a pair stays open', () => {
    const r = open(2);
    const [a, b] = two(r, true);
    tap(r, r.state.folds[a]!);
    tap(r, r.state.folds[b]!);
    expect([r.state.folds[a]!.found, r.state.folds[b]!.found, r.state.points, r.state.open]).toEqual([true, true, 1, []]);
    expect(r.drainEvents()).toContainEqual({ type: 'pair', memory: r.state.folds[a]!.memory, left: 3 });
  });
  it('two different ones close by themselves and keep their places', () => {
    const r = open(2);
    const before = r.state.folds.map((f) => f.memory);
    const [a, b] = two(r, false);
    tap(r, r.state.folds[a]!);
    tap(r, r.state.folds[b]!);
    expect(r.state.open).toEqual([a, b]);
    wait(r, LOOK_AGAIN + 0.1);
    expect([r.state.open, r.state.folds.map((f) => f.memory)]).toEqual([[], before]);
  });
  it('a third press closes them at once and opens the next', () => {
    const r = open(2);
    const [a, b] = two(r, false);
    const c = [0, 1, 2, 3, 4].find((i) => i !== a && i !== b)!;
    for (const i of [a, b, c]) tap(r, r.state.folds[i]!);
    expect(r.state.open).toEqual([c]);
  });
  it('the same place twice is no pair', () => {
    const r = open(2);
    tap(r, r.state.folds[0]!);
    tap(r, r.state.folds[0]!);
    expect([r.state.open, r.state.points]).toEqual([[0], 0]);
  });
  it('guessing costs nothing, forgetting does', () => {
    const r = open(3);
    const [a, b] = two(r, false);
    tap(r, r.state.folds[a]!);
    tap(r, r.state.folds[b]!);
    expect(r.state.misses).toBe(0);
    wait(r, 2);
    tap(r, r.state.folds[a]!);
    tap(r, r.state.folds[b]!);
    expect(r.state.misses).toBe(1);
  });
  it('a finger that stays down or slides opens only one', () => {
    const r = open(4);
    const { folds } = r.state;
    for (const f of folds) { r.dispatch({ type: 'touch', x: f.x, y: f.y }); r.tick(); }
    expect(r.state.open).toEqual([0]);
  });
});

describe('the end', () => {
  it.each(['easy', 'tricky'] as const)('whoever follows the help finds everything with three stars (%s)', (level) => {
    for (let seed = 0; seed < 25; seed++) {
      const r = open(seed, level);
      let presses = 0;
      for (; presses < 80 && r.state.phase === 'play'; presses++) { const at = r.next(); if (at) tap(r, at); wait(r, at ? 0.2 : 0.5); if (r.state.open.length === 2) wait(r, LOOK_AGAIN); }
      expect([r.state.phase, r.state.points, r.state.stars]).toEqual(['done', PAIRS[level], 3]);
    }
  });
  it('is reached by wild tapping as well, with one star at least', () => {
    for (let seed = 1; seed < 12; seed++) {
      const r = open(seed, 'tricky');
      let x = seed;
      for (let i = 0; i < 3000 && r.state.phase === 'play'; i++) { x = (x * 16807) % 2147483647; tap(r, r.state.folds[x % 12]!); wait(r, 0.1); }
      expect(r.state.phase).toBe('done');
      expect(r.state.stars).toBeGreaterThanOrEqual(1);
    }
  });
});
