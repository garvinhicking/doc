import { describe, expect, it } from 'vitest';
import { Belly, nextCure } from '../../src/core/belly';
import { Clinic } from '../../src/core/clinic';
import { glowingTooth, isSecret, neededTool, nextStep, toolNow } from '../../src/core/game';
import { TOOTH_COUNT, type Side, hookSpot, toScenePoint } from '../../src/core/geometry';
import { laidOut, rulesOf } from '../../src/core/level';
import { Race } from '../../src/core/race';
import { Salon } from '../../src/core/salon';
import { TRAUMA } from '../../src/core/trauma';
import { Driver } from '../support/play';

const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
const simple = (seed: number, problems?: ConstructorParameters<typeof Driver>[1]): Driver => { const d = new Driver(seed, problems); d.do({ type: 'level', level: 'simple' }); d.lights().do({ type: 'level', level: 'simple' }); return d; };

describe('what lies ready', () => {
  it('is the tool of the next step and the one in the hand, once', () => {
    expect(laidOut('drill', null)).toEqual(['drill']);
    expect(laidOut('drill', 'drill')).toEqual(['drill']);
    expect(laidOut('drill', 'brush')).toEqual(['brush', 'drill']);
    expect(laidOut(null, null)).toEqual([]);
  });
  it('is nothing at the dentist until the mouth is open', () => {
    const d = simple(1, ['cavity']);
    expect([nextStep(d.s).type, toolNow(d.s)]).toEqual(['order', null]);
    d.do({ type: 'order', order: 'aah' }).wait(0.6);
    expect(toolNow(d.s)).toBe(neededTool(d.s.teeth.find((t) => t.problem)!));
  });
  it.each(['simple', 'easy', 'tricky'] as const)('%s has the rules of its kind', (level) => expect(rulesOf(level)).toBe(level === 'tricky' ? 'tricky' : 'easy'));
});

describe('another level in the middle of a visit', () => {
  it('dentist: keeps the work and tells or hides the solution at once', () => {
    const d = new Driver(2, ['cavity']).ready();
    d.do({ type: 'level', level: 'tricky' });
    const i = d.s.teeth.findIndex((t) => t.problem);
    expect(isSecret(d.s, i)).toBe(true);
    d.do({ type: 'level', level: 'easy' });
    expect(isSecret(d.s, i)).toBe(false);
    expect(d.s.phase).toBe('treat');
  });
  it('clinic: the shelf gets more or fewer tools, what is in the hand stays', () => {
    for (const seed of seeds) {
      const clinic = new Clinic(TRAUMA, seed, { ailments: ['fracture'] });
      clinic.dispatch({ type: 'start', level: 'easy' });
      clinic.dispatch({ type: 'enter', zone: 'arm' });
      const few = clinic.state.tray.length;
      clinic.dispatch({ type: 'level', level: 'tricky' });
      expect(clinic.state.tray.length).toBeGreaterThan(few);
      const extra = clinic.state.tray.find((t) => !TRAUMA.ailments.fracture!.moves.some((m) => m.tool === t))!;
      clinic.dispatch({ type: 'takeTool', tool: extra });
      clinic.dispatch({ type: 'level', level: 'easy' });
      expect(clinic.state.tool.active).toBe(extra);
      expect(clinic.state.tray).toContain(extra);
      expect(clinic.state.tray).toHaveLength(few + 1);
    }
  });
  it('salon, tummy and race take it without losing anything', () => {
    const salon = new Salon(1);
    salon.dispatch({ type: 'start', level: 'easy' });
    const wishes = JSON.stringify(salon.state.wishes);
    salon.dispatch({ type: 'level', level: 'tricky' });
    expect([salon.state.level, JSON.stringify(salon.state.wishes)]).toEqual(['tricky', wishes]);
    const belly = new Belly(1);
    belly.dispatch({ type: 'start', level: 'easy' });
    const next = nextCure(belly.state);
    belly.dispatch({ type: 'level', level: 'tricky' });
    expect([belly.state.level, nextCure(belly.state)]).toEqual(['tricky', next]);
    const race = new Race(1);
    race.dispatch({ type: 'start', level: 'easy' });
    race.dispatch({ type: 'level', level: 'tricky' });
    // The track that has begun stays as it is.
    expect(race.state.level).toBe('easy');
  });
});

describe('patients with the simplest level', () => {
  it.each(seeds)('keep mouth and tongue still for half a minute (seed %i)', (seed) => {
    const d = simple(seed).do({ type: 'order', order: 'aah' });
    d.log.length = 0;
    d.wait(30);
    expect(d.has('fidget')).toBe(false);
  });
  it.each(['swallow', 'tongueIn', 'calm'] as const)('sit still after "%s" as well', (order) => {
    for (const seed of seeds) {
      const d = simple(seed).do({ type: 'order', order: 'aah' }).wait(28).do({ type: 'order', order });
      d.log.length = 0;
      d.wait(30);
      expect(d.has('fidget')).toBe(false);
    }
  });
  it('sit still as soon as it is chosen', () => {
    const d = new Driver(3).ready();
    d.do({ type: 'level', level: 'simple' });
    d.log.length = 0;
    d.wait(30);
    expect(d.has('fidget')).toBe(false);
  });
});

describe('sucker in the corner of the mouth', () => {
  const hang = (side: Side, off = 0): Driver => {
    const d = new Driver(4, ['cavity']).ready();
    d.do({ type: 'level', level: 'simple' }, { type: 'takeTool', tool: 'suction' });
    const at = toScenePoint(hookSpot(side, 1), d.s.patient.head);
    return d.do({ type: 'pointer', x: at.x + off, y: at.y, down: true }).do({ type: 'pointer', x: at.x + off, y: at.y, down: false }, { type: 'letGo' });
  };
  it.each([-1, 1] as const)('hangs at side %i and works on while another tool is used', (side) => {
    const d = hang(side, 30);
    expect([d.s.hook, d.s.tool.active, d.has('suckerHooked')]).toEqual([side, null, true]);
    d.do({ type: 'takeTool', tool: 'drill' }).wait(20);
    expect([d.s.hook, d.s.tool.active, d.s.patient.drooling]).toEqual([side, 'drill', false]);
    expect(d.s.patient.saliva).toBeLessThan(0.05);
  });
  it('stays in the hand if it is let go somewhere else', () => {
    const d = hang(1, -160);
    expect([d.s.hook, d.s.tool.active]).toEqual([null, 'suction']);
  });
  it.each(['mouthClose', 'swallow'] as const)('falls out with "%s"', (order) => {
    const d = hang(1).do({ type: 'order', order }).wait(0.6);
    expect(d.s.hook).toBeNull();
    expect(d.log).toContainEqual({ type: 'suckerGone', side: 1, fell: true });
  });
  it('falls out when the patient closes the mouth', () => {
    const d = hang(-1).do({ type: 'level', level: 'easy' });
    d.wait(120, () => { if (d.s.patient.tongueWanted) d.game.dispatch({ type: 'order', order: 'tongueIn' }); });
    expect(d.s.hook).toBeNull();
  });
  it('comes back when its empty place is tapped, and the hand keeps its tool', () => {
    const d = hang(1).do({ type: 'takeTool', tool: 'drill' }, { type: 'takeTool', tool: 'suction' });
    expect([d.s.hook, d.s.tool.active]).toEqual([null, 'drill']);
    expect(d.log).toContainEqual({ type: 'suckerGone', side: 1, fell: false });
    d.do({ type: 'takeTool', tool: 'suction' });
    expect(d.s.tool.active).toBe('suction');
  });
  it('is gone when somebody else sits in the chair', () => {
    const d = hang(1);
    d.do({ type: 'practice', level: 'easy', problem: 'plaque' });
    expect(d.s.hook).toBeNull();
  });
  it('cannot hang in a closed mouth, and nothing else can hang', () => {
    const d = new Driver(4, ['cavity']).lights().do({ type: 'takeTool', tool: 'suction' });
    const at = toScenePoint(hookSpot(1, 0), d.s.patient.head);
    d.do({ type: 'pointer', ...at, down: true }, { type: 'letGo' });
    expect(d.s.hook).toBeNull();
    const drill = new Driver(4, ['cavity']).ready().do({ type: 'takeTool', tool: 'drill' });
    drill.do({ type: 'pointer', ...toScenePoint(hookSpot(1, 1), drill.s.patient.head), down: false }, { type: 'letGo' });
    expect([drill.s.hook, drill.s.tool.active]).toEqual([null, 'drill']);
  });
});

describe('glowing gum with the simplest level', () => {
  const open = (seed: number, problems?: ConstructorParameters<typeof Driver>[1]): Driver => simple(seed, problems).do({ type: 'order', order: 'aah' }).wait(0.6);
  it.each(seeds)('is at the tooth of the next step until that is healed, then moves on (seed %i)', (seed) => {
    const d = open(seed, ['stuck', 'plaque', 'gums']);
    const met: number[] = [];
    for (let i = 0; i < 30 && d.s.teeth.some((t, k) => k < TOOTH_COUNT && t.problem && !t.healed); i++) {
      const tooth = glowingTooth(d.s);
      const step = nextStep(d.s);
      if (tooth === null) { if (step.type === 'order') d.do({ type: 'order', order: step.order }).wait(0.6); continue; }
      expect('tooth' in step && step.tooth).toBe(tooth);
      if (met.at(-1) !== tooth) met.push(tooth);
      d.work(neededTool(d.s.teeth[tooth]!)!, tooth).do({ type: 'returnTool' }).wait(0.1);
    }
    expect(met).toHaveLength(3);
    expect(new Set(met).size).toBe(3);
  });
  it('shows without help and stops at once with another level', () => {
    const d = open(1, ['cavity', 'gums']);
    expect(d.s.hint.until).toBeLessThanOrEqual(d.s.time);
    expect(glowingTooth(d.s)).not.toBeNull();
    for (const level of ['easy', 'tricky'] as const) expect(glowingTooth(d.do({ type: 'level', level }).s)).toBeNull();
  });
  it('waits while something else comes first', () => {
    const d = simple(1, ['cavity']);
    expect(glowingTooth(d.s)).toBeNull();
    d.do({ type: 'order', order: 'aah' }).wait(0.6);
    expect(glowingTooth(d.s)).not.toBeNull();
    d.do({ type: 'toggleLamp', lamp: 0 });
    expect(glowingTooth(d.s)).toBeNull();
    const blocked = new Driver(1, ['cavity'], 'duck').lights().do({ type: 'level', level: 'simple' });
    expect([nextStep(blocked.s).type, glowingTooth(blocked.s)]).toEqual(['obstacle', null]);
  });
  it.each([['coatedTongue', 'tongueOut'], ['dryLips', 'aah']] as const)('has nothing to say about %s', (problem, order) => {
    const d = simple(1, [problem]).do({ type: 'order', order }).wait(0.8);
    expect(nextStep(d.s)).toMatchObject({ type: 'tooth' });
    expect(glowingTooth(d.s)).toBeNull();
  });
  it('is hidden by loupe and mirror', () => {
    const d = open(1, ['cavity']);
    d.look('open');
    expect([d.s.mirror !== null, glowingTooth(d.s)]).toEqual([true, null]);
    d.look(null).do({ type: 'returnTool' });
    const tooth = glowingTooth(d.s)!;
    d.hold('drill', () => d.tooth(tooth), 0.5);
    expect([d.s.closeup, glowingTooth(d.s)]).toEqual([tooth, null]);
  });
});
