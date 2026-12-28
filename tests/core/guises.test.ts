import { describe, expect, it } from 'vitest';
import { GUISES, GUISE_IDS, type GuiseId } from '../../src/core/guises';
import { Driver } from '../support/play';

const guest = (guise: GuiseId, seed = 1): Driver => new Driver(seed, undefined, undefined, guise);

describe('fun characters', () => {
  it('visit between humans and never return before all were there', () => {
    let [fun, plain] = [0, 0];
    for (let seed = 1; seed <= 8; seed++) {
      const d = new Driver(seed);
      const visits: (GuiseId | null)[] = [];
      for (let i = 0; i < 45; i++) {
        visits.push(d.s.patient.look.guise);
        // Only who comes matters here; whole visits are played in the long rounds.
        Object.assign(d.s, { phase: 'party', partyAt: d.s.time - 9, canContinue: true });
        d.do({ type: 'nextPatient' });
        expect(d.s.patientNumber).toBe(i + 2);
      }
      expect(visits[0]).toBe(null);
      const guests = visits.filter((g) => g !== null);
      expect(new Set(guests.slice(0, 11)).size).toBe(Math.min(11, guests.length));
      fun += guests.length;
      plain += visits.length - guests.length;
    }
    // A fifth to a half of all visits, whatever the dice say.
    expect(fun / (fun + plain)).toBeGreaterThan(0.2);
    expect(fun / (fun + plain)).toBeLessThan(0.5);
  });

  it.each(GUISE_IDS)('%s brings its own problems and is healed by following the help', (guise) => {
    for (const seed of [1, 2, 3]) {
      const d = guest(guise, seed);
      const problems = d.s.teeth.flatMap((t) => (t.problem ? [t.problem] : []));
      for (const own of GUISES[guise].problems) expect(problems).toContain(own);
      expect(d.autoplay()).toBeLessThan(300);
    }
  });

  it('lion roars when the mouth opens, but only then', () => {
    const d = guest('lion').ready();
    expect(d.log.filter((e) => e.type === 'quirk')).toHaveLength(1);
    expect(d.do({ type: 'order', order: 'aah' }).log.filter((e) => e.type === 'quirk')).toHaveLength(1);
  });

  it('dog only ever lets its tongue hang out', () => {
    const d = guest('dog').ready();
    for (let i = 0; i < 6; i++) d.wait(15).do({ type: 'order', order: 'aah' });
    const fidgets = d.log.filter((e) => e.type === 'fidget');
    expect(fidgets.length).toBeGreaterThan(4);
    expect(fidgets.every((e) => e.type === 'fidget' && e.what === 'tongue')).toBe(true);
  });

  it('cat purrs and calms down more than others', () => {
    const drop = (d: Driver): number => {
      const { fear } = d.ready().s.patient;
      return fear - d.do({ type: 'order', order: 'calm' }).s.patient.fear;
    };
    const cat = guest('cat');
    (cat.s.patient as { fear: number }).fear = 0.9;
    const human = new Driver();
    (human.s.patient as { fear: number }).fear = 0.9;
    expect(drop(cat)).toBeGreaterThan(drop(human) + 0.2);
    expect(cat.has('quirk')).toBe(true);
  });

  it('dinosaur cannot open its mouth around the bone', () => {
    const d = guest('dino').lights().do({ type: 'order', order: 'aah' }).wait(1);
    expect([d.s.obstacle?.id, d.s.patient.mouthOpen]).toEqual(['bone', 0]);
  });

  it('dog keeps its tongue in while a tool is at work', () => {
    const d = guest('dog').ready();
    d.do({ type: 'takeTool', tool: 'brush' }, { type: 'pointer', x: 600, y: 900, down: true }).wait(30);
    expect(d.has('fidget')).toBe(false);
    d.do({ type: 'pointer', x: 600, y: 900, down: false }).wait(0.1);
    expect(d.has('fidget')).toBe(true);
  });

  it('sloth moves in slow motion, falls asleep and wakes up on any order', () => {
    const d = guest('sloth').ready();
    expect(d.s.patient.mouthOpen).toBeLessThan(0.75);
    d.wait(20);
    expect([d.s.patient.asleep, d.s.patient.eyelids, d.s.patient.mouthOpen]).toEqual([true, 1, 0]);
    d.do({ type: 'order', order: 'aah' }).wait(1.5);
    expect([d.s.patient.asleep, d.s.patient.mouthOpen]).toEqual([false, 1]);
  });

  it('meerkat looks around, sniffs at tools and holds still for treatment', () => {
    const d = guest('meerkat').ready();
    const turns = new Set<number>();
    d.wait(6, () => turns.add(Math.sign(Math.round(d.s.patient.turn * 5))));
    expect(turns).toEqual(new Set([-1, 0, 1]));
    d.hold('brush', { x: 0, y: 640 }, 1);
    expect(d.has('quirk')).toBe(true);
    d.do({ type: 'pointer', x: 0, y: 640, down: true }).wait(0.5);
    expect(d.s.patient.turn).toBe(0);
  });

  it('vampire shies away from every lamp', () => {
    const d = guest('vampire').lights();
    expect(d.log.filter((e) => e.type === 'quirk')).toHaveLength(3);
  });

  it('pirate asks for gold', () => {
    expect(guest('pirate').lights().has('quirk')).toBe(true);
  });
});
