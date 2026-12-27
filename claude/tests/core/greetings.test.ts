import { describe, expect, it } from 'vitest';
import { GREETING_IDS, type GreetingId, PULL_OFF, STROKE_LENGTH, greetingAt, lampWork, prepare } from '../../src/core/greetings';
import type { Greeting } from '../../src/core/greetings';
import { Rng } from '../../src/core/rng';
import { Driver } from '../support/play';

/** A first patient who wants to be greeted. */
function guest(...ids: GreetingId[]): Driver {
  const d = new Driver();
  (d.s.greetings as Greeting[]).push(...ids.map((id) => ({ id, style: 0, progress: 0, pull: { x: 0, y: 0 }, done: false })));
  return d.do({ type: 'start' });
}

describe('variety', () => {
  it('teaches the full routine first', () => {
    const { s } = new Driver();
    expect([s.greetings.length, s.lamps.some((l) => l.on || l.aligned)]).toEqual([0, false]);
  });

  it('stays between three and seven actions and never repeats itself', () => {
    const rng = new Rng({ rngState: 5 });
    const seen = new Set<string>();
    let before: Greeting[] = [];
    for (let i = 0; i < 400; i++) {
      const { lamps, greetings } = prepare(rng, { guise: null }, before);
      const work = lampWork(lamps) + greetings.length + 1;
      expect(work >= 3 && work <= 7 && lampWork(lamps) > 0, `${work}`).toBe(true);
      for (const g of greetings) expect(before.map((b) => b.id)).not.toContain(g.id);
      seen.add(`${[...lamps].sort()}|${greetings.map((g) => g.id)}`);
      before = greetings;
    }
    expect(seen.size).toBeGreaterThan(30);
    for (const id of GREETING_IDS) expect([...seen].some((key) => key.includes(id))).toBe(true);
  });

  it('does not put a hat on a costume or glasses on a mask', () => {
    const rng = new Rng({ rngState: 9 });
    for (let i = 0; i < 100; i++) expect(prepare(rng, { guise: 'pirate' }, []).greetings.every((g) => g.id === 'pat' || g.id === 'highfive')).toBe(true);
  });
});

describe('rituals', () => {
  it.each(['hat', 'shades'] as const)('%s slips back if pulled too little and comes off otherwise', (greeting) => {
    const d = guest(greeting).do({ type: 'greet', greeting, dx: PULL_OFF - 10, dy: 0 }, { type: 'releaseGreeting' });
    expect(d.s.greetings[0]).toMatchObject({ done: false, pull: { x: 0, y: 0 } });
    expect(d.do({ type: 'greet', greeting, dx: 0, dy: -PULL_OFF }).has('greeted')).toBe(true);
  });

  it('stroking the head takes away the fear', () => {
    const d = guest('pat');
    (d.s.patient as { fear: number }).fear = 0.85;
    for (let i = 0; i < 10; i++) d.do({ type: 'greet', greeting: 'pat', dx: ((i % 2 ? -1 : 1) * STROKE_LENGTH) / 9, dy: 0 }).wait(0.1);
    expect([d.s.greetings[0]!.done, d.s.patient.mood, d.s.patient.fear <= 0.1]).toEqual([true, 'relieved', true]);
  });

  it('glasses win where hat and glasses overlap', () => {
    const d = guest('hat', 'shades');
    for (const y of [290, 340]) expect(greetingAt(d.s.greetings, { x: -105, y }, { x: -105, y })).toBe('shades');
    expect(greetingAt(d.s.greetings, { x: 0, y: 120 }, { x: 0, y: 120 })).toBe('hat');
  });

  it('answers while being stroked', () => {
    const d = guest('pat').do({ type: 'greet', greeting: 'pat', dx: STROKE_LENGTH / 4, dy: 0 });
    expect([d.has('stroked'), d.has('greeted')]).toEqual([true, false]);
  });

  it('one tap is a high five, and only on the hand', () => {
    const d = guest('highfive');
    expect(greetingAt(d.s.greetings, { x: 405, y: 500 }, { x: 0, y: 200 })).toBe(null);
    expect(greetingAt(d.s.greetings, { x: 0, y: 200 }, { x: 405, y: 500 })).toBe('highfive');
    expect(d.do({ type: 'tapGreeting', greeting: 'highfive' }).has('greeted')).toBe(true);
  });

  it('the treatment waits for the greeting, and the help starts with it', () => {
    const d = guest('hat').do({ type: 'help' });
    expect(d.s.hint.step).toEqual({ type: 'greet', greeting: 'hat' });
    d.lights();
    expect(d.s.phase).toBe('lights');
    d.do({ type: 'tapGreeting', greeting: 'hat' }, { type: 'tapGreeting', greeting: 'hat' });
    expect(d.s.phase).toBe('treat');
  });
});
