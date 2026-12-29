import { describe, expect, it } from 'vitest';
import { LOUPE_RADIUS } from '../../src/core/fine';
import type { Point } from '../../src/core/geometry';
import { DIFFICULTIES, type Difficulty } from '../../src/core/level';
import { type GameNote, type MiniGame, createGame, gameHint, gameStars, playGame } from '../../src/core/minigame';
import { type Blow, type Drop, POOL, type Swirl, isSpitting, wetEdge, type Extract, type MoveGame, type MoveKind, type Noose, PLIERS, type Pull, SPREADER, STUMP, type Screw, type Shade, type Spread, type Sweep, THREAD, TUG, type Thaw, type Thing, crownHome, iceTip, isMoment, loopSpot, onWay, sweepSpot, wayLength } from '../../src/core/minigame-moves';
import { STEP } from '../../src/core/stepper';
import { follow } from '../support/play';

const GAMES: readonly (readonly [MoveKind, Thing | undefined])[] = [
  ['pull', 'food'], ['pull', 'carrot'], ['pull', 'bone'], ['extract', 'rotten'], ['extract', 'wood'], ['noose', undefined], ['shade', undefined], ['screw', 'tooth'], ['screw', 'fang'], ['spread', undefined], ['bite', undefined], ['thaw', undefined], ['blow', 'hole'], ['blow', 'stump'], ['swirl', undefined], ['polish', undefined], ['bleach', undefined],
];
const make = <T extends MoveGame>(kind: T['kind'], level: Difficulty = 'easy', thing?: Thing, seed = 3): T => createGame(kind, seed, level, thing) as MiniGame as T;
let last: Point | null = null;
/** One step with the finger here, or without one. */
const touch = (g: MoveGame, p: Point | null): GameNote[] => { const fresh = p !== null && last === null; last = p; return playGame(g, p && { finger: p, tip: p }, fresh, STEP); };
const stay = (g: MoveGame, p: Point | null, seconds: number): GameNote[] => Array.from({ length: Math.round(seconds / STEP) }, () => touch(g, p)).flat();
const glide = (g: MoveGame, a: Point, b: Point, seconds: number): GameNote[] => { const n = Math.round(seconds / STEP); return Array.from({ length: n }, (_, i) => touch(g, { x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n })).flat(); };
/** Does what the hint says; counts the seconds. */
function solve(g: MoveGame, speed = 700): { seconds: number; notes: GameNote[] } {
  last = null;
  const notes: GameNote[] = [];
  let finger: Point | null = null;
  let seconds = 0;
  for (; seconds < 90 && !notes.includes('done'); seconds += STEP) {
    const hint = gameHint(g);
    // Dragged from place to place it needs somebody to let go.
    if (hint && !hint.flow) { finger = !finger ? hint.at : Math.hypot(finger.x - hint.to!.x, finger.y - hint.to!.y) < 1 ? null : follow(hint, finger, speed); }
    else finger = hint && follow(hint, finger, speed);
    notes.push(...touch(g, finger));
  }
  return { seconds, notes };
}

describe.each(GAMES)('%s %s', (kind, thing) => {
  it.each(DIFFICULTIES)('can always be solved by following the hint, without a slip (%s)', (level) => {
    for (let seed = 0; seed < 30; seed++) {
      const g = createGame(kind, seed, level, thing) as MoveGame;
      const { seconds, notes } = solve(g, seed % 2 ? 700 : 350);
      expect([g.progress, notes.includes('done'), gameStars(g)], `seed ${seed}`).toEqual([1, true, 3]);
      // Long enough to enjoy it, never endless.
      expect(seconds, `seed ${seed}`).toBeGreaterThan(1.5);
      expect(seconds, `seed ${seed}`).toBeLessThan(40);
    }
  });
  it('nothing that was done gets lost without a finger or by random fumbling', () => {
    const g = createGame(kind, 5, 'tricky', thing) as MoveGame;
    last = null;
    let [before, x] = [0, 1];
    for (let i = 0; i < 6000; i++) {
      x = (x * 16807) % 2147483647;
      touch(g, i % 90 < 60 ? { x: ((x % 500) - 250) * 0.9, y: (((x >> 9) % 500) - 250) * 0.9 } : null);
      expect(g.progress).toBeGreaterThanOrEqual(before);
      before = g.progress;
    }
    // However it was left, it can be finished.
    if (g.ending === 0) expect(solve(g).notes).toContain('done');
  });
  it('the help always points into the glass', () => {
    for (const level of DIFFICULTIES) for (let seed = 0; seed < 20; seed++) {
      const g = createGame(kind, seed, level, thing) as MoveGame;
      const { at } = gameHint(g)!;
      expect(Math.hypot(at.x, at.y)).toBeLessThan(LOUPE_RADIUS - 40);
    }
  });
});

describe('pulling something out', () => {
  const grab = (g: Pull): Point => { last = null; const p = onWay(g.way, g.out); touch(g, p); return p; };
  it('the way out stays in the glass and gets more bends', () => {
    for (let seed = 0; seed < 40; seed++) for (const [level, n] of [['simple', 2], ['easy', 3], ['tricky', 4]] as const) {
      const g = make<Pull>('pull', level, 'food', seed);
      expect(g.way).toHaveLength(n);
      for (const p of g.way) expect(Math.hypot(p.x, p.y)).toBeLessThan(LOUPE_RADIUS - 60);
    }
  });
  it('does not come along when the finger goes straight to the end, but waits there without a slip', () => {
    const g = make<Pull>('pull', 'tricky', 'food');
    grab(g);
    stay(g, g.way.at(-1)!, 12);
    expect([g.out < wayLength(g) / 2, g.slips]).toEqual([true, 0]);
  });
  it('is out when the finger stops right at the end', () => {
    const g = make<Pull>('pull', 'simple', 'food');
    const p = grab(g);
    expect([...glide(g, p, g.way.at(-1)!, 3), ...stay(g, g.way.at(-1)!, 1)]).toContain('snapped');
  });
  it('a finger that stays on the glass after a slip can take hold again', () => {
    const g = make<Pull>('pull', 'easy', 'carrot');
    const p = grab(g);
    stay(g, { x: p.x, y: p.y + 110 }, 1);
    expect(g.grip).toBe(null);
    expect(stay(g, p, 0.1)).toContain('taken');
  });
  it('a carrot only comes after wiggling, pulling before makes the hand slip', () => {
    const g = make<Pull>('pull', 'easy', 'carrot');
    const p = grab(g);
    expect(stay(g, { x: p.x, y: p.y + 110 }, 1)).toContain('twang');
    expect([g.out, g.slips]).toEqual([0, 1]);
  });
  it('the barbs of a bone let go when it is pushed in', () => {
    const g = make<Pull>('pull', 'easy', 'bone');
    const p = grab(g);
    stay(g, { x: p.x - onWay(g.way, 0).dx * 50, y: p.y - onWay(g.way, 0).dy * 50 }, 2);
    expect([g.loose, g.slips]).toEqual([1, 0]);
  });
  it('pulling right across lets it snap out of the hand but not back in', () => {
    const g = make<Pull>('pull', 'tricky', 'food');
    const p = grab(g);
    const way = onWay(g.way, 40);
    glide(g, p, way, 1);
    const { out } = g;
    expect(out).toBeGreaterThan(20);
    expect(stay(g, { x: way.x - Math.sign(g.way[1]!.x) * 170, y: way.y - 60 }, 1)).toContain('twang');
    expect(g.out).toBeGreaterThanOrEqual(out);
    expect(g.out).toBeLessThan(wayLength(g));
  });
});

describe('pulling a tooth', () => {
  it('needs rocking to both sides in turn', () => {
    const g = make<Extract>('extract', 'easy', 'rotten');
    last = null;
    touch(g, PLIERS);
    stay(g, { x: PLIERS.x + 140, y: PLIERS.y }, 2);
    expect(g.fibres).toEqual([3, 2]);
    stay(g, { x: PLIERS.x - 140, y: PLIERS.y }, 1);
    expect(g.fibres).toEqual([2, 2]);
  });
  it('tearing at it too early is a slip and does not hurt the work', () => {
    const g = make<Extract>('extract', 'easy', 'rotten');
    last = null;
    touch(g, PLIERS);
    expect(stay(g, { x: PLIERS.x, y: PLIERS.y + 140 }, 1)).toContain('twang');
    expect([g.fibres, g.out, g.slips]).toEqual([[3, 3], 0, 1]);
  });
});

describe('thread round a loose tooth', () => {
  it('is laid place by place, in either direction, also with breaks', () => {
    for (const way of [1, -1]) {
      const g = make<Noose>('noose');
      const n = g.laid.length;
      last = null;
      for (let k = 0; k < n; k++) { stay(g, loopSpot(g, (((k * way) % n) + n) % n), 0.05); if (k === 3) stay(g, null, 1); }
      expect(g.laid.every(Boolean)).toBe(true);
    }
  });
  it('a tug counts in the right moment only, and just once', () => {
    const g = make<Noose>('noose', 'tricky');
    g.laid.fill(true);
    last = null;
    const tug = (moment: boolean): GameNote[] => { while (isMoment(g) !== moment) touch(g, null); stay(g, THREAD, 0.02); return [...glide(g, THREAD, { x: THREAD.x, y: THREAD.y + TUG + 10 }, 0.1), ...stay(g, { x: THREAD.x, y: THREAD.y + TUG + 10 }, 3), ...stay(g, null, 0.1)]; };
    expect(tug(false).filter((n) => n === 'twang')).toHaveLength(1);
    expect([g.tugs, g.slips]).toEqual([0, 1]);
    expect(tug(true).filter((n) => n === 'clicked')).toHaveLength(1);
    expect([g.tugs, g.slips]).toEqual([1, 1]);
  });
});

describe('choosing a crown', () => {
  it('the wrong colour jumps back, nowhere is no mistake', () => {
    const g = make<Shade>('shade', 'tricky');
    const wrong = g.crowns.findIndex((c) => c !== g.wanted);
    last = null;
    glide(g, crownHome(g, wrong), STUMP, 0.4);
    expect(touch(g, null)).toContain('bounced');
    glide(g, crownHome(g, wrong), { x: 0, y: 120 }, 0.4);
    touch(g, null);
    expect([g.slips, g.placed]).toEqual([1, null]);
  });
  it('the colours are all different and one of them fits', () => {
    for (const level of DIFFICULTIES) for (let seed = 0; seed < 20; seed++) {
      const g = make<Shade>('shade', level, undefined, seed);
      expect([g.crowns.length, new Set(g.crowns).size, g.crowns.includes(g.wanted)]).toEqual([{ simple: 2, easy: 3, tricky: 4 }[level], g.crowns.length, true]);
    }
  });
});

describe('screwing in a tooth', () => {
  const circle = (g: Screw, turns: number, way = 1): GameNote[] => { const n = Math.round((Math.abs(turns) / 0.6) / STEP); return Array.from({ length: n }, (_, i) => { const a = way * ((i / n) * turns * Math.PI * 2); return touch(g, { x: Math.cos(a) * 150, y: -20 + Math.sin(a) * 150 }); }).flat(); };
  it('only turning to the right helps, the other way does no harm', () => {
    const g = make<Screw>('screw', 'easy', 'tooth');
    last = null;
    circle(g, 1);
    const { turned } = g;
    expect(turned).toBeGreaterThan(0.85);
    circle(g, 1, -1);
    expect(g.turned).toBeCloseTo(turned, 1);
    expect(g.slips).toBe(0);
  });
  it('stopping at once is never a slip, however fast it was turned', () => {
    const g = make<Screw>('screw', 'tricky', 'tooth');
    last = null;
    let a = 0;
    const p = (): Point => ({ x: Math.cos(a) * 150, y: -20 + Math.sin(a) * 150 });
    while (g.turned < g.turns) { a += 0.09; touch(g, p()); }
    stay(g, p(), 3);
    expect(g.slips).toBe(0);
  });
  it('turning on and on after the mark is one slip, and it still sits', () => {
    const g = make<Screw>('screw', 'easy', 'tooth');
    last = null;
    circle(g, 8);
    expect(g.slips).toBe(1);
    expect(touch(g, null)).toContain('snapped');
  });
});

describe('spreading', () => {
  it('too early springs back without a slip, too late is one', () => {
    const g = make<Spread>('spread', 'tricky');
    last = null;
    stay(g, SPREADER, 0.5);
    touch(g, null);
    expect([g.round, g.slips]).toEqual([0, 0]);
    stay(g, null, 1);
    expect(stay(g, SPREADER, 3)).toContain('twang');
    expect([g.round, g.slips]).toEqual([0, 1]);
  });
  it('waits in the green part on the simplest level', () => {
    const g = make<Spread>('spread', 'simple');
    last = null;
    stay(g, SPREADER, 8);
    expect(touch(g, null)).toContain('clicked');
  });
});

describe('all teeth at the end', () => {
  it('resting cleans as well, only more slowly, and never the tooth beside it', () => {
    const g = make<Sweep>('polish');
    last = null;
    stay(g, sweepSpot(0), 1.4);
    expect(g.stain[0]).toBeGreaterThan(0.4);
    expect(g.stain[0]).toBeLessThan(0.75);
    expect(g.stain[1]).toBe(1);
  });
  it('the lamp only starts once there is gel on every tooth', () => {
    const g = make<Sweep>('bleach');
    last = null;
    for (let i = 0; i < 11; i++) stay(g, sweepSpot(i), 0.5);
    expect(g.stain.every((v) => v === 1)).toBe(true);
    stay(g, sweepSpot(11), 1);
    expect(g.stain[11]).toBeLessThan(0.7);
  });
  it('brushing a clean tooth on and on tickles, but not on the simplest level', () => {
    for (const [level, slips] of [['easy', 1], ['simple', 0]] as const) {
      const g = make<Sweep>('polish', level);
      g.stain.splice(0, 6, 0, 0, 0, 0, 0, 0);
      last = null;
      stay(g, sweepSpot(0), 3);
      expect(g.slips).toBe(slips);
    }
  });
});

describe('melting an icicle', () => {
  it('melts from the tip only; blowing high up for long makes it crack', () => {
    const g = make<Thaw>('thaw', 'easy');
    last = null;
    expect(stay(g, { x: 0, y: -60 }, 1.2)).toContain('bounced');
    expect([g.left, g.slips]).toEqual([g.pieces, 1]);
    for (let i = 0; i < 120; i++) touch(g, iceTip(g));
    expect(g.left).toBeLessThan(g.pieces);
  });
});

describe('blowing drops away', () => {
  const drop = (x: number, y: number, water = 1): Drop => ({ x, y, vx: 0, vy: 0, water, tail: { x, y } });
  const wet = (level: Difficulty, ...drops: Drop[]): Blow => { last = null; return Object.assign(make<Blow>('blow', level, 'hole'), { drops, total: drops.reduce((a, d) => a + d.water, 0) }); };
  it('starts with all drops on the tooth, more of them on higher levels', () => {
    for (const thing of ['hole', 'stump'] as const) for (const [level, n] of [['simple', [5, 4]], ['easy', [8, 6]], ['tricky', [11, 8]]] as const) for (let seed = 0; seed < 40; seed++) {
      const g = make<Blow>('blow', level, thing, seed);
      expect(g.drops).toHaveLength(n[thing === 'hole' ? 0 : 1]);
      for (const d of g.drops) expect(wetEdge(thing, d.x, d.y)).toBeLessThan(0.75);
    }
  });
  it.each([[-60, 0], [60, 0], [0, -60], [0, 60]])('a drop rolls away from air at %i, %i and gets smaller', (x, y) => {
    const g = wet('easy', drop(0, 0));
    stay(g, { x, y }, 0.4);
    const [d] = g.drops;
    expect(d!.x * x + d!.y * y).toBeLessThan(-300);
    expect(d!.water).toBeLessThan(1);
    expect(g.blowing).toBe(true);
  });
  it('lies still without air', () => {
    const g = wet('easy', drop(40, 20));
    stay(g, null, 2);
    expect(g.drops[0]).toMatchObject({ x: 40, y: 20, water: 1 });
  });
  it('two become one with the water of both, and nothing done is lost', () => {
    const g = wet('easy', drop(-14, 0, 0.8), drop(14, 0, 0.7));
    expect(stay(g, null, 0.05)).toContain('turned');
    expect(g.drops).toHaveLength(1);
    expect(g.drops[0]!.water).toBeCloseTo(1.5, 9);
    expect(g.progress).toBeCloseTo(0, 9);
  });
  it('is dry as soon as the last one is over the edge', () => {
    const g = wet('easy', drop(150, 0));
    const notes = stay(g, { x: 90, y: 0 }, 0.6);
    expect([g.drops.length, g.progress, notes.includes('snapped')]).toEqual([0, 1, true]);
  });
  it('minds long blowing on a dry place, but not with simple', () => {
    for (const [level, slips] of [['simple', 0], ['easy', 1], ['tricky', 1]] as const) {
      const g = wet(level, drop(-140, 0));
      stay(g, { x: 140, y: 0 }, 3);
      expect(g.slips).toBe(slips);
    }
  });
});

describe('whirlpool', () => {
  const stir = (g: Swirl, turns: number, seconds: number): GameNote[] => { const n = Math.round(seconds / STEP); return Array.from({ length: n }, (_, i) => { const a = (i / n) * turns * Math.PI * 2; return touch(g, { x: POOL.x + Math.cos(a) * 130, y: POOL.y + Math.sin(a) * 130 }); }).flat(); };
  it.each([2, -2])('turning makes one germ after the other dizzy, whatever the direction (%i)', (turns) => {
    last = null;
    const g = make<Swirl>('swirl', 'easy');
    stir(g, turns, 2);
    expect(g.dizzy[0]).toBe(1);
    expect(g.dizzy.at(-1)).toBe(0);
    expect(g.dizzy.filter((v) => v > 0 && v < 1).length).toBeLessThanOrEqual(1);
    expect(Math.sign(g.spin)).toBe(Math.sign(turns));
  });
  it('calms down without a finger, dizzy germs stay dizzy', () => {
    last = null;
    const g = make<Swirl>('swirl', 'easy');
    stir(g, 3, 3);
    const before = [...g.dizzy];
    stay(g, null, 5);
    expect(Math.abs(g.spin)).toBeLessThan(0.1);
    expect(g.dizzy).toEqual(before);
  });
  it('holding still does nothing', () => {
    last = null;
    const g = make<Swirl>('swirl', 'easy');
    stay(g, { x: 100, y: 0 }, 5);
    expect(g.progress).toBe(0);
  });
  it('is spat out by a swipe down, but only once all are dizzy', () => {
    last = null;
    const g = make<Swirl>('swirl', 'easy');
    glide(g, { x: 0, y: -80 }, { x: 0, y: 150 }, 0.4);
    expect(g.progress).toBeLessThan(0.2);
    g.dizzy.fill(1);
    expect(isSpitting(g)).toBe(true);
    stay(g, null, 0.7);
    glide(g, { x: 0, y: 100 }, { x: 0, y: -80 }, 0.4);
    expect(g.out).toBe(0);
    glide(g, { x: 0, y: -80 }, { x: 0, y: 60 }, 0.4);
    expect(g.progress).toBe(1);
  });
  it('short swipes down add up, and small circles spit as well', () => {
    for (const level of DIFFICULTIES) {
      last = null;
      const g = make<Swirl>('swirl', level);
      g.dizzy.fill(1);
      stay(g, null, 0.7);
      for (let i = 0; i < 4; i++) { glide(g, { x: 0, y: 0 }, { x: 0, y: 40 }, 0.2); touch(g, null); }
      expect(g.progress).toBe(1);
      last = null;
      const small = make<Swirl>('swirl', level);
      const n = Math.round(60 / STEP);
      for (let i = 0; i < n && small.progress < 1; i++) touch(small, { x: POOL.x + Math.cos(i * STEP * 6) * 32, y: POOL.y + Math.sin(i * STEP * 6) * 32 });
      expect(small.progress).toBe(1);
    }
  });
  it('minds only long and very wild stirring, never with simple', () => {
    for (const [level, turns, slips] of [['simple', 14, 0], ['easy', 14, 1], ['easy', 7, 0]] as const) {
      last = null;
      const g = make<Swirl>('swirl', level);
      // Never finished, so that only the wildness counts.
      for (let i = 0; i < 4; i++) { stir(g, turns / 4, 1); g.dizzy.fill(0); }
      expect(g.slips, `${level} ${turns}`).toBe(slips);
    }
  });
});
