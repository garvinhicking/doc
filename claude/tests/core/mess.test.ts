import { describe, expect, it } from 'vitest';
import type { ProblemId } from '../../src/core/content';
import { NOSE } from '../../src/core/geometry';
import type { Look } from '../../src/core/look';
import { browPoint, createMess, earringPoint } from '../../src/core/mess';
import { Driver } from '../support/play';

const CHEEK = { x: -200, y: 420 };
const HAIR = { x: 60, y: 60 };

/** First seed whose patient fulfils the condition. */
function patient(test: (look: Look) => boolean, problems?: readonly ProblemId[]): Driver {
  for (let seed = 0; ; seed++) {
    const d = new Driver(seed, problems);
    if (test(d.s.patient.look as Look)) return d.ready();
  }
}
const mess = (d: Driver) => d.s.patient.mess;

describe('water and air', () => {
  it.each([['face', CHEEK], ['hair', HAIR]])('wets the hair via the %s, which keeps dripping', (_, at) => {
    const d = new Driver().ready().hold('shower', at, 1.5).wait(3);
    expect(mess(d).wet).toBeGreaterThan(0.8);
    expect(d.wait(60).s.patient.mess.wet).toBe(0);
  });

  it('blow-dries', () => {
    const d = new Driver().ready().hold('shower', HAIR, 1.5).hold('dryer', HAIR, 1.8);
    expect([mess(d).wet, mess(d).fluff > 0.8, d.log.some((e) => e.type === 'reaction' && e.tool === 'dryer')]).toEqual([0, true, false]);
  });

  it('washes off paint once, but no plaster', () => {
    const d = patient((l) => l.makeup !== null).hold('shower', CHEEK, 3).hold('shower', CHEEK, 1);
    expect([mess(d).makeup, d.log.filter((e) => e.type === 'washedOff')]).toEqual([0, [{ type: 'washedOff' }]]);
    expect(patient((l) => l.kidDetail === 'plaster').hold('shower', CHEEK, 3).has('washedOff')).toBe(false);
  });
});

describe('razor', () => {
  it.each(['mustache', 'goatee', 'handlebar', 'sideburns'] as const)('removes the %s without fear', (beard) => {
    const d = patient((l) => l.beard === beard);
    const { fear } = d.s.patient;
    d.hold('razor', beard === 'sideburns' ? { x: 250, y: 420 } : { x: 60, y: 488 }, 1.8);
    expect([mess(d).beard, d.s.patient.fear, d.has('shaved')]).toEqual([0, fear, true]);
  });

  it('removes one brow at a time', () => {
    const d = new Driver().ready();
    d.hold('razor', browPoint(d.s.patient.look as Look, 1), 1);
    expect([mess(d).brows, d.s.patient.mood]).toEqual([[1, 0], 'angry']);
  });
});

describe('pliers', () => {
  it('clip a single earring', () => {
    const d = patient((l) => l.earrings !== 'none');
    d.hold('pliers', earringPoint(d.s.patient.look as Look, 0), 0.6);
    expect([mess(d).earrings, d.has('clipped'), d.has('reaction')]).toEqual([[false, true], true, false]);
  });

  it('clip necklace and nose ring', () => {
    expect(mess(patient((l) => l.necklace !== 'none').hold('pliers', { x: 160, y: 772 }, 0.6)).necklace).toBe(false);
    expect(mess(patient((l) => l.necklace !== 'none').hold('pliers', { x: 35, y: 800 }, 0.6)).necklace).toBe(false);
    const d = patient((l) => l.piercing === 'nose').hold('pliers', NOSE, 0.6);
    expect([mess(d).piercing, d.has('reaction')]).toEqual([false, false]);
  });

  it('prefer a nose ring over the healthy tooth below the finger', () => {
    const d = patient((l) => l.piercing === 'nose', ['coatedTongue']).do({ type: 'takeTool', tool: 'pliers' });
    d.wait(0.6, () => d.game.dispatch({ type: 'pointer', x: 33 * d.s.patient.look.shape.nose + d.s.patient.head.x, y: 461 + d.s.patient.head.y, lift: 70, down: true }));
    expect([mess(d).piercing, d.has('reaction')]).toEqual([false, false]);
  });

  it('still frighten where there is nothing to clip', () => {
    expect(patient((l) => l.piercing === 'none').hold('pliers', NOSE, 0.8).has('reaction')).toBe(true);
  });
});

it('toothpaste grows a foam beard that water removes', () => {
  const d = new Driver().ready().hold('toothpaste', CHEEK, 2);
  expect(mess(d).foam).toBe(1);
  expect(mess(d.hold('shower', CHEEK, 1.5)).foam).toBe(0);
});

it('mischief never blocks the treatment and is gone with the next patient', () => {
  for (let seed = 0; seed < 20; seed++) {
    const d = new Driver(seed).ready();
    d.hold('shower', CHEEK, 3).hold('toothpaste', CHEEK, 1).hold('razor', { x: 60, y: 488 }, 2).hold('pliers', earringPoint(d.s.patient.look as Look, 1), 0.6);
    expect(d.autoplay()).toBeLessThan(300);
    d.wait(3.1).do({ type: 'nextPatient' });
    expect(mess(d)).toEqual(createMess(d.s.patient.look as Look));
  }
});
