import { describe, expect, it } from 'vitest';
import { Belly, CURES, MOUTH, TROUBLES } from '../../src/core/belly';
import { Clinic, type Plan } from '../../src/core/clinic';
import { ENT } from '../../src/core/ent';
import type { ProblemId } from '../../src/core/content';
import { PROBLEMS } from '../../src/core/content';
import { fineAim } from '../../src/core/game';
import { Hunt, LOOK_SECONDS } from '../../src/core/hunt';
import { NEURO } from '../../src/core/neuro';
import { OPTICS } from '../../src/core/optics';
import { Salon, type SalonState } from '../../src/core/salon';
import { LOCK_REACH, SPOTS, hang, lockAt, lockPoint, partBox, spotPoint } from '../../src/core/salon-head';
import { SKIN } from '../../src/core/skin';
import { TRAUMA } from '../../src/core/trauma';
import { cureAll } from '../support/belly-play';
import { healAll, touch, wait } from '../support/clinic-play';
import { Driver } from '../support/play';

interface Pointer { type: string; x?: number; y?: number; down?: boolean; finger?: { x: number; y: number } }
/** From now on only the finger is where the player points; the tip is far off. */
function fingerOnly<T extends { dispatch(command: never): void }>(game: T, away = 3000): T {
  const dispatch = game.dispatch.bind(game) as (c: Pointer) => void;
  game.dispatch = ((c: Pointer) => dispatch(c.type === 'pointer' ? { ...c, x: c.x! + away, finger: { x: c.x!, y: c.y! } } : c)) as never;
  return game;
}
const p = (x: number, y: number): { x: number; y: number } => ({ x, y });
const seeds = [1, 2, 3, 4, 5, 6];

describe('clinics', () => {
  const cases = Object.entries({ TRAUMA, ENT, SKIN, OPTICS, NEURO } as Record<string, Plan>).flatMap(([name, plan]) => Object.keys(plan.ailments).map((id) => [name, id, plan] as const));
  it.each(cases)('%s: %s is solved with the finger alone', (_, id, plan) => {
    const clinic = fingerOnly(new Clinic(plan, 5, { ailments: [id] }));
    clinic.dispatch({ type: 'start', level: 'tricky' });
    healAll(clinic);
    expect(clinic.state.cases.every((c) => c.solved)).toBe(true);
  });

  const open = (way: 'tap' | 'choose' | 'pull'): Clinic => {
    const at = [p(0, 300), p(300, 300)];
    const plan: Plan = { tools: ['a', 'b'], players: ['x', 'y'], zones: { arm: { at: p(0, 300), r: 50 } }, ailments: { it: { zone: 'arm', moves: [{ tool: 'a', way, at, ...(way === 'pull' && { to: [p(0, 600), p(300, 600)] }), amount: 1 }, { tool: 'b', way: 'tap', at: [p(0, 800)], amount: 1 }] } } };
    const clinic = new Clinic(plan, 3, { ailments: ['it'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'arm' });
    clinic.dispatch({ type: 'takeTool', tool: 'a' });
    return clinic;
  };
  it('the tip comes first when both hit, and only it counts', () => {
    const clinic = open('tap');
    clinic.dispatch({ type: 'pointer', x: 0, y: 300, down: true, finger: p(300, 300) });
    wait(clinic, 2);
    expect(clinic.state.cases[0]!.parts).toEqual([1, 0]);
    const quiz = open('choose');
    quiz.dispatch({ type: 'pointer', x: 300, y: 300, down: true, finger: p(0, 300) });
    expect(quiz.state.cases[0]!.picked).toEqual({ 0: 1 });
  });
  it('what the finger holds stays with the finger, even when the tip gets to another place', () => {
    const clinic = open('pull');
    clinic.dispatch({ type: 'pointer', x: 0, y: 0, down: true, finger: p(0, 300) });
    for (const y of [350, 400, 450]) clinic.dispatch({ type: 'pointer', x: 0, y: y - 100, down: true, finger: p(0, y) });
    expect(clinic.state.cases[0]!.parts[0]).toBeCloseTo(0.5);
    clinic.dispatch({ type: 'pointer', x: 0, y: 500, down: true, finger: p(0, 600) });
    expect(clinic.state.cases[0]!.parts[0]).toBe(1);
  });
  it('a mouse has no second place', () => {
    const clinic = open('tap');
    touch(clinic, p(150, 300));
    expect(clinic.state.cases[0]!.parts).toEqual([0, 0]);
  });
});

describe('belly', () => {
  it.each(TROUBLES)('%s, once found, is cured with the finger alone', (id) => {
    const belly = new Belly(1, { troubles: [id] });
    belly.dispatch({ type: 'start', level: 'tricky' });
    // Listening is a search and up to the stethoscope.
    if (CURES[id].steps[0]!.tool === 'stethoscope') cureAll(belly, 1);
    fingerOnly(belly);
    cureAll(belly);
    expect(belly.state.phase).toBe('relief');
  });
  it('what is carried stays with the finger', () => {
    const belly = new Belly(1, { troubles: ['swallowed'] });
    belly.dispatch({ type: 'start', level: 'easy' });
    const { at } = CURES.swallowed;
    belly.dispatch({ type: 'takeTool', tool: 'xray' });
    belly.dispatch({ type: 'pointer', ...at, down: true });
    for (let i = 0; i < 160; i++) belly.tick();
    belly.dispatch({ type: 'pointer', ...at, down: false });
    belly.dispatch({ type: 'takeTool', tool: 'rod' });
    // The tip is at the mouth already, but the finger has only just taken hold.
    belly.dispatch({ type: 'pointer', ...MOUTH, down: true, finger: at });
    belly.tick();
    expect(belly.state.troubles[0]!).toMatchObject({ step: 1, solved: false });
    expect(belly.state.troubles[0]!.progress).toBeLessThan(0.1);
  });
});

describe('dentist', () => {
  it.each(Object.keys(PROBLEMS) as ProblemId[])('%s is healed with the finger alone, also under the loupe', (problem) => {
    const d = new Driver(1, [problem]).ready();
    fingerOnly(d.game);
    d.autoplay(400);
    expect(d.s.phase).toBe('party');
  });
  it('the finger on a tooth that needs something else does nothing', () => {
    const d = new Driver(1, ['cavity']).ready();
    const sick = d.firstSick();
    const healthy = d.s.teeth.findIndex((t, i) => !t.problem && i < 16);
    fingerOnly(d.game);
    d.hold('brush', () => d.tooth(sick), 2).hold('drill', () => d.tooth(healthy), 2);
    expect([d.has('wrongTool'), d.has('reaction'), d.s.teeth[sick]!.progress, d.s.teeth[sick]!.misses]).toEqual([false, false, 0, 0]);
    expect(d.s.tool.contact.kind).toBe('none');
  });
  it.each([0, 1, 2, 3, 4, 5])('the tip resting somewhere else is no mistake after the finger has worked (direction %i)', (i) => {
    const d = new Driver(2, ['gums']).ready();
    const sick = d.firstSick(undefined, 'gums');
    const angle = (i / 6) * Math.PI * 2;
    const dispatch = d.game.dispatch.bind(d.game);
    d.game.dispatch = (c) => dispatch(c.type === 'pointer' ? { ...c, x: c.x + Math.cos(angle) * 115, y: c.y + Math.sin(angle) * 115, finger: { x: c.x, y: c.y } } : c);
    const tool = PROBLEMS.gums[0]!.tool;
    const spot = d.tooth(sick);
    d.do({ type: 'takeTool', tool });
    const at = { x: spot.x + d.s.patient.head.x, y: spot.y + d.s.patient.head.y };
    // Works until the step is done and simply stays there.
    for (let n = 0; n < 500 && !d.has('stepDone'); n++) { const { fine } = d.s.teeth[sick]!; if (fine) { const p = fineAim(d.s); d.do({ type: 'pointer', x: p!.x, y: p!.y, down: true }).wait(0.1); continue; } d.do({ type: 'pointer', x: at.x + (n % 2 ? 8 : -8), y: at.y, down: true }).wait(0.2); }
    for (let n = 0; n < 10; n++) d.do({ type: 'pointer', x: at.x + (n % 2 ? 8 : -8), y: at.y, down: true }).wait(0.2);
    expect([d.has('wrongTool'), d.has('reaction'), d.has('stepDone')]).toEqual([false, false, true]);
  });
  it('the finger shaves the beard in the way, but no brows', () => {
    const d = new Driver(1, undefined, 'longBeard').lights();
    fingerOnly(d.game);
    const { brows } = structuredClone(d.s.patient.mess);
    d.hold('razor', () => ({ x: d.eye(0).x, y: d.eye(0).y - 60 }), 1.5);
    expect(d.s.patient.mess.brows).toEqual(brows);
    expect(d.hold('razor', { x: 0, y: 650 }, 2.6).s.obstacle).toBe(null);
  });
});

describe('salon', () => {
  const begin = (seed: number): { salon: Salon; head: SalonState['head'] } => {
    const salon = new Salon(seed);
    salon.dispatch({ type: 'start', level: 'tricky' });
    salon.dispatch({ type: 'beginTurn' });
    const { head } = salon.state as SalonState;
    for (const lock of head.locks) Object.assign(lock, { length: 0.8, wet: 0, dirt: 0, hairdo: 'loose', pin: null, roller: false });
    return { salon: fingerOnly(salon), head };
  };
  const press = (salon: Salon, at: { x: number; y: number }, seconds: number): void => {
    salon.dispatch({ type: 'pointer', ...at, down: true });
    for (let i = 0; i < seconds * 120; i++) salon.tick();
    salon.dispatch({ type: 'pointer', ...at, down: false });
  };
  const lockPlace = (head: SalonState['head']): { index: number; at: { x: number; y: number } } => {
    for (const [index, lock] of head.locks.entries()) for (let s = 30; s < hang(lock) * LOCK_REACH; s += 30) {
      const at = lockPoint(head.look, lock, 'front', s);
      if (lockAt(head, 'front', at.x, at.y)?.index === index) return { index, at };
    }
    throw new Error('no lock');
  };
  it.each(seeds)('pins, hairdos, jewels and make-up go where the finger is (seed %i)', (seed) => {
    const { salon, head } = begin(seed);
    const { index, at } = lockPlace(head);
    salon.dispatch({ type: 'takeTool', tool: 'pin' });
    press(salon, at, 0.1);
    expect(head.locks[index]!.pin).not.toBe(null);
    head.locks[index]!.pin = null;
    salon.dispatch({ type: 'takeTool', tool: 'braider' });
    press(salon, at, 3);
    expect(head.locks[index]!.hairdo).toBe('braid');
    const spot = SPOTS.find((s) => spotPoint(head.look, s, 'front'))!;
    const before = head.jewels[spot];
    salon.dispatch({ type: 'takeTool', tool: 'stud' });
    press(salon, spotPoint(head.look, spot, 'front')!, 0.1);
    expect(head.jewels[spot]).not.toEqual(before);
    head.lips.amount = 0;
    salon.dispatch({ type: 'takeTool', tool: 'lipstick' });
    press(salon, partBox(head.look, 'lips', 'front')!, 1);
    expect(head.lips.amount).toBeGreaterThan(0.5);
  });
  it('the finger is never refused and takes nothing away', () => {
    const { salon, head } = begin(3);
    const { index, at } = lockPlace(head);
    const lock = head.locks[index]!;
    for (const [tool, state] of [['braider', { length: 0.2 }], ['roller', { wet: 0 }], ['iron', { wet: 1 }], ['pin', { roller: true }], ['dreader', { hairdo: 'braid' }]] as const) {
      Object.assign(lock, { length: 0.8, wet: 0, hairdo: 'loose', roller: false }, state);
      // Exactly the same place, whatever the length.
      if (lockAt(head, 'front', at.x, at.y)?.index !== index) continue;
      salon.drainEvents();
      salon.dispatch({ type: 'takeTool', tool });
      press(salon, at, 0.5);
      expect(salon.drainEvents().filter((e) => e.type === 'refused'), tool).toEqual([]);
    }
    const spot = SPOTS.find((s) => spotPoint(head.look, s, 'front'))!;
    salon.dispatch({ type: 'takeTool', tool: 'stud' });
    for (let i = 0; i < 2; i++) press(salon, spotPoint(head.look, spot, 'front')!, 0.1);
    expect(head.jewels[spot]?.kind).toBe('stud');
  });
  it('the finger works where the tip lies on a finished lock or over the shelf', () => {
    const salon = new Salon(3);
    salon.dispatch({ type: 'start', level: 'tricky' });
    salon.dispatch({ type: 'beginTurn' });
    const { head } = salon.state as SalonState;
    for (const lock of head.locks) Object.assign(lock, { length: 0.8, wet: 0, dirt: 0, hairdo: 'loose', pin: null, roller: false });
    const { index, at } = lockPlace(head);
    const done = head.locks.map((lock, i) => ({ i, p: lockPoint(head.look, lock, 'front', 60) })).find(({ i, p: q }) => i !== index && lockAt(head, 'front', q.x, q.y)?.index === i)!;
    head.locks[done.i]!.hairdo = 'braid';
    salon.dispatch({ type: 'takeTool', tool: 'braider' });
    salon.dispatch({ type: 'pointer', ...done.p, down: true, finger: at });
    for (let i = 0; i < 360; i++) salon.tick();
    expect(head.locks[index]!.hairdo).toBe('braid');
    salon.dispatch({ type: 'pointer', ...done.p, down: false });
    head.lips.amount = 0;
    salon.dispatch({ type: 'takeTool', tool: 'lipstick' });
    const { x, y } = partBox(head.look, 'lips', 'front')!;
    salon.dispatch({ type: 'pointer', x, y: y + 240, down: true, finger: { x, y }, aside: true });
    for (let i = 0; i < 120; i++) salon.tick();
    expect(head.lips.amount).toBeGreaterThan(0.5);
    // Over the shelf the tip itself does nothing.
    const before = JSON.stringify(head);
    salon.dispatch({ type: 'takeTool', tool: 'clipper' });
    salon.dispatch({ type: 'pointer', ...at, down: true, finger: at, aside: true });
    for (let i = 0; i < 60; i++) salon.tick();
    expect(JSON.stringify(head)).toBe(before);
  });
  it.each(['scissors', 'clipper', 'dye', 'shaver', 'spray', 'pad', 'comb'] as const)('%s only works with the tip', (tool) => {
    const { salon, head } = begin(3);
    head.lips.amount = 1;
    const before = JSON.stringify(head);
    salon.dispatch({ type: 'takeTool', tool });
    for (const at of [lockPlace(head).at, p(0, 700), partBox(head.look, 'lips', 'front')!]) press(salon, at, 0.5);
    expect(JSON.stringify(head)).toBe(before);
  });
});

it('glasses are found with the finger once the lens has shown them, not before', () => {
  for (const seed of seeds) {
    const hunt = new Hunt(seed);
    hunt.dispatch({ type: 'start', level: 'easy' });
    const item = hunt.state.items.find((i) => i.glasses)!;
    const other = hunt.state.items.find((i) => !i.glasses)!;
    const look = (lens: { x: number; y: number }, finger: { x: number; y: number }, seconds: number): void => {
      hunt.dispatch({ type: 'lens', x: lens.x, y: lens.y, down: true, finger: p(finger.x, finger.y) });
      for (let i = 0; i < seconds * 120; i++) hunt.tick();
    };
    look(other, item, 1);
    expect(hunt.state.points).toBe(0);
    look(item, other, 0.1);
    expect(hunt.state.points).toBe(0);
    look(other, item, LOOK_SECONDS + 0.05);
    expect(hunt.state.points).toBe(1);
  }
});
