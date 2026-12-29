import { describe, expect, it } from 'vitest';
import { LOUPE_RADIUS } from '../../src/core/fine';
import type { Point } from '../../src/core/geometry';
import { DIFFICULTIES } from '../../src/core/level';
import { type Bands, type Build, ENDING_SECONDS, type GameNote, HOOKS, HOOK_REACH, type MiniGame, SLOTS, bandHome, createGame, gameHint, gameStars, pieceHome, playGame } from '../../src/core/minigame';
import { STEP } from '../../src/core/stepper';
import { Driver } from '../support/play';

const seeds = Array.from({ length: 60 }, (_, i) => i);
const KINDS = ['bands', 'build'] as const;
/** Goes there with the finger on the glass, or lifts it. */
const move = (g: MiniGame, from: Point | null, to: Point | null, seconds = 0.3): GameNote[] => {
  const notes: GameNote[] = [];
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    const k = Math.min(1, (i + 1) / (n * 0.4));
    const p = to && { x: (from ?? to).x + (to.x - (from ?? to).x) * k, y: (from ?? to).y + (to.y - (from ?? to).y) * k };
    notes.push(...playGame(g, p && { finger: p, tip: p }, i === 0 && from === null && to !== null, STEP));
  }
  return notes;
};
const drag = (g: MiniGame, ...points: Point[]): GameNote[] => {
  const notes = move(g, null, points[0]!, 0.05);
  points.slice(1).forEach((p, i) => notes.push(...move(g, points[i]!, p, 1.2)));
  return [...notes, ...move(g, null, null, 0.05)];
};
const tap = (g: MiniGame, p: Point): GameNote[] => [...move(g, null, p, 0.05), ...move(g, null, null, 0.05)];
const solve = (g: MiniGame): GameNote[] => {
  const notes: GameNote[] = [];
  for (let n = 0; n < 60; n++) {
    const hint = gameHint(g);
    if (!hint) break;
    notes.push(...(hint.to ? drag(g, hint.at, hint.to) : tap(g, hint.at)));
  }
  return [...notes, ...move(g, null, null, ENDING_SECONDS + 0.1)];
};

describe.each(KINDS)('%s', (kind) => {
  it.each(DIFFICULTIES)('can always be solved by following the hint, without a slip (%s)', (level) => {
    for (const seed of seeds) {
      const g = createGame(kind, seed, level);
      const notes = solve(g);
      expect([g.progress, notes.includes('done'), gameStars(g)], `seed ${seed}`).toEqual([1, true, 3]);
    }
  });
  it('is the same for the same seed and different for others', () => {
    expect(createGame(kind, 4, 'easy')).toEqual(createGame(kind, 4, 'easy'));
    expect(new Set(seeds.map((s) => JSON.stringify(createGame(kind, s, 'easy')))).size).toBeGreaterThan(15);
  });
  it('everything can be reached inside the glass and is big enough for a finger', () => {
    const g = createGame(kind, 1, 'tricky');
    const places = g.kind === 'bands' ? [...HOOKS, ...g.goals.map((_, i) => bandHome(g, i))] : [...SLOTS, ...(g as Build).pieces.map((_, i) => pieceHome(g as Build, i))];
    for (const p of places) expect(Math.hypot(p.x, p.y)).toBeLessThan(LOUPE_RADIUS - 30);
    places.forEach((a, i) => places.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(90)));
  });
  it('nothing is lost without a finger, however long it takes', () => {
    const g = createGame(kind, 2, 'easy');
    const { at, to } = gameHint(g)!;
    if (to) drag(g, at, to); else tap(g, at);
    const before = JSON.stringify({ ...g, clock: 0 });
    move(g, null, null, 30);
    expect(JSON.stringify({ ...g, clock: 0 })).toBe(before);
  });
});

describe('rubber bands', () => {
  const bands = (seed: number, level: (typeof DIFFICULTIES)[number] = 'easy'): Bands => createGame('bands', seed, level) as Bands;
  it.each(DIFFICULTIES)('pull at the crooked tooth, connect both rows and differ from each other (%s)', (level) => {
    for (const seed of seeds) {
      const { goals, crooked } = bands(seed, level);
      expect(goals).toHaveLength({ simple: 2, easy: 3, tricky: 4 }[level]);
      expect(goals[0]!.set).toContain(crooked);
      expect(new Set(goals.map((b) => b.set.join())).size).toBe(goals.length);
      for (const { set } of goals) expect([set.some((h) => h < 4), set.some((h) => h > 3)]).toEqual([true, true]);
      expect(Math.max(...goals.map((b) => b.set.length))).toBe({ simple: 2, easy: 3, tricky: 4 }[level]);
    }
  });
  it('a wrong hook lets it flip off, what hangs already stays', () => {
    const g = bands(3);
    const [first] = g.goals;
    const wrong = [0, 1, 2, 3, 4, 5, 6, 7].find((h) => !first!.set.includes(h))!;
    expect(drag(g, bandHome(g, 0), HOOKS[first!.set[0]!]!, HOOKS[wrong]!)).toContain('twang');
    expect([first!.hung, g.slips, gameStars(g)]).toEqual([[first!.set[0]], 1, 2]);
    // Taken again at the hook it hangs on.
    expect(drag(g, HOOKS[first!.set[0]!]!, HOOKS[first!.set[1]!]!)).toContain('snapped');
  });
  it('dragging slowly over a strange hook is no slip', () => {
    const g = bands(3);
    const wrong = [0, 1, 2, 3, 4, 5, 6, 7].find((h) => !g.goals[0]!.set.includes(h))!;
    move(g, null, bandHome(g, 0), 0.05);
    move(g, HOOKS[wrong]!, HOOKS[wrong]!, 0.4);
    expect(g.slips).toBe(0);
  });
  it('passing a hook quickly does not hang it up', () => {
    const g = bands(3);
    const set = g.goals[0]!.set;
    const hook = HOOKS[set[0]!]!;
    move(g, null, bandHome(g, 0), 0.05);
    for (let i = -6; i <= 6; i++) playGame(g, { finger: hook, tip: { x: hook.x + i * HOOK_REACH * 0.5, y: hook.y } }, false, STEP);
    expect(g.goals[0]!.hung).toEqual([]);
  });
});

describe('bridge', () => {
  const build = (seed: number, level: (typeof DIFFICULTIES)[number] = 'easy'): Build => createGame('build', seed, level) as Build;
  it('a tap turns a part, and turning costs nothing', () => {
    const g = build(5);
    const { home, rot } = g.pieces[0]!;
    expect(tap(g, pieceHome(g, home))).toEqual(['turned']);
    expect([g.pieces[0]!.rot, g.slips]).toEqual([(rot + 1) % 4, 0]);
  });
  it('a part that is turned wrongly or belongs elsewhere springs back', () => {
    const g = build(5);
    const piece = g.pieces.find((p) => p.id === 0)!;
    expect(drag(g, pieceHome(g, piece.home), SLOTS[0]!)).toContain('bounced');
    piece.rot = 0;
    expect(drag(g, pieceHome(g, piece.home), SLOTS[2]!)).toContain('bounced');
    expect([piece.placed, g.slips]).toEqual([false, 2]);
    // Let go in the middle of nowhere is no mistake.
    drag(g, pieceHome(g, piece.home), { x: 0, y: 100 });
    expect(g.slips).toBe(2);
    expect(drag(g, pieceHome(g, piece.home), SLOTS[0]!)).toContain('clicked');
  });
  it.each(DIFFICULTIES)('there is always something to turn, and one part too many only with tricky (%s)', (level) => {
    for (const seed of seeds) {
      const g = build(seed, level);
      expect(g.pieces.some((p) => p.rot !== 0)).toBe(true);
      expect(g.pieces.filter((p) => p.id === 3)).toHaveLength(level === 'tricky' ? 1 : 0);
      if (level === 'simple') expect(g.pieces.every((p) => p.rot % 2 === 0)).toBe(true);
    }
  });
});

describe('in the visit', () => {
  it.each([['crooked', 'braces', 1], ['missing', 'bridge', 1], ['icicle', 'dryer', 0], ['brokenFang', 'spareTooth', 2], ['rotten', 'spareTooth', 3]] as const)('%s: opens with the tool, stays when it is closed, and heals', (problem, tool, step) => {
    const d = new Driver(3, [problem]).ready();
    const i = d.s.teeth.findIndex((t) => t.problem === problem);
    Object.assign(d.s.teeth[i]!, { step });
    d.hold(tool, () => d.tooth(i), 0.5);
    expect([d.s.closeup, d.s.teeth[i]!.game !== null]).toEqual([i, true]);
    d.play(1);
    const { progress } = d.s.teeth[i]!;
    d.do({ type: 'closeGame' });
    expect(d.s.closeup).toBeNull();
    d.wait(1).hold(tool, () => d.tooth(i), 0.5);
    expect([d.s.closeup, d.s.teeth[i]!.progress]).toEqual([i, progress]);
    d.play();
    expect([d.s.teeth[i]!.healed, d.s.closeup, d.s.teeth[i]!.game, d.s.stars.at(-1)]).toEqual([true, null, null, 3]);
  });
});
