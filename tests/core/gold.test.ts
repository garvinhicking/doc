import { describe, expect, it } from 'vitest';
import { Clinic, LOOSE } from '../../src/core/clinic';
import { CRUSTS, ENT, ENT_TILES, HANKY, NUGGET } from '../../src/core/ent';
import { aimAt, fingerOf, grimeOf, holeOf, jointsOf } from '../../src/render/gold-art';
import { follow } from '../support/clinic-play';

const begin = (seed: number): Clinic => {
  const clinic = new Clinic(ENT, seed, { ailments: ['gold'] });
  clinic.dispatch({ type: 'start', level: 'easy' });
  for (let i = 0; i < 240; i++) clinic.tick();
  clinic.dispatch({ type: 'enter', zone: 'nose' });
  clinic.drainEvents();
  return clinic;
};
const until = (clinic: Clinic, step: number): void => { for (let i = 0; i < 400 && clinic.current!.step < step && !clinic.current!.solved; i++) { const hint = clinic.next(); if (hint) follow(clinic, hint); clinic.tick(); } };

describe('gold in the nose', () => {
  it('goes from the finger to the safe, all with bare hands', () => {
    const { moves } = ENT.ailments.gold!;
    expect(moves.map((m) => m.way)).toEqual(['guess', 'dig', 'dig', 'pull', 'fit', 'turn']);
    expect(moves.every((m) => m.tool === null)).toBe(true);
  });
  it('only the finger that fits is taken, all four sizes are wanted at times, and a wrong one may be put back', () => {
    const wanted = new Set<number>();
    for (let seed = 0; seed < 40; seed++) {
      const clinic = begin(seed);
      const { variant } = clinic.state.cases[0]!;
      wanted.add(variant);
      for (const i of [0, 1, 2, 3].filter((n) => n !== variant)) {
        for (const down of [true, false]) clinic.dispatch({ type: 'pointer', ...ENT_TILES[i]!, down });
        expect(clinic.drainEvents()).toContainEqual({ type: 'missed', id: 'gold', index: i });
      }
      expect(clinic.current!.step).toBe(0);
      for (const down of [true, false]) clinic.dispatch({ type: 'pointer', ...ENT_TILES[variant]!, down });
      expect(clinic.current!.step).toBe(1);
    }
    expect([...wanted].sort()).toEqual([0, 1, 2, 3]);
  });
  it('the nugget waits until every crust is gone, and does not come out with a jerk', () => {
    const clinic = begin(3);
    until(clinic, 1);
    for (let i = 0; i < 60; i++) { clinic.dispatch({ type: 'pointer', x: NUGGET.x + (i % 2 ? 40 : -40), y: NUGGET.y, down: true }); clinic.tick(); }
    clinic.dispatch({ type: 'pointer', x: 0, y: 0, down: false });
    expect(clinic.current!.step).toBe(1);
    until(clinic, 3);
    const { to } = ENT.ailments.gold!.moves[3]!;
    clinic.dispatch({ type: 'pointer', ...NUGGET, down: true });
    for (let i = 0; i < 60; i++) { clinic.dispatch({ type: 'pointer', ...to![0]!, down: true }); clinic.tick(); }
    expect(clinic.current!.step).toBe(3);
    expect(clinic.current!.parts[0]).toBeGreaterThan(0.1);
    until(clinic, 9);
    expect(clinic.current!.solved).toBe(true);
  });
  it('works like an excavator: scrape round it, carry it out, dump it', () => {
    const clinic = begin(5);
    until(clinic, 1);
    clinic.drainEvents();
    const c = clinic.current!;
    const at = CRUSTS[0]!;
    const to = (x: number, y: number, down = true): void => { clinic.dispatch({ type: 'pointer', x, y, down }); clinic.tick(); };
    let n = 0;
    to(at.x + 50, at.y);
    for (; n < 200 && c.target < 0; n++) to(at.x + Math.cos(n * 0.3) * 50, at.y + Math.sin(n * 0.3) * 50);
    expect(c.target).toBe(0);
    expect(n).toBeGreaterThan(25);
    expect(clinic.drainEvents()).toContainEqual(expect.objectContaining({ type: 'loaded', index: 0 }));
    // Let go on the way: it slips back, but stays loose.
    to(0, 600);
    expect(c.pieces[0]).toEqual({ x: 0, y: 600 });
    to(0, 600, false);
    clinic.tick();
    expect([c.target, c.pieces[0], c.parts[0]]).toEqual([-1, { ...at }, LOOSE]);
    expect(clinic.drainEvents()).toContainEqual({ type: 'slipped', id: 'gold' });
    // One touch picks it up again.
    to(at.x, at.y);
    expect(c.target).toBe(0);
    to(HANKY.x, HANKY.y);
    expect([c.parts[0], c.target]).toEqual([1, -1]);
  });
  it('looks the way it is: each hole lets its finger in and no thicker one', () => {
    for (const i of [0, 1, 2, 3]) {
      expect(holeOf(i)).toBeGreaterThan(fingerOf(i));
      if (i < 3) expect(holeOf(i)).toBeLessThan(fingerOf(i + 1) - 3);
    }
  });
  it('whatever is let go in the open safe stays there', () => {
    const clinic = begin(2);
    until(clinic, 4);
    const { at, to } = ENT.ailments.gold!.moves[4]!;
    clinic.dispatch({ type: 'pointer', ...at[0]!, down: true });
    clinic.dispatch({ type: 'pointer', x: to![0]!.x - 90, y: to![0]!.y + 90, down: true });
    expect(clinic.current!.step).toBe(5);
  });
  it('the nugget cannot be dug before the last crust is on the handkerchief', () => {
    const clinic = begin(7);
    until(clinic, 1);
    const c = clinic.current!;
    for (let i = 0; i < 500 && c.parts.filter((p) => p === 1).length < 4; i++) { follow(clinic, clinic.next()!); clinic.tick(); }
    clinic.drainEvents();
    for (let i = 0; i < 80; i++) { clinic.dispatch({ type: 'pointer', x: NUGGET.x + Math.cos(i) * 40, y: NUGGET.y - 40 + Math.sin(i) * 20, down: true }); clinic.tick(); }
    expect([c.step, clinic.drainEvents().filter((e) => e.type === 'loaded')]).toEqual([1, []]);
  });
  it('the help points to the handkerchief while something hangs at the nail; going away and coming back leaves it loose', () => {
    const clinic = begin(5);
    until(clinic, 1);
    const at = CRUSTS[0]!;
    for (let i = 0; i < 200 && clinic.current!.target < 0; i++) { clinic.dispatch({ type: 'pointer', x: at.x + Math.cos(i * 0.3) * 50, y: at.y + Math.sin(i * 0.3) * 50, down: true }); clinic.tick(); }
    expect(clinic.next()).toMatchObject({ at: HANKY, index: 0 });
    expect(clinic.drainEvents().filter((e) => e.type === 'scraped').length).toBe(4);
    clinic.dispatch({ type: 'leave' });
    for (let i = 0; i < 60; i++) clinic.tick();
    clinic.dispatch({ type: 'enter', zone: 'nose' });
    for (let i = 0; i < 60; i++) clinic.tick();
    expect([clinic.current!.target, clinic.current!.parts[0], clinic.current!.pieces[0]]).toEqual([-1, LOOSE, { ...at }]);
  });
  it('a finger that comes across the nugget takes it without a new touch', () => {
    const clinic = begin(3);
    until(clinic, 3);
    const { to } = ENT.ailments.gold!.moves[3]!;
    clinic.dispatch({ type: 'pointer', ...HANKY, down: true });
    clinic.dispatch({ type: 'pointer', ...NUGGET, down: true });
    for (let i = 0; i < 120 * 4; i++) { clinic.dispatch({ type: 'pointer', ...to![0]!, down: true }); clinic.tick(); }
    expect(clinic.current!.step).toBe(4);
  });
  it('the nail only ever gets dirtier', () => {
    const clinic = begin(9);
    until(clinic, 1);
    let last = 0;
    for (let i = 0; i < 400 && clinic.current!.step < 3; i++) {
      follow(clinic, clinic.next()!);
      clinic.tick();
      const now = grimeOf(clinic.current!);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(last).toBe(1);
  });
  it('the finger bends without breaking: bones keep their length, and nothing jumps while it goes round', () => {
    const far = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const p of [...CRUSTS, NUGGET]) for (const side of [-1, 1]) {
      let before: ReturnType<typeof jointsOf> | null = null;
      for (let i = 0; i <= 126; i++) {
        const tip = { x: p.x + Math.cos(i * 0.05) * 58, y: p.y + Math.sin(i * 0.05) * 58 };
        const aim = aimAt(tip, p);
        expect(Math.abs(aim + Math.PI / 2)).toBeLessThanOrEqual(1.6);
        const now = jointsOf(tip, -Math.PI / 2 + Math.sin(i * 0.05) * 0.8, side);
        expect(far(now[0], now[1])).toBeCloseTo(330, 0);
        expect(far(now[2], now[3])).toBeCloseTo(150, 0);
        expect(Math.abs(far(now[1], now[2]) - 260)).toBeLessThan(40);
        if (before) for (const k of [0, 1, 2, 3] as const) expect(far(before[k], now[k])).toBeLessThan(60);
        before = now;
      }
    }
  });
  it('no crust hides the nugget from the finger', () => { for (const { x, y } of CRUSTS) expect(Math.hypot(x - NUGGET.x, y - NUGGET.y)).toBeGreaterThan(150); });
});
