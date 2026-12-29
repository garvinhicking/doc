import { describe, expect, it } from 'vitest';
import { BEAT, Clinic, HELP_SECONDS, type ClinicEvent, type Move, type Plan, TRAY_LIMIT } from '../../src/core/clinic';
import { follow, healAll, stroke, touch, wait } from '../support/clinic-play';

const p = (x: number, y: number): { x: number; y: number } => ({ x, y });
const MOVES: Record<Move['way'], Move> = {
  hold: { tool: 'a', way: 'hold', at: [p(0, 300), p(200, 300)], amount: 0.5 },
  rub: { tool: 'a', way: 'rub', at: [p(0, 300)], amount: 300 },
  pull: { tool: 'a', way: 'pull', at: [p(0, 300)], to: [p(0, 100)], amount: 1 },
  tap: { tool: 'a', way: 'tap', at: [p(0, 300)], amount: 2 },
  sequence: { tool: null, way: 'sequence', at: [p(0, 300), p(0, 300), p(100, 300)], amount: 1, reach: 40 },
  trace: { tool: 'a', way: 'trace', at: [-200, -100, 0, 100, 200].map((x) => p(x, 300)), amount: 1, reach: 40 },
  fit: { tool: null, way: 'fit', at: [p(-200, 700)], to: [p(200, 300)], amount: 1 },
  press: { tool: 'a', way: 'press', at: [p(0, 300)], amount: 1 },
  beat: { tool: null, way: 'beat', at: [p(0, 300)], amount: 6 },
  turn: { tool: 'a', way: 'turn', at: [p(0, 400)], amount: 1 },
  dial: { tool: null, way: 'dial', at: [p(-200, 500)], to: [p(200, 500)], amount: 1 },
  guess: { tool: null, way: 'guess', at: [p(-100, 600), p(100, 600)], amount: 3 },
  seek: { tool: 'a', way: 'seek', at: [p(-200, 300), p(200, 300)], amount: 0.5, reach: 40 },
  surf: { tool: null, way: 'surf', at: [p(0, 430)], to: [p(290, 250)], amount: 0.8, reach: 400 },
  dig: { tool: null, way: 'dig', at: [p(-120, 300), p(120, 300)], to: [p(0, 700), p(0, 700)], amount: 300, reach: 100 },
  balance: { tool: null, way: 'balance', at: [p(0, 600)], amount: 0.8, reach: 200 },
  choose: { tool: null, way: 'choose', at: [p(-100, 600), p(100, 600)], amount: 1 },
};
const WAYS = Object.keys(MOVES) as Move['way'][];
const END: Move = { tool: 'z', way: 'tap', at: [p(0, 800)], amount: 1 };
const tools = [...'abcdefghijklz'];
const plan = (ailments: Plan['ailments'], urgent?: string): Plan => ({
  tools, ailments, players: ['Eins', 'Zwei'], ...(urgent && { urgent }), zones: Object.fromEntries(Object.values(ailments).map((a, i) => [a.zone, { at: p(i * 100, 300), r: 50 }])),
});
/** One case with this movement, and one more step after it. */
const single = (way: Move['way'], level: 'easy' | 'tricky' = 'easy'): Clinic => {
  const clinic = new Clinic(plan({ it: { zone: 'arm', moves: [MOVES[way], END] } }), 3, { ailments: ['it'] });
  clinic.dispatch({ type: 'start', level });
  clinic.dispatch({ type: 'enter', zone: 'arm' });
  const { tool } = MOVES[way];
  if (tool) clinic.dispatch({ type: 'takeTool', tool });
  clinic.drainEvents();
  return clinic;
};
const types = (events: ClinicEvent[]): string[] => events.map((e) => e.type);
const many = plan(Object.fromEntries(['q', 'r', 's', 't', 'u'].map((id, i) => [id, { zone: `z${i % 4}`, moves: [MOVES.tap, MOVES.hold, MOVES.fit, END] }])));
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);

describe('movements', () => {
  it.each(WAYS)('%s works when the help is followed', (way) => {
    const clinic = single(way);
    for (let i = 0; i < 40 && clinic.state.cases[0]!.step === 0; i++) follow(clinic, clinic.next()!);
    expect(clinic.state.cases[0]!.step).toBe(1);
    expect(types(clinic.drainEvents())).toContain('stepDone');
  });
  it.each(WAYS.filter((w) => MOVES[w].tool))('%s does nothing with another tool but makes somebody laugh', (way) => {
    const clinic = single(way, 'tricky');
    clinic.dispatch({ type: 'takeTool', tool: clinic.state.tray.find((t) => t !== 'a')! });
    touch(clinic, MOVES[way].at[0]!);
    wait(clinic, 1.5);
    stroke(clinic, [p(-200, 300), p(200, 300), p(0, 100)]);
    expect(clinic.state.cases[0]).toMatchObject({ step: 0 });
    expect(clinic.state.cases[0]!.parts.every((v) => v === 0)).toBe(true);
    expect(types(clinic.drainEvents())).toContain('funny');
  });
  it.each(WAYS)('%s misses when done far away', (way) => {
    const clinic = single(way);
    stroke(clinic, [p(340, 60), p(330, 60)], 90);
    expect(clinic.state.cases[0]!.step).toBe(0);
  });
  // Balancing needs somebody who keeps looking, see neuro.test.ts.
  it.each(WAYS.filter((w) => MOVES[w].tool === null && w !== 'balance'))('%s with the bare finger is not blocked by a tool in the hand', (way) => {
    const clinic = single(way);
    clinic.dispatch({ type: 'takeTool', tool: 'z' });
    const hint = clinic.next()!;
    for (let i = 0; i < 40 && clinic.state.cases[0]!.step === 0; i++) follow(clinic, { ...clinic.next()!, ...(hint.kind === 'move' && { move: { ...hint.move, tool: 'z' } }) } as typeof hint);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('what is let go too early slips back and can be pulled again', () => {
    const clinic = single('pull');
    touch(clinic, p(0, 300));
    touch(clinic, p(0, 200));
    expect(clinic.state.cases[0]!.parts[0]).toBeCloseTo(0.5);
    touch(clinic, p(0, 200), false);
    expect(clinic.state.cases[0]!.parts[0]).toBe(0);
    expect(types(clinic.drainEvents())).toContain('slipped');
    stroke(clinic, [p(0, 300), p(0, 100)]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a free pull counts in every direction and still slips back', () => {
    const free: Move = { ...MOVES.pull, amount: 300, free: true };
    const clinic = new Clinic(plan({ it: { zone: 'arm', moves: [free, END] } }), 3, { ailments: ['it'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'arm' });
    clinic.dispatch({ type: 'takeTool', tool: 'a' });
    stroke(clinic, [p(0, 300), p(0, 500)]);
    expect(clinic.state.cases[0]!.parts).toEqual([0]);
    stroke(clinic, [p(0, 300), p(0, 500), p(160, 500)]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('some things are not for children', () => {
    const adult = plan({ q: { zone: 'a', moves: [MOVES.tap] }, r: { zone: 'b', moves: [MOVES.tap], grownUps: true } });
    for (const seed of seeds) {
      const clinic = new Clinic(adult, seed);
      clinic.dispatch({ type: 'start', level: 'tricky' });
      if (['boy', 'girl'].includes(clinic.state.head.look.kind)) expect(clinic.state.cases.map((c) => c.id)).toEqual(['q']);
    }
  });
  it('a line counts even if the finger is only seen at both ends', () => {
    const clinic = single('trace');
    stroke(clinic, [p(-200, 300), p(200, 300)]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a line keeps what is done and goes on from there', () => {
    const clinic = single('trace');
    stroke(clinic, [p(-200, 300), p(-100, 300)]);
    stroke(clinic, [p(200, 300), p(100, 300)]);
    expect(clinic.state.cases[0]!.parts).toEqual([1, 1, 0, 0, 0]);
  });
  it('pressing: too short is nothing, the green field is clean, too long splashes and is done as well', () => {
    const press = (seconds: number): { step: number; events: string[] } => {
      const clinic = single('press');
      touch(clinic, p(0, 300));
      wait(clinic, seconds);
      touch(clinic, p(0, 300), false);
      return { step: clinic.state.cases[0]!.step, events: types(clinic.drainEvents()) };
    };
    expect(press(0.3)).toMatchObject({ step: 0 });
    expect(press(0.3).events).toContain('slipped');
    expect(press(0.8)).toMatchObject({ step: 1 });
    expect(press(0.8).events).not.toContain('splashed');
    expect(press(1.3)).toMatchObject({ step: 1 });
    expect(press(1.3).events).toContain('splashed');
  });
  it('beats count in and out of time, but only the ones in time shine', () => {
    for (const [gap, good] of [[BEAT.ideal, true], [0.25, false], [1.1, false]] as const) {
      const clinic = single('beat');
      for (let i = 0; i < 6; i++) { stroke(clinic, [p(0, 300)], 0); wait(clinic, gap); }
      const beats = clinic.drainEvents().filter((e) => e.type === 'beat');
      expect(beats.map((b) => b.count)).toEqual([1, 2, 3, 4, 5, 6]);
      expect(beats.slice(1).every((b) => b.good === good)).toBe(true);
      expect(clinic.state.cases[0]!.step).toBe(1);
    }
  });
  it('a wrong guess is no harm and the round stays open', () => {
    const clinic = single('guess');
    const { answers } = clinic.state.cases[0]!;
    expect(answers).toHaveLength(3);
    stroke(clinic, [MOVES.guess.at[1 - answers[0]!]!]);
    expect(clinic.state.cases[0]!.parts).toEqual([0, 0, 0]);
    expect(types(clinic.drainEvents())).toContain('missed');
    for (const a of answers) stroke(clinic, [MOVES.guess.at[a]!]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a short tap with the wrong tool gets an answer as well, but finishing a step does not', () => {
    const clinic = single('tap', 'tricky');
    clinic.dispatch({ type: 'takeTool', tool: clinic.state.tray.find((t) => t !== 'a')! });
    clinic.drainEvents();
    stroke(clinic, [p(0, 300)]);
    expect(types(clinic.drainEvents())).toContain('funny');
    const fine = single('rub');
    stroke(fine, Array.from({ length: 30 }, (_, i) => p(i % 2 ? 30 : -30, 300)), 6);
    expect(fine.state.cases[0]!.step).toBe(1);
    expect(types(fine.drainEvents())).not.toContain('funny');
  });
  it('a sequence wants its order', () => {
    const clinic = single('sequence');
    stroke(clinic, [p(100, 300)]);
    expect(clinic.state.cases[0]!.parts).toEqual([0, 0, 0]);
    for (const x of [0, 0, 100]) stroke(clinic, [p(x, 300)]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a piece stays where it was dropped, always within reach', () => {
    const clinic = single('fit');
    stroke(clinic, [p(-200, 700), p(-2000, 3000)]);
    const [piece] = clinic.state.cases[0]!.pieces;
    expect(piece).toEqual({ x: -345, y: 815 });
    stroke(clinic, [piece!, p(200, 300)]);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a dial never begins at its goal', () => {
    for (const seed of seeds) {
      const clinic = new Clinic(plan({ it: { zone: 'arm', moves: [MOVES.dial, END] } }), seed, { ailments: ['it'] });
      const { value, target } = clinic.state.cases[0] ?? (clinic.dispatch({ type: 'start', level: 'easy' }), clinic.state.cases[0]!);
      expect(Math.abs(value - target)).toBeGreaterThan(0.3);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });
});

describe('nobody gets stuck', () => {
  it('a lamp drawn from the shelf over both eyes counts without lifting the finger', () => {
    const eyes: Move = { tool: 'a', way: 'tap', at: [p(-94, 322), p(94, 322)], amount: 1, reach: 84 };
    const clinic = new Clinic(plan({ it: { zone: 'arm', moves: [eyes, END] } }), 3, { ailments: ['it'] });
    clinic.dispatch({ type: 'start', level: 'tricky' });
    clinic.dispatch({ type: 'enter', zone: 'arm' });
    clinic.dispatch({ type: 'takeTool', tool: 'a' });
    touch(clinic, p(0, 780));
    touch(clinic, p(-94, 322));
    expect(clinic.state.cases[0]!.parts).toEqual([1, 0]);
    touch(clinic, p(94, 322));
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('a bottle that is kept on the place drips on, slowly', () => {
    const clinic = single('tap');
    touch(clinic, p(0, 780));
    touch(clinic, p(0, 300));
    wait(clinic, 0.3);
    expect(clinic.state.cases[0]!.parts).toEqual([0.5]);
    wait(clinic, 0.4);
    expect(clinic.state.cases[0]!.step).toBe(1);
  });
  it('drawing back and forth on one place is one tap', () => {
    const clinic = single('tap');
    for (const x of [0, 20, -20, 10]) touch(clinic, p(x, 300));
    expect(clinic.state.cases[0]!.parts).toEqual([0.5]);
  });
  it('trembling at the edge is one tap', () => {
    const clinic = single('tap');
    for (const x of [0, 200, 0, 200, 0]) touch(clinic, p(x, 300));
    expect(clinic.state.cases[0]!.parts).toEqual([0.5]);
  });
  it('the bare finger still has to tap', () => {
    const clinic = new Clinic(plan({ it: { zone: 'arm', moves: [{ ...MOVES.tap, tool: null }, END] } }), 3, { ailments: ['it'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'arm' });
    touch(clinic, p(0, 780));
    touch(clinic, p(0, 300));
    wait(clinic, 2);
    expect(clinic.state.cases[0]!.parts).toEqual([0]);
  });
  it.each(['easy', 'tricky'] as const)('help never comes by itself (%s)', (level) => {
    const clinic = single('hold', level);
    wait(clinic, 90);
    expect(types(clinic.drainEvents())).not.toContain('helpShown');
    expect(clinic.state.helpUntil).toBeLessThan(clinic.state.time);
  });
  it('help that is always on stays, gives no riddle away and goes at once', () => {
    const clinic = single('guess', 'tricky');
    const steady = (seconds: number): void => { for (let i = 0; i < seconds * 60; i++) { clinic.dispatch({ type: 'help', steady: true }); wait(clinic, 1 / 60); expect(clinic.state.helpUntil).toBeGreaterThan(clinic.state.time); } };
    steady(10);
    expect(clinic.state.asked).toBe(false);
    expect(types(clinic.drainEvents())).toEqual([]);
    clinic.dispatch({ type: 'help' });
    steady(HELP_SECONDS - 1);
    expect(clinic.state.asked).toBe(true);
    steady(2);
    expect(clinic.state.asked).toBe(false);
    wait(clinic, 0.4);
    expect(clinic.state.helpUntil).toBeLessThan(clinic.state.time);
  });
});

describe('visits', () => {
  const begin = (seed: number, level: 'easy' | 'tricky', of = many): Clinic => { const c = new Clinic(of, seed); c.dispatch({ type: 'start', level }); return c; };
  it.each(seeds)('are different, one case for each place, and all end well (seed %i)', (seed) => {
    const clinic = begin(seed, seed % 2 ? 'easy' : 'tricky');
    let before = '';
    for (let visit = 0; visit < 5; visit++) {
      const { cases } = clinic.state;
      expect(new Set(cases.map((c) => c.zone)).size).toBe(cases.length);
      expect(cases.length).toBeGreaterThanOrEqual(1);
      expect(cases.length).toBeLessThanOrEqual(3);
      const ids = cases.map((c) => c.id).sort().join();
      expect(ids).not.toBe(before);
      before = ids;
      healAll(clinic);
      wait(clinic, 1.1);
      clinic.dispatch({ type: 'nextPatient' });
      expect(clinic.state.phase).toBe('over');
    }
  });
  it('go on where they were left', () => {
    const clinic = begin(1, 'tricky');
    const { zone } = clinic.state.cases[0]!;
    clinic.dispatch({ type: 'enter', zone });
    const tray = [...clinic.state.tray];
    for (let i = 0; i < 3; i++) follow(clinic, clinic.next()!);
    const before = JSON.stringify(clinic.state.cases);
    clinic.dispatch({ type: 'leave' });
    expect(clinic.state).toMatchObject({ phase: 'over', zone: null, tray: [] });
    clinic.dispatch({ type: 'enter', zone });
    expect(JSON.stringify(clinic.state.cases)).toBe(before);
    // The shelf is not shuffled again.
    expect(clinic.state.tray).toEqual(tray);
  });
  it('return to the overview by themselves', () => {
    const clinic = begin(2, 'tricky');
    const { zone } = clinic.state.cases[0]!;
    clinic.dispatch({ type: 'enter', zone });
    while (!clinic.state.cases[0]!.solved) follow(clinic, clinic.next()!);
    expect(clinic.state.phase).toBe('near');
    wait(clinic, 2.2);
    expect(clinic.state.phase).toBe('over');
    clinic.dispatch({ type: 'enter', zone });
    expect(clinic.state.phase).toBe('over');
  });
  it('easy lays out only what helps, tricky more', () => {
    const [easy, tricky] = (['easy', 'tricky'] as const).map((level) => { const c = begin(4, level); c.dispatch({ type: 'enter', zone: c.state.cases[0]!.zone }); return c.state.tray; });
    expect(easy).toEqual(['a', 'z']);
    expect(tricky!.length).toBe(TRAY_LIMIT);
    expect(tricky).toEqual(expect.arrayContaining(['a', 'z']));
  });
  it('call the next child by name and wait for a touch', () => {
    const clinic = new Clinic(many, 5);
    clinic.dispatch({ type: 'start', level: 'easy', players: [' Mia ', ''] });
    expect(clinic.state).toMatchObject({ phase: 'call', players: ['Mia', 'Zwei'], player: 0 });
    wait(clinic, 3);
    expect(clinic.state.phase).toBe('call');
    clinic.dispatch({ type: 'beginTurn' });
    healAll(clinic);
    wait(clinic, 1.1);
    clinic.dispatch({ type: 'nextPatient' });
    expect(clinic.state).toMatchObject({ phase: 'call', player: 1 });
  });
  it('ignore nonsense', () => {
    const clinic = begin(1, 'easy');
    const before = JSON.stringify(clinic.state);
    for (const command of [{ type: 'enter', zone: 'moon' }, { type: 'leave' }, { type: 'takeTool', tool: 'a' }, { type: 'returnTool' }, { type: 'nextPatient' }, { type: 'beginTurn' }, { type: 'pointer', x: NaN, y: 1, down: true }] as const) clinic.dispatch(command);
    expect(JSON.stringify(clinic.state)).toBe(before);
  });
  it('are the same for the same seed', () => {
    const run = (): string => { const c = begin(9, 'tricky'); healAll(c); return JSON.stringify([c.state, c.drainEvents()]); };
    expect(run()).toBe(run());
  });
});

describe('urgent cases', () => {
  const urgent = plan({ ...many.ailments, sos: { zone: 'heart', moves: [MOVES.sequence, MOVES.beat] } }, 'sos');
  it('happen whenever they are planned, however short the cases are', () => {
    const short = plan({ ...Object.fromEntries(['q', 'r', 's', 't'].map((id, i) => [id, { zone: `z${i}`, moves: [MOVES.tap, MOVES.hold, END] }])), sos: { zone: 'heart', moves: [MOVES.sequence] } }, 'sos');
    for (const seed of seeds) {
      const clinic = new Clinic(short, seed);
      clinic.dispatch({ type: 'start', level: 'easy' });
      for (let visit = 0; visit < 6; visit++) {
        const due = clinic.state.faintAfter > 0;
        clinic.drainEvents();
        healAll(clinic);
        expect(clinic.drainEvents().some((e) => e.type === 'collapsed')).toBe(due);
        wait(clinic, 1.1);
        clinic.dispatch({ type: 'nextPatient' });
      }
    }
  });
  it('come both ways, never first, never twice in a visit, and not too rarely', () => {
    let [delivered, fainted] = [0, 0];
    for (const seed of seeds) {
      const clinic = new Clinic(urgent, seed);
      clinic.dispatch({ type: 'start', level: 'easy' });
      let since = 0;
      for (let visit = 1; visit <= 5; visit++) {
        healAll(clinic);
        const events = clinic.drainEvents();
        const [a, b] = [events.filter((e) => e.type === 'patientArrived' && e.urgent).length, events.filter((e) => e.type === 'collapsed').length];
        expect(a + b).toBeLessThanOrEqual(visit === 1 ? 0 : 1);
        since = a + b ? 0 : since + 1;
        expect(since).toBeLessThanOrEqual(2);
        delivered += a;
        fainted += b;
        wait(clinic, 1.1);
        clinic.dispatch({ type: 'nextPatient' });
      }
    }
    expect(delivered).toBeGreaterThan(10);
    expect(fainted).toBeGreaterThan(10);
  });
  it('interrupt, cannot be left, and lead back to the same step', () => {
    const clinic = new Clinic(urgent, 1);
    clinic.dispatch({ type: 'start', level: 'easy' });
    const { zone } = clinic.state.cases[0]!;
    clinic.dispatch({ type: 'enter', zone });
    Object.assign(clinic.state, { faintAfter: 2 });
    while (clinic.state.zone === zone) follow(clinic, clinic.next()!);
    expect(clinic.state).toMatchObject({ phase: 'alarm', zone: null });
    wait(clinic, 2.1);
    const before = JSON.stringify(clinic.state.cases[0]);
    expect(clinic.state.zone).toBe('heart');
    clinic.dispatch({ type: 'leave' });
    expect(clinic.state.zone).toBe('heart');
    while (clinic.next()) follow(clinic, clinic.next()!);
    wait(clinic, 2.2);
    expect(clinic.state.phase).toBe('dance');
    wait(clinic, 3.1);
    expect(clinic.state).toMatchObject({ phase: 'near', zone });
    expect(JSON.stringify(clinic.state.cases[0])).toBe(before);
  });
});
