import { LAB_GAMES } from '../../src/core/lab';
import { describe, expect, it } from 'vitest';
import { Belly, TROUBLES } from '../../src/core/belly';
import { Clinic } from '../../src/core/clinic';
import { PROBLEMS } from '../../src/core/content';
import { type Exercise, Game } from '../../src/core/game';
import { GREETING_IDS, SETUPS } from '../../src/core/greetings';
import { isChild } from '../../src/core/look';
import { BEAUTY_GAMES, CLINIC_PLANS, PUZZLES, PUZZLE_PROFESSIONS, markOf } from '../../src/core/puzzles';
import { RIDES } from '../../src/core/ride';
import { Salon } from '../../src/core/salon';
import type { Head } from '../../src/core/salon-head';
import { OBSTACLES } from '../../src/core/obstacles';
import { type Wish, suits } from '../../src/core/salon-wishes';
import { SURPRISE_IDS } from '../../src/core/surprises';
import { cureAll } from '../support/belly-play';
import { healAll } from '../support/clinic-play';
import { Driver } from '../support/play';
import { followHelp } from '../support/salon-play';

const keyOf = (w: Wish): string => (w.type === 'hairdo' ? w.hairdo : w.type === 'beard' ? `beard ${w.shape}` : w.type === 'jewel' ? w.kind : w.type);
const of = <K extends (typeof PUZZLES)[number]['task']['kind']>(kind: K) => PUZZLES.flatMap((p) => (p.task.kind === kind ? [[p.id, p.task as Extract<typeof p.task, { kind: K }>, p] as const] : []));

describe('all puzzles', () => {
  it('have names of their own and come profession by profession', () => {
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length);
    expect([...new Set(PUZZLES.map((p) => p.profession))]).toEqual([...PUZZLE_PROFESSIONS]);
    expect(PUZZLES.map((p) => PUZZLE_PROFESSIONS.indexOf(p.profession))).toEqual(PUZZLES.map((p) => PUZZLE_PROFESSIONS.indexOf(p.profession)).sort((a, b) => a - b));
  });
  it('marks follow the rules', () => {
    expect(markOf([['drill', 'hold']])).toBe(markOf([['drill', 'hold']]));
    expect(markOf([['drill', 'hold']])).not.toBe(markOf([['drill', 'rub']]));
    expect(markOf([['drill', 'hold'], 1])).not.toBe(markOf([['drill', 'hold'], 2]));
  });
  /** If this fails, children have to solve the changed puzzles again. Fine if they really work differently now. */
  it('marks stay as they are', () => expect(Object.fromEntries(PUZZLES.map((p) => [p.id, p.mark]))).toMatchSnapshot());

  it.each(of('problem'))('%s can be solved right away', (_, { problem }) => {
    for (const level of ['easy', 'tricky'] as const) {
      const d = new Driver(7).do({ type: 'practice', level, problem });
      expect([d.s.phase, d.s.teeth.filter((t) => t.problem).length, d.s.level]).toEqual(['treat', 1, level]);
      expect(d.autoplay()).toBeLessThan(200);
      expect(d.s.phase).toBe('party');
    }
  });
  it.each(of('obstacle'))('%s can be solved right away', (_, { obstacle }) => {
    const d = new Driver(7).do({ type: 'practice', level: 'easy', obstacle });
    expect(d.s.obstacle?.id).toBe(obstacle);
    d.autoplay();
    expect(d.s.obstacle).toBe(null);
    // Nothing else is asked for, and no photo is taken of an exercise.
    d.wait(4);
    expect([d.s.phase, d.s.canContinue, d.s.photos.length]).toEqual(['party', true, 0]);
  });
  it.each([...of('game'), ...of('greeting'), ...of('setup'), ...of('surprise')])('%s can be solved right away', (_, { kind, ...exercise }) => {
    for (const level of ['simple', 'easy', 'tricky'] as const) {
      const d = new Driver(7).do({ type: 'practice', level, ...(exercise as Exercise) });
      expect(d.s.partyAt).toBe(Infinity);
      if (kind === 'game') expect(d.s.closeup).not.toBe(null);
      expect(d.autoplay(120)).toBeLessThan(110);
      expect([d.s.phase, d.s.photos.length]).toEqual(['party', 0]);
    }
  });
  it('healing the tooth does not count as mastering a surprise', () => {
    const d = new Driver(7).do({ type: 'practice', level: 'easy', surprise: 'hiccups' }).wait(0.5);
    const i = d.s.teeth.findIndex((t) => t.problem);
    Object.assign(d.s.teeth[i]!, { step: 2, progress: 0.98 });
    for (let k = 0; k < 8 && d.s.teeth[i]!.step === 2; k++) d.do({ type: 'order', order: 'aah' }).wait(0.4).hold('shower', () => d.tooth(i), 0.6);
    expect([d.s.teeth[i]!.step, d.s.partyAt]).toEqual([0, Infinity]);
  });
  it('a surprise that ends by itself comes back until it is dealt with', () => {
    const d = new Driver(7).do({ type: 'practice', level: 'easy', surprise: 'germs' }).wait(17);
    expect([d.s.partyAt, d.s.surprise?.stage]).toEqual([Infinity, 'running']);
  });
  /** The rule of the project: whatever has a goal of its own is in this list. */
  it('nothing is missing: every little game, step in the chair, greeting, surprise and wish', () => {
    const ids = new Set(PUZZLES.map((p) => p.id));
    for (const steps of Object.values(PROBLEMS)) for (const { game, thing } of steps) if (game) expect(ids).toContain(`dentist/game-${game}${thing ? `-${thing}` : ''}`);
    for (const id of Object.keys(PROBLEMS)) expect(ids).toContain(`dentist/${id}`);
    for (const id of Object.keys(OBSTACLES)) expect(ids).toContain(`dentist/mouth-${id}`);
    for (const id of GREETING_IDS) expect(ids).toContain(`dentist/hello-${id}`);
    for (const id of SETUPS) expect(ids).toContain(`dentist/setup-${id}`);
    for (const id of SURPRISE_IDS) expect(ids).toContain(`dentist/surprise-${id}`);
    for (const id of TROUBLES) expect(ids).toContain(`race/${id}`);
    for (const [name, plan] of Object.entries(CLINIC_PLANS)) for (const id of Object.keys(plan.ailments)) expect(ids).toContain(`${name}/${id}`);
    for (const who of ['race/race', 'race/prep', 'ent/finale', 'skin/finale', 'optics/finale', 'beauty/finale', 'neuro/finale']) expect(ids).toContain(who);
    expect(of('finale').flatMap(([, { game }]) => game ?? [])).toEqual(['prep', ...RIDES, ...LAB_GAMES, ...BEAUTY_GAMES]);
    // Whatever customers of the hair salon ask for.
    const known = new Set(of('wish').map(([, { wish }]) => keyOf(wish)));
    for (let seed = 1; seed <= 400; seed++) { const salon = new Salon(seed); salon.dispatch({ type: 'start', level: 'tricky' }); for (const { wish } of salon.state.wishes) expect(known).toContain(keyOf(wish as Wish)); }
  });
  it('one after the other in the same chair, also from the middle of something', () => {
    const game = new Game(3);
    let number = game.state.patientNumber;
    for (const [, { problem }] of of('problem')) {
      game.dispatch({ type: 'practice', level: 'easy', problem });
      game.dispatch({ type: 'takeTool', tool: 'drill' });
      for (let i = 0; i < 30; i++) game.tick();
      expect(game.state.patientNumber).toBe(++number);
      expect(game.state.teeth.some((t) => t.problem === problem)).toBe(true);
    }
  });
  it.each(of('wish'))('%s can be solved', (_, { wish }) => {
    for (const seed of [1, 2, 3]) {
      const salon = new Salon(seed, { wishes: [wish], fitting: true });
      salon.dispatch({ type: 'start', level: 'easy' });
      expect(salon.state.wishes[0]!.progress).toBeLessThan(1);
      followHelp(salon);
      expect(salon.state.wishes[0]!.progress).toBe(1);
    }
  });
  it('there is somebody for every wish, whatever the dice say', () => {
    for (const [id, { wish }] of of('wish')) for (let seed = 1; seed <= 60; seed++) expect(suits(wish, new Salon(seed * 7919, { wishes: [wish], fitting: true }).state.head as Head), `${id} ${seed}`).toBe(true);
  });
  it.each(of('case'))('%s can be solved', (_, task, { profession }) => {
    if (profession === 'race') {
      const belly = new Belly(4, { troubles: [task.case as 'bloat'], alone: true });
      belly.dispatch({ type: 'start', level: 'easy' });
      cureAll(belly);
      for (let i = 0; i < 1200; i++) belly.tick();
      expect([belly.state.phase, belly.state.troubles[0]!.solved]).toEqual(['relief', true]);
      return;
    }
    const plan = CLINIC_PLANS[profession as keyof typeof CLINIC_PLANS];
    for (const seed of [1, 2, 3, 4]) {
      const clinic = new Clinic(plan, seed, { ailments: [task.case] });
      clinic.dispatch({ type: 'start', level: 'tricky' });
      if ((plan.ailments as Record<string, { grownUps?: boolean }>)[task.case]!.grownUps) expect(isChild(clinic.state.head.look.kind)).toBe(false);
      healAll(clinic);
    }
  });
});
