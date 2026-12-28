import { describe, expect, it } from 'vitest';
import { LIP_PROBLEMS, PROBLEMS, SPECIAL_SPOTS, TONGUE_PROBLEMS, TOOLS, TRAYS, PINNED, type ProblemId, type ToolId } from '../../src/core/content';
import { isSoaked, neededTool, nextStep, remainingTeeth } from '../../src/core/game';
import { LIPS, NOSE, TONGUE, TOOTH_COUNT, contactAt, isUpper, toothBox } from '../../src/core/geometry';
import { Driver } from '../support/play';

const CHEEK = { x: -230, y: 450 };

/** Holds a tool on a tooth and repeats "aah" whenever the patient fidgets. */
function treat(d: Driver, tooth: number, tool: ToolId, seconds: number): void {
  d.do({ type: 'order', order: tooth === TONGUE ? 'tongueOut' : 'aah' }).wait(0.8);
  d.hold(tool, () => d.tooth(tooth), seconds);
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
    expect(progress).toBeGreaterThan(0.1);
    d.wait(1);
    expect([d.s.teeth[i]!.progress, d.s.tool.active]).toEqual([progress, 'drill']);
  });
});

describe('treatment', () => {
  it.each(Object.keys(PROBLEMS) as ProblemId[])('heals %s in the right order', (problem) => {
    const d = new Driver(1, [problem, problem === 'stuck' ? 'cavity' : 'stuck']).ready();
    const i = d.firstSick(undefined, problem);
    const left = remainingTeeth(d.s);
    for (const step of PROBLEMS[problem]) step.fine ? d.work(step.tool, i) : treat(d, i, step.tool, step.seconds + 0.1);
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
  it('spreads three to five different problems over both jaws and uses every problem', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 25; seed++) {
      const d = new Driver(seed);
      for (let patient = 0; patient < 4; patient++) {
        const sick = d.s.teeth.flatMap((t, spot) => (t.problem ? [{ spot, problem: t.problem }] : []));
        expect(sick.length >= 3 && sick.length <= 5).toBe(true);
        if (!d.s.patient.look.guise) expect(new Set(sick.map((x) => x.problem)).size).toBe(sick.length);
        expect(sick.some((x) => isUpper(x.spot)) && sick.some((x) => !isUpper(x.spot) && x.spot < TOOTH_COUNT)).toBe(true);
        for (const { spot, problem } of sick) {
          expect(spot === TONGUE).toBe(TONGUE_PROBLEMS.includes(problem));
          expect(spot === LIPS).toBe(LIP_PROBLEMS.includes(problem));
          if (patient) seen.add(problem);
        }
        expect(d.autoplay(), `seed ${seed}, patient ${patient}`).toBeLessThan(300);
        d.wait(3.1).do({ type: 'nextPatient' });
      }
    }
    for (const problem of Object.keys(PROBLEMS)) if (!(problem in SPECIAL_SPOTS)) expect(seen).toContain(problem);
  });

  it('gives every tool but the razor a job', () => {
    const used = new Set(Object.values(PROBLEMS).flatMap((chain) => chain.map((step) => step.tool)));
    // Suction works on drool, the razor on beards.
    expect(Object.keys(TOOLS).filter((t) => !used.has(t as ToolId)).sort()).toEqual(['razor', 'suction']);
  });
});

describe('tongue and lips', () => {
  it('asks for the tongue and only then treats it', () => {
    const d = new Driver(1, ['coatedTongue']).ready();
    d.hold('tongueCleaner', () => d.tooth(TONGUE), 0.5);
    expect([d.s.teeth[TONGUE]!.progress, nextStep(d.s)]).toEqual([0, { type: 'order', order: 'tongueOut' }]);
    treat(d, TONGUE, 'tongueCleaner', 0.5);
    expect(d.s.teeth[TONGUE]!.progress).toBeGreaterThan(0.1);
  });

  it.each([true, false])('treats lips with an open mouth: %s', (open) => {
    const d = new Driver(1, ['dryLips']).lights();
    if (open) d.do({ type: 'order', order: 'aah' }).wait(0.6);
    d.hold('lipBalm', () => d.tooth(LIPS), 0.8);
    expect([d.s.teeth[LIPS]!.progress > 0.3, d.has('reaction')]).toEqual([true, false]);
  });
});

it('the injection takes the fear away', () => {
  const d = new Driver(1, ['rotten']).ready();
  const i = d.firstSick(undefined, 'rotten');
  d.work('syringe', i);
  const { fear } = d.s.patient;
  treat(d, i, 'pliers', 0.8);
  expect([d.s.teeth[i]!.progress > 0.5, d.s.patient.fear]).toEqual([true, fear]);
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
    treat(d, low, 'shower', 1.5);
    d.wait(30, () => d.s.patient.mouthWanted && !d.s.patient.tongueWanted || d.game.dispatch({ type: 'order', order: 'aah' }));
    expect([d.s.patient.drooling, isSoaked(d.s, low)]).toEqual([true, true]);
    d.do({ type: 'order', order: 'aah' }).wait(0.6).hold('dryer', () => d.tooth(low), 0.4);
    const wet = d.s.teeth[low]!.progress;
    d.do({ type: 'order', order: 'swallow' }, { type: 'order', order: 'aah' }).wait(1.2).hold('dryer', () => d.tooth(low), 0.4);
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

describe('whole treatment', () => {
  it('is always solvable by following the help, for several patients', () => {
    for (let seed = 0; seed < 60; seed++) {
      const d = new Driver(seed);
      expect(d.autoplay(), `seed ${seed}`).toBeLessThan(300);
      expect([d.s.phase, remainingTeeth(d.s), nextStep(d.s).type]).toEqual(['party', 0, 'none']);
      const look = d.s.patient.look;
      d.do({ type: 'takeTool', tool: 'drill' }, { type: 'nextPatient' });
      expect([d.s.tool.active, d.s.patientNumber]).toEqual([null, 1]);
      d.wait(3.1).do({ type: 'nextPatient' });
      expect([d.s.phase, d.s.patientNumber, d.s.lamps.every((l) => l.on && l.aligned)]).toEqual(['lights', 2, false]);
      expect([d.s.patient.look.guise, d.s.patient.look.kind]).not.toEqual([look.guise, look.kind]);
    }
  });
});
