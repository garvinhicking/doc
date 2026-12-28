import { describe, expect, it } from 'vitest';
import { PROBLEMS, TOOLS, TRAYS, PINNED, type ProblemId, type ToolId } from '../../src/core/content';
import { isSoaked, neededTool, nextStep, remainingTeeth } from '../../src/core/game';
import { LIPS, NOSE, TONGUE, TOOTH_COUNT, contactAt, isUpper, toothBox } from '../../src/core/geometry';
import { Driver } from '../support/play';

const CHEEK = { x: -230, y: 450 };

/** Holds a tool on a tooth and repeats "aah" whenever the patient fidgets. */
function treat(d: Driver, tooth: number, tool: ToolId, seconds: number): void {
  const order = tooth === TONGUE ? 'tongueOut' : 'aah';
  d.do({ type: 'order', order }).wait(0.8);
  const from = d.s.teeth[tooth]!.step;
  for (let left = seconds; left > 1e-6 && d.s.teeth[tooth]!.step === from && !d.s.teeth[tooth]!.healed; left -= 1) {
    const { mouthWanted, tongueWanted } = d.s.patient;
    if (!mouthWanted || tongueWanted !== (tooth === TONGUE)) d.do({ type: 'order', order }).wait(0.8);
    d.hold(tool, () => d.tooth(tooth), Math.min(1, left));
  }
}

function withLowerCavity(): Driver {
  for (let seed = 1; ; seed++) {
    const d = new Driver(seed);
    if (d.firstSick((t) => !isUpper(t)) >= 0) return d;
  }
}

describe('tools', () => {
  it('has 5 to 7 tools per tray and every needed tool', () => {
    for (const tray of TRAYS) expect(tray.length >= 5 && tray.length <= 7).toBe(true);
    for (const chain of Object.values(PROBLEMS)) for (const step of chain) expect([...PINNED, ...TRAYS.flat()]).toContain(step.tool);
    expect(new Set([...PINNED, ...TRAYS.flat()])).toEqual(new Set(Object.keys(TOOLS)));
  });

  it('swaps and returns', () => {
    const d = new Driver().ready().do({ type: 'takeTool', tool: 'drill' }, { type: 'takeTool', tool: 'brush' });
    expect(d.s.tool.active).toBe('brush');
    expect(d.log.filter((e) => e.type === 'toolReturned')).toEqual([{ type: 'toolReturned', tool: 'drill' }]);
    expect(d.do({ type: 'returnTool' }).s.tool.active).toBe(null);
  });

  it('stops working when released but stays active', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    d.hold('drill', () => d.tooth(i), 1.2);
    const progress = d.s.teeth[i]!.progress;
    expect(progress).toBeGreaterThan(0.03);
    d.wait(1);
    expect([d.s.teeth[i]!.progress, d.s.tool.active]).toEqual([progress, 'drill']);
  });
});

describe('treatment', () => {
  it.each(Object.keys(PROBLEMS) as ProblemId[])('heals %s in the right order', (problem) => {
    const d = new Driver(1, [problem, problem === 'stuck' ? 'cavity' : 'stuck']).ready();
    const i = d.firstSick(undefined, problem);
    const left = remainingTeeth(d.s);
    for (const step of PROBLEMS[problem]) {
      if (!step.fine && !step.game) { treat(d, i, step.tool, step.seconds + 1.5); continue; }
      d.do({ type: 'order', order: i === TONGUE ? 'tongueOut' : 'aah' }).wait(0.8).work(step.tool, i, 60);
    }
    expect(d.s.teeth[i]!.healed).toBe(true);
    expect(d.s.patient.mood).toBe('relieved');
    expect(remainingTeeth(d.s)).toBe(left - 1);
  });

  it('answers a wrong step kindly', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    const fear = d.s.patient.fear;
    treat(d, i, 'filling', 1);
    expect(d.has('wrongTool')).toBe(true);
    expect([d.s.teeth[i]!.step, d.s.teeth[i]!.progress, d.s.patient.fear]).toEqual([0, 0, fear]);
  });

  it('needs an open mouth and a tongue out of the way', () => {
    const closed = new Driver().lights();
    const i = closed.firstSick();
    closed.hold('drill', () => closed.tooth(i), 0.4);
    expect(closed.s.teeth[i]!.progress).toBe(0);

    const d = withLowerCavity().ready();
    const low = d.firstSick((t) => !isUpper(t));
    d.do({ type: 'order', order: 'tongueOut' }).wait(0.8).hold('drill', () => d.tooth(low), 0.4);
    expect(d.s.teeth[low]!.progress).toBe(0);
    d.do({ type: 'order', order: 'tongueIn' }).wait(0.8).hold('drill', () => d.tooth(low), 1.2);
    expect(d.s.teeth[low]!.progress).toBeGreaterThan(0);
  });

  it('keeps progress when the mouth closes', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    d.hold('drill', () => d.tooth(i), 0.8);
    const progress = d.s.teeth[i]!.progress;
    d.do({ type: 'order', order: 'mouthClose' }).wait(1);
    expect(d.s.teeth[i]!.progress).toBe(progress);
  });
});

describe('diagnosis', () => {
  it('gives every tool but the razor a job', () => {
    const used = new Set(Object.values(PROBLEMS).flatMap((chain) => chain.map((step) => step.tool)));
    // Suction works on drool, the razor on beards, and the mirror is only for looking.
    expect(Object.keys(TOOLS).filter((t) => !used.has(t as ToolId)).sort()).toEqual(['mirror', 'razor', 'suction']);
  });
});

describe('tongue and lips', () => {
  it('asks for the tongue and only then treats it', () => {
    const d = new Driver(1, ['coatedTongue']).ready();
    d.hold('tongueCleaner', () => d.tooth(TONGUE), 0.5);
    expect([d.s.teeth[TONGUE]!.progress, nextStep(d.s)]).toEqual([0, { type: 'order', order: 'tongueOut' }]);
    treat(d, TONGUE, 'tongueCleaner', 0.5);
    expect([d.s.closeup, d.s.teeth[TONGUE]!.progress]).toEqual([TONGUE, 0]);
    d.hold('tongueCleaner', () => d.tooth(TONGUE), 3);
    expect(d.s.teeth[TONGUE]!.progress).toBeGreaterThan(0.05);
    // Without the tongue there is nothing to look at.
    d.do({ type: 'order', order: 'tongueIn' }).wait(0.1);
    expect(d.s.closeup).toBeNull();
  });

  it.each([true, false])('treats lips with an open mouth: %s', (open) => {
    const d = new Driver(1, ['dryLips']).lights();
    if (open) d.do({ type: 'order', order: 'aah' }).wait(0.6);
    d.hold('lipBalm', () => d.tooth(LIPS), 4);
    expect([d.s.closeup, d.s.teeth[LIPS]!.progress > 0.1, d.has('reaction')]).toEqual([LIPS, true, false]);
  });
});

it('the injection takes the fear away', () => {
  const d = new Driver(1, ['rotten']).ready();
  const i = d.firstSick(undefined, 'rotten');
  d.work('syringe', i);
  const { fear } = d.s.patient;
  d.wait(0.3).hold('pliers', () => d.tooth(i), 0.8).play(4);
  expect([d.s.teeth[i]!.step, d.s.patient.fear]).toEqual([2, fear]);
});

describe('wrong use', () => {
  it('drill at the eye: eyes shut, head turned, more fear', () => {
    const d = new Driver().ready();
    const fear = d.s.patient.fear;
    d.hold('drill', d.eye(0), 0.6);
    const p = d.s.patient;
    expect(p.fear).toBeGreaterThan(fear);
    expect(p.eyelids).toBe(1);
    expect(Math.abs(p.turn)).toBeGreaterThan(0.5);
    expect(['scared', 'sad', 'angry']).toContain(p.mood);
  });

  it('water in the face: eyes and mouth shut, dripping', () => {
    const d = new Driver().ready().hold('shower', CHEEK, 1.2);
    expect([d.s.patient.eyelids, d.s.patient.mouthWanted]).toEqual([1, false]);
    expect(d.s.patient.wetUntil).toBeGreaterThan(d.s.time + 3);
  });

  it('brush on the nose tickles without fear', () => {
    const d = new Driver().ready();
    const fear = d.s.patient.fear;
    d.hold('brush', NOSE, 0.7);
    expect([d.s.patient.mood, d.s.patient.fear]).toEqual(['tickled', fear]);
  });

  it('drill on a healthy tooth, but not when passing the chin', () => {
    const d = new Driver().ready();
    d.hold('drill', { x: 0, y: 795 }, 0.3);
    expect(d.has('reaction')).toBe(false);
    d.hold('drill', () => d.tooth(d.s.teeth.findIndex((t) => !t.problem)), 0.8);
    expect(d.has('reaction')).toBe(true);
  });

  it('has a grace period', () => {
    const d = new Driver().ready();
    d.hold('drill', d.eye(0), 2.4);
    expect(d.log.filter((e) => e.type === 'reaction')).toHaveLength(1);
  });
});

describe('forgiving touch', () => {
  it.each([-0.4, 0, 0.4])('treats the tooth under the finger, wherever it is hit (%f)', (part) => {
    for (let seed = 0; seed < 40; seed++) {
      const d = new Driver(seed).ready();
      const sick = d.s.teeth.flatMap((t, i) => (t.problem && i < TOOTH_COUNT ? [i] : []));
      for (const tooth of sick) {
        const box = toothBox(tooth, 1);
        const finger = { x: box.x, y: box.y + part * box.height };
        // Even a neighbour that waits for this tool must not steal it.
        const contact = contactAt({ eyes: [], tip: { x: finger.x, y: finger.y - 70 }, finger, open: 1, tongueOut: 0, sick, waiting: sick.filter((i) => i !== tooth) });
        expect(contact, `seed ${seed}`).toEqual({ kind: 'tooth', tooth });
      }
    }
  });

  it('still hits the tooth at the tip when the finger is in the gap', () => {
    for (let tooth = 0; tooth < 16; tooth++) {
      const tip = toothBox(tooth, 1);
      expect(contactAt({ eyes: [], tip, finger: { x: tip.x, y: tip.y + 70 }, open: 1, tongueOut: 0, sick: [tooth], waiting: [] })).toEqual({ kind: 'tooth', tooth });
    }
  });

  it('does not complain right after success, only after lifting and trying again', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    d.work('drill', i);
    expect([d.s.teeth[i]!.step, d.has('wrongTool'), d.has('reaction')]).toEqual([1, false, false]);
    d.hold('drill', () => d.tooth(i), 0.6);
    expect(d.has('wrongTool')).toBe(true);
  });

  it('allows slipping to a neighbour for a moment', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    const healthy = d.s.teeth.findIndex((t) => !t.problem);
    let steps = 0;
    d.hold('drill', () => d.tooth(steps++ < 120 ? i : healthy), 1.3);
    expect(d.has('reaction')).toBe(false);
  });
});

describe('drool and light', () => {
  it('drool slows drying of lower teeth until swallowed', () => {
    const d = withLowerCavity().ready();
    const low = d.firstSick((t) => !isUpper(t));
    d.work('drill', low);
    d.work('shower', low);
    d.wait(30, () => d.s.patient.mouthWanted && !d.s.patient.tongueWanted || d.game.dispatch({ type: 'order', order: 'aah' }));
    expect([d.s.patient.drooling, isSoaked(d.s, low)]).toEqual([true, true]);
    d.do({ type: 'order', order: 'aah' }).wait(0.6).hold('dryer', () => d.tooth(low), 2);
    const wet = d.s.teeth[low]!.progress;
    d.do({ type: 'order', order: 'swallow' }, { type: 'order', order: 'aah' }).wait(1.2).hold('dryer', () => d.tooth(low), 2);
    expect(d.s.teeth[low]!.progress - wet).toBeGreaterThan(wet * 2);
  });

  it('help points to a lamp switched off during treatment', () => {
    const d = new Driver().ready().do({ type: 'toggleLamp', lamp: 2 }, { type: 'help' });
    expect(d.s.hint.step).toEqual({ type: 'lamp', lamp: 2, action: 'switch' });
  });
  it('closed eyes keep the patient calm while drilling', () => {
    const fearAfter = (closed: boolean) => {
      const d = new Driver().ready();
      if (closed) d.do({ type: 'order', order: 'eyesClose' });
      const before = d.s.patient.fear;
      return d.hold('drill', () => d.tooth(d.firstSick()), 2.5).s.patient.fear - before;
    };
    expect([fearAfter(true), fearAfter(false) > 0.1]).toEqual([0, true]);
  });
});

describe('help', () => {
  it('points to lamps, order, tongue and tool', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'help' });
    expect(d.s.hint.step).toEqual({ type: 'lamp', lamp: 0, action: 'switch' });
    const t = new Driver().lights().do({ type: 'help' });
    expect(t.s.hint.step).toEqual({ type: 'order', order: 'aah' });
    t.do({ type: 'order', order: 'aah' }).wait(0.6).do({ type: 'takeTool', tool: 'suction' }, { type: 'help' });
    expect(t.s.hint.step).toEqual({ type: 'tooth', tooth: t.s.teeth.findIndex((x) => x.problem), tool: neededTool(t.s.teeth.find((x) => x.problem)!) });
    expect(t.s.hint.until).toBeGreaterThan(t.s.time + 2);
  });
  it('that is always on follows every step without a word and goes at once', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'help', steady: true });
    expect(d.s.hint.step).toEqual({ type: 'lamp', lamp: 0, action: 'switch' });
    d.do({ type: 'toggleLamp', lamp: 0 }).wait(0.25).do({ type: 'help', steady: true });
    expect(d.s.hint.step).toEqual({ type: 'lamp', lamp: 1, action: 'switch' });
    expect(d.s.hint.until).toBeLessThan(d.s.time + 0.5);
    d.wait(0.5);
    expect(d.s.hint.until).toBeLessThan(d.s.time);
  });
});
