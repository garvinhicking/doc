import { describe, expect, it } from 'vitest';
import { nextStep } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import { HICCUP_BEAT, SURPRISE_IDS, type SurpriseId, drawSurprise, germAt, germUnder } from '../../src/core/surprises';
import type { Surprise } from '../../src/core/surprises';
import { Driver } from '../support/play';

/** First step done, so the surprise has just begun. */
function surprised(id: SurpriseId): Driver {
  const d = new Driver(3, ['cavity', 'plaque'], undefined, undefined, id).ready();
  const i = d.firstSick();
  while (d.s.teeth[i]!.step === 0) {
    expect(d.has('surpriseStarted')).toBe(false);
    d.hold('drill', () => d.tooth(i), 0.5);
  }
  return d.wait(0.1);
}

describe('surprises', () => {
  it('start with the third patient, not always, never twice in a row', () => {
    const rng = new Rng({ rngState: 4 });
    expect([drawSurprise(rng, 1, null), drawSurprise(rng, 2, null)]).toEqual([null, null]);
    const drawn = Array.from({ length: 200 }, () => drawSurprise(rng, 5, 'germs')?.id ?? null);
    expect(drawn).toContain(null);
    expect(drawn).not.toContain('germs');
    expect(drawn).toEqual(expect.arrayContaining(['blackout', 'hiccups']));
  });

  it.each(SURPRISE_IDS)('%s can be solved by following the help', (id) => {
    const d = surprised(id);
    expect(d.has('surpriseStarted')).toBe(true);
    d.autoplay();
    expect(d.s.phase).toBe('party');
    expect(d.log.find((e) => e.type === 'surpriseOver')).toMatchObject({ surprise: id, solved: true });
  });

  it('blackout switches everything off until the last lamp is back', () => {
    const d = surprised('blackout');
    expect(d.s.lamps.some((l) => l.on)).toBe(false);
    d.do({ type: 'toggleLamp', lamp: 0 }, { type: 'toggleLamp', lamp: 1 }).wait(0.1);
    expect(d.has('surpriseOver')).toBe(false);
    d.do({ type: 'toggleLamp', lamp: 2 }).wait(0.1);
    expect(d.has('surpriseOver')).toBe(true);
  });

  it('nobody can treat in the dark', () => {
    const d = surprised('blackout');
    const i = d.firstSick();
    d.hold('shower', () => d.tooth(i), 1);
    expect([d.s.teeth[i]!.progress, d.has('blind')]).toEqual([0, true]);
  });

  it('waits until the fact about a healed tooth was read', () => {
    const d = new Driver(3, ['cavity', 'plaque'], undefined, undefined, 'germs').ready();
    const i = d.firstSick();
    (d.s.teeth[i] as { step: number }).step = 3;
    while (!d.s.teeth[i]!.healed) d.hold('filling', () => d.tooth(i), 0.5);
    expect(d.wait(3).has('surpriseStarted')).toBe(false);
    expect(d.wait(2).has('surpriseStarted')).toBe(true);
  });

  it('germs stay above the mouth, can be hit and give up in the end', () => {
    const d = surprised('germs');
    const surprise = d.s.surprise as Surprise;
    for (const germ of surprise.germs) for (let t = 0; t < 16; t += 0.1) {
      const p = germAt(germ, t);
      expect(Math.abs(p.x) <= 250 && p.y > 180 && p.y < 470).toBe(true);
    }
    expect(germUnder(surprise, germAt(surprise.germs[1]!, d.s.time - surprise.startedAt), d.s.time)).toBeGreaterThanOrEqual(0);
    expect(germUnder(surprise, { x: 0, y: 700 }, d.s.time)).toBe(-1);
    d.wait(17);
    expect(d.log.find((e) => e.type === 'surpriseOver')).toMatchObject({ solved: false });
    expect(nextStep(d.s).type).not.toBe('germ');
  });

  it('the drill goes on while germs are caught', () => {
    const d = surprised('germs');
    const i = d.firstSick();
    d.hold('shower', () => { d.game.dispatch({ type: 'tapGerm', germ: 0 }); return d.tooth(i); }, 0.8);
    expect([d.s.teeth[i]!.progress > 0.04, d.has('germCaught')]).toEqual([true, true]);
  });

  it('hiccups make the head jump until two swallows', () => {
    const d = surprised('hiccups');
    let top = 0;
    d.wait(HICCUP_BEAT * 2, () => { top = Math.min(top, d.s.patient.head.y); });
    expect([top < -35, d.has('hiccup')]).toEqual([true, true]);
    d.do({ type: 'order', order: 'swallow' }, { type: 'order', order: 'swallow' });
    expect([d.has('surpriseOver'), d.has('swallowedEarly')]).toEqual([false, true]);
    d.wait(HICCUP_BEAT).do({ type: 'order', order: 'swallow' });
    expect(d.has('surpriseOver')).toBe(true);
  });
});
