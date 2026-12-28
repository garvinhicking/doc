import { describe, expect, it } from 'vitest';
import { PROBLEMS, type ProblemId, type ToolId } from '../../src/core/content';
import { type Fine, PATIENCE, inShape, aimOf, cellAt, cellCentre, createFine, COLS, ROWS, starsOf, steadyAt, workFine } from '../../src/core/fine';
import { STEP } from '../../src/core/stepper';
import { Driver } from '../support/play';

const run = (f: Fine, seconds: number, tip: (f: Fine) => { x: number; y: number } | null, speed = 0, pace = 1): string[] => {
  const notes: string[] = [];
  for (let i = Math.round(seconds / STEP); i > 0 && !notes.includes('done'); i--) notes.push(...workFine(f, tip(f), speed, pace, STEP));
  return notes;
};
const follow = (): ((f: Fine) => { x: number; y: number }) => {
  let at = { x: 0, y: 0 };
  return (f) => (at = aimOf(f, at));
};
const KINDS = [['drill', 'drill'], ['fill', 'filling'], ['scrub', 'brush'], ['scrub', 'scraper'], ['rinse', 'shower'], ['dry', 'dryer'], ['cover', 'toothpaste'], ['hunt', 'loupe'], ['scan', 'xray'], ['steady', 'syringe']] as const;
/** Everything that is done under the loupe. */
const JOBS = Object.values(PROBLEMS).flat().filter((s, i, all) => s.fine && all.indexOf(s) === i);

describe('fine work', () => {
  it.each(KINDS)('%s with %s: whoever is thorough gets done without a slip', (kind, tool) => {
    for (let seed = 1; seed < 12; seed++) for (const hard of [false, true]) {
      const f = createFine(kind, tool, seed, seed % 2 ? 1 : -1, hard);
      const notes = run(f, f.seconds * 2.5, follow());
      expect(notes.at(-1), `seed ${seed}, hard ${hard}, left ${f.progress}`).toBe('done');
      // The robot does not avoid useful bacteria.
      if (kind !== 'hunt') expect(starsOf({ ...f, idle: 0 }), `${notes}`).toBe(3);
    }
  });

  it.each(KINDS)('%s with %s: merely holding on works too, only slowly', (kind, tool) => {
    const f = createFine(kind, tool, 3, 1, true);
    const notes = run(f, 160, () => ({ x: 20, y: 20 }), 0, 0.35);
    expect(notes.at(-1)).toBe('done');
    expect(f.worked).toBeGreaterThan(f.seconds * 0.4);
    expect(PATIENCE).toBeGreaterThan(1);
  });

  it.each(JOBS.map((s) => [s.tool, s.fine!, s.stuff!, s.seconds] as const))('%s (%s, %s) takes about as long as it should and lies where it belongs', (tool, kind, stuff, seconds) => {
    for (const hard of [false, true]) {
      let sum = 0;
      for (let seed = 1; seed < 5; seed++) {
        const f = createFine(kind, tool, seed, seed % 2 ? 1 : -1, hard, seconds, stuff);
        for (const i of f.cells) { const p = cellCentre(i); expect(inShape(f.shape, f.up, p.x, p.y)).toBe(true); }
        let at = { x: 0, y: 0 };
        let tick = 0;
        // A hand, not a robot: it needs its time on the way.
        while (f.progress < 1 && tick < 120 * 90) {
          const goal = aimOf(f, at);
          const k = Math.min(1, 2.2 / Math.max(0.001, Math.hypot(goal.x - at.x, goal.y - at.y)));
          at = { x: at.x + (goal.x - at.x) * k, y: at.y + (goal.y - at.y) * k };
          const rub = kind === 'scrub' ? (Math.abs((++tick % 48) - 24) - 12) * 2 : tick++ * 0;
          workFine(f, f.hot ? null : { x: at.x + rub, y: at.y }, kind === 'scrub' ? 420 : 100, 1.1, STEP);
        }
        sum += tick / 120;
      }
      expect(sum / 4, `hard ${hard}`).toBeGreaterThan(seconds * 0.75);
      expect(sum / 4, `hard ${hard}`).toBeLessThan(seconds * 1.75);
    }
  });

  it('whatever is covered is covered up to the edge', () => {
    for (const stuff of ['paste', 'balm', 'stump', 'socket'] as const) {
      const f = createFine('cover', 'glue', 3, 1, false, 8, stuff);
      const inside = Array.from({ length: COLS * ROWS }, (_, i) => i).filter((i) => { const p = cellCentre(i); return inShape(f.shape, 1, p.x, p.y); });
      expect(f.cells).toEqual(inside);
      run(f, 60, follow());
      expect(f.progress).toBe(1);
    }
  });

  it('things get less bit by bit', () => {
    const f = createFine('scrub', 'brush', 5, 1, false);
    const spot = cellCentre(f.cells[40]!);
    const seen = Array.from({ length: 6 }, () => { run(f, 0.12 / f.rate, () => spot); return f.dirt[f.cells[40]!]!; });
    for (let i = 1; i < seen.length; i++) expect(seen[i]!).toBeLessThan(seen[i - 1]!);
    expect(seen.at(-1)).toBeGreaterThan(0);
  });

  it('cleans only what is under the tip', () => {
    const f = createFine('scrub', 'brush', 5, 1, true);
    const spot = cellCentre(f.job.indexOf(true));
    run(f, 1.4 / f.rate, () => spot);
    expect(f.dirt[cellAt(spot.x, spot.y)]).toBe(0);
    expect(f.progress).toBeLessThan(0.3);
    expect(f.dirt.filter((d) => d === 1).length).toBeGreaterThan(f.total / 2);
  });

  it('paste fits the hole that was drilled', () => {
    expect(createFine('fill', 'filling', 8, 1, true).job).toEqual(createFine('drill', 'drill', 8, 1, true).job);
  });

  it('the drill gets hot, rests and goes on', () => {
    const f = createFine('drill', 'drill', 2, 1, true);
    const spot = cellCentre(f.job.indexOf(true));
    expect(run(f, 14, () => spot).filter((n) => n === 'hot' || n === 'cool').slice(0, 3)).toEqual(['hot', 'cool', 'hot']);
    f.heat = 0.5;
    f.hot = false;
    run(f, 0.6, () => null);
    expect(f.heat).toBe(0);
  });

  it('drilling healthy tooth and spilling paste are slips that cost no progress', () => {
    const f = createFine('drill', 'drill', 2, 1, true);
    const free = f.job.findIndex((_, i) => { const p = cellCentre(i); return Math.hypot(p.x, p.y) < 170 && f.job.every((own, k) => !own || Math.hypot(cellCentre(k).x - p.x, cellCentre(k).y - p.y) > 60); });
    // The finger may still be on its way.
    expect(run(f, 1, () => cellCentre(free))).not.toContain('slip');
    f.begun = true;
    expect(run(f, 1, () => cellCentre(free))).toContain('slip');
    expect([f.progress, starsOf(f)]).toEqual([0, 2]);
    const paste = createFine('fill', 'filling', 2, 1, true);
    const spot = cellCentre(paste.job.indexOf(true));
    expect(run(paste, 9, () => spot).filter((n) => n === 'spill')).toHaveLength(1);
  });

  it('a calm beam catches a germ, a released one recovers, friends complain and stay', () => {
    const f = createFine('hunt', 'loupe', 4, 1, true);
    const [germ, friend] = [f.critters.find((c) => !c.good)!, f.critters.find((c) => c.good)!];
    run(f, 0.8, () => germ);
    const { life } = germ;
    expect(life).toBeLessThan(0.7);
    run(f, 1, () => null);
    expect(germ.life).toBeGreaterThan(life);
    expect(run(f, 1.8, () => germ)).toContain('caught');
    expect(run(f, 1, () => friend)).toContain('friend');
    expect(friend.gone).toBe(false);
  });

  it('hasty movements scare germs away', () => {
    const f = createFine('hunt', 'loupe', 4, 1, true);
    const germ = f.critters.find((c) => !c.good && Math.hypot(c.x, c.y) < 90)!;
    const tip = { x: germ.x + 60, y: germ.y };
    run(f, 0.3, () => tip, 900);
    expect(Math.hypot(germ.x - tip.x, germ.y - tip.y)).toBeGreaterThan(85);
  });

  it('the x-ray beeps faster close to the target and needs a calm hand', () => {
    const f = createFine('scan', 'xray', 4, 1, true);
    const beeps = (dx: number): number => run(structuredClone(f), 1.5, () => ({ x: f.target.x + dx, y: f.target.y }), 900).filter((n) => n === 'ping').length;
    expect(beeps(20)).toBeGreaterThan(beeps(300) * 2);
    expect(run(f, 1.5, () => f.target, 900)).not.toContain('done');
  });

  it('the x-ray has several places to find, on the tricky level one more', () => {
    for (const [hard, places] of [[false, 3], [true, 4]] as const) {
      const f = createFine('scan', 'xray', 6, 1, hard);
      expect(run(f, 40, () => f.target).filter((n) => n === 'found' || n === 'done')).toEqual([...Array<string>(places - 1).fill('found'), 'done']);
    }
  });

  it('merely holding on does not earn all stars', () => {
    const f = createFine('scrub', 'brush', 3, 1, false);
    run(f, 160, () => ({ x: 0, y: 0 }), 0, 0.35);
    expect(starsOf(f)).toBe(2);
  });

  it('the syringe only works inside the wandering circle', () => {
    const f = createFine('steady', 'syringe', 4, 1, true);
    run(f, 1, steadyAt);
    const { held } = f;
    expect(held).toBeGreaterThan(0.04);
    expect(run(f, 1, (x) => ({ x: steadyAt(x).x + 140, y: 0 }))).toContain('astray');
    expect(f.held).toBe(held);
  });
});

describe('loupe in the game', () => {
  const at = (problem: ProblemId, tool: ToolId): { d: Driver; i: number } => {
    const d = new Driver(3, [problem, 'stuck']).ready();
    const i = d.firstSick(() => true, problem);
    return { d: d.hold(tool, () => d.tooth(i), 1.2), i };
  };

  it('opens at the tooth, keeps the work when interrupted and goes on', () => {
    const { d, i } = at('cavity', 'drill');
    expect([d.s.closeup, d.has('fineOpened')]).toEqual([i, true]);
    const { progress } = d.s.teeth[i]!;
    expect(progress).toBeGreaterThan(0.02);
    d.do({ type: 'returnTool' });
    expect([d.s.closeup, d.s.teeth[i]!.progress]).toEqual([null, progress]);
    d.hold('drill', () => d.tooth(i), 40);
    expect([d.s.closeup, d.s.teeth[i]!.step, d.has('fineDone')]).toEqual([null, 1, true]);
  });

  it('a finger left on the glass after the work does no harm', () => {
    const { d, i } = at('cavity', 'drill');
    d.work('drill', i);
    const start = d.log.findIndex((e) => e.type === 'fineDone');
    expect(d.s.stars).toHaveLength(1);
    const e = new Driver(3, ['cavity', 'stuck']).ready();
    e.hold('drill', () => e.tooth(i), 40);
    expect(start).toBeGreaterThan(0);
    expect(e.has('fineDone')).toBe(true);
    expect(e.log.filter((x) => x.type === 'reaction' || x.type === 'wrongTool')).toEqual([]);
  });

  it('a tongue sticking out does not disturb upper teeth', () => {
    for (let seed = 1; seed < 8; seed++) {
      const d = new Driver(seed, ['cavity', 'plaque']).ready();
      const i = d.s.teeth.findIndex((t, k) => k < 8 && t.problem);
      d.do({ type: 'order', order: 'tongueOut' }).wait(0.8);
      d.hold(d.s.teeth[i]!.problem === 'cavity' ? 'drill' : 'toothpaste', () => d.tooth(i), 1);
      expect(d.log.filter((e) => e.type === 'fineClosed')).toEqual([]);
    }
  });

  it('the patient holds still and closes the mouth only when told', () => {
    const { d } = at('cavity', 'drill');
    d.do({ type: 'pointer', x: 600, y: 200, down: false }).wait(40);
    expect([d.s.closeup === null, d.has('fidget')]).toEqual([false, false]);
    d.do({ type: 'order', order: 'mouthClose' }).wait(0.1);
    expect(d.s.closeup).toBe(null);
  });

  it('does not open for the wrong tool', () => expect(at('plaque', 'brush').d.s.closeup).toBe(null));
  it('opens on lips as well, with a closed mouth too', () => {
    const d = new Driver(1, ['chappedLips']).lights();
    d.hold('brush', () => d.tooth(17), 0.8);
    expect(d.s.closeup).toBe(17);
  });
});
