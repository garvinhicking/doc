import { describe, expect, it } from 'vitest';
import { PROBLEMS, TOOLS, TRAYS, type ToolId } from '../../src/core/content';
import { nextStep, remainingTeeth } from '../../src/core/game';
import { EYES, NOSE, isUpper } from '../../src/core/geometry';
import { Driver } from '../support/play';

const CHEEK = { x: -230, y: 450 };

/** Holds a tool on a tooth and repeats "aah" whenever the patient fidgets. */
function treat(d: Driver, tooth: number, tool: ToolId, seconds: number): void {
  d.do({ type: 'order', order: 'aah' }).wait(0.6);
  d.hold(tool, () => d.tooth(tooth), seconds);
}

describe('tools', () => {
  it('has 5 to 7 tools per tray and every needed tool', () => {
    for (const tray of TRAYS) expect(tray.length >= 5 && tray.length <= 7).toBe(true);
    for (const chain of Object.values(PROBLEMS)) for (const step of chain) expect(TRAYS.flat()).toContain(step.tool);
    expect(new Set(TRAYS.flat())).toEqual(new Set(Object.keys(TOOLS)));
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
    d.hold('drill', () => d.tooth(i), 0.5);
    const progress = d.s.teeth[i]!.progress;
    expect(progress).toBeGreaterThan(0.1);
    d.wait(1);
    expect([d.s.teeth[i]!.progress, d.s.tool.active]).toEqual([progress, 'drill']);
  });
});

describe('cavity', () => {
  it('heals in the right order with rising progress', () => {
    const d = new Driver().ready();
    const i = d.firstSick();
    const left = remainingTeeth(d.s);
    for (const step of PROBLEMS.cavity) treat(d, i, step.tool, step.seconds + 0.1);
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

    const d = new Driver().ready();
    const low = d.firstSick((t) => !isUpper(t));
    d.do({ type: 'order', order: 'tongueOut' }).wait(0.8).hold('drill', () => d.tooth(low), 0.4);
    expect(d.s.teeth[low]!.progress).toBe(0);
    d.do({ type: 'order', order: 'tongueIn' }).wait(0.8).hold('drill', () => d.tooth(low), 0.4);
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

describe('wrong use', () => {
  it('drill at the eye: eyes shut, head turned, more fear', () => {
    const d = new Driver().ready();
    const fear = d.s.patient.fear;
    d.hold('drill', EYES[0]!, 0.6);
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
    const d = new Driver().ready().hold('drill', EYES[0]!, 2.4);
    expect(d.log.filter((e) => e.type === 'reaction')).toHaveLength(1);
  });
});

describe('help', () => {
  it('points to lamps, order, tongue and tool', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'help' });
    expect(d.s.hint.step).toEqual({ type: 'lamp', lamp: 0, action: 'switch' });
    const t = new Driver().lights().do({ type: 'help' });
    expect(t.s.hint.step).toEqual({ type: 'order', order: 'aah' });
    t.do({ type: 'order', order: 'aah' }).wait(0.6).do({ type: 'takeTool', tool: 'brush' }, { type: 'help' });
    expect(t.s.hint.step).toEqual({ type: 'tooth', tooth: t.firstSick(), tool: 'drill' });
    expect(t.s.hint.until).toBeGreaterThan(t.s.time + 2);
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
      expect([d.s.phase, d.s.patientNumber, d.s.lamps.some((l) => l.on)]).toEqual(['lights', 2, false]);
      expect(d.s.patient.look.kind).not.toBe(look.kind);
    }
  });
});
