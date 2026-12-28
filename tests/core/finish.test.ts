import { describe, expect, it } from 'vitest';
import { MOUTH_PROBLEMS } from '../../src/core/content';
import { nextStep } from '../../src/core/game';
import { MOUTH, toScenePoint } from '../../src/core/geometry';
import { BLEACH_FROM, type Look, createLook, isChild, stainOf } from '../../src/core/look';
import { Rng } from '../../src/core/rng';
import { Driver } from '../support/play';

describe('the last step of a visit', () => {
  it('nobody leaves without clean teeth, and a little or a lot of colour decides how', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 14; seed++) {
      const d = new Driver(seed, ['stuck']);
      expect(d.s.teeth[MOUTH]!.problem).toBe(null);
      d.autoplay();
      const all = d.s.teeth[MOUTH]!;
      expect([d.s.phase, all.healed, d.log.filter((e) => e.type === 'finishing').length], `seed ${seed}`).toEqual(['party', true, 1]);
      expect(all.problem).toBe(stainOf(d.s.patient.look as Look) < BLEACH_FROM ? 'dull' : 'yellow');
      seen.add(all.problem!);
    }
    expect([...seen].sort()).toEqual([...MOUTH_PROBLEMS].sort());
  });
  it('comes after everything else and asks for its tool', () => {
    const d = new Driver(3, ['stuck']).ready();
    Object.assign(d.s.teeth.find((t) => t.problem)!, { step: 1 });
    while (!d.has('finishing')) d.hold('floss', () => d.tooth(d.s.teeth.findIndex((t) => t.problem === 'stuck')), 0.5);
    expect(d.s.partyAt).toBe(Infinity);
    d.wait(1);
    while (nextStep(d.s).type === 'order') d.do({ type: 'order', order: (nextStep(d.s) as { order: 'aah' }).order }).wait(0.5);
    expect(['tooth', 'tray']).toContain(nextStep(d.s).type);
    expect(nextStep(d.s)).toMatchObject({ tooth: MOUTH });
  });
  it('the finger that healed the last tooth may stay where it is', () => {
    const d = new Driver(3, ['broken']).ready();
    const i = d.s.teeth.findIndex((t) => t.problem);
    // The last step is a plain one here, so the finger simply rests until it is done.
    Object.assign(d.s.teeth[i]!, { problem: 'gums', step: 1 });
    d.do({ type: 'takeTool', tool: 'mouthwash' });
    const p = toScenePoint(d.tooth(i), d.s.patient.head);
    d.wait(12, () => d.game.dispatch({ type: 'pointer', ...p, down: true }));
    expect(d.has('finishing')).toBe(true);
    expect([d.has('wrongTool'), d.s.teeth[MOUTH]!.misses, d.s.closeup]).toEqual([false, 0, null]);
  });
  it('a tongue that was treated last goes back in by itself', () => {
    const d = new Driver(3, ['coatedTongue']);
    d.autoplay();
    expect(d.s.phase).toBe('party');
    const at = d.log.findIndex((e) => e.type === 'finishing');
    expect(at).toBeGreaterThan(0);
    expect(d.log.slice(at).some((e) => e.type === 'orderGiven' && e.order === 'tongueIn')).toBe(false);
  });
  it('children are never bleached', () => {
    let yellow = 0;
    for (let i = 0; i < 400; i++) {
      const look = createLook(Rng.fromSeed(i));
      if (stainOf(look) < BLEACH_FROM) continue;
      yellow++;
      expect(isChild(look.kind)).toBe(false);
    }
    // Often enough to see it, still something special.
    expect(yellow).toBeGreaterThan(60);
    expect(yellow).toBeLessThan(240);
  });
  it('an exercise with another problem does not ask for it', () => {
    const d = new Driver(7).do({ type: 'practice', level: 'easy', problem: 'stuck' });
    d.autoplay();
    expect([d.s.phase, d.s.teeth[MOUTH]!.problem]).toEqual(['party', null]);
  });
});
