import { describe, expect, it } from 'vitest';
import { Belly, CURES } from '../../src/core/belly';
import { CHECKUP, RULER, STATIONS } from '../../src/core/checkup';
import { BEAT, Clinic, type ReadonlyCase } from '../../src/core/clinic';
import { type Card, Hospital } from '../../src/core/hospital';
import { isChild } from '../../src/core/look';
import { KNOCKER, NEURO } from '../../src/core/neuro';
import { CHECKUP_ART } from '../../src/render/checkup-art';
import { follow } from '../support/clinic-play';
import { checkPlan } from '../support/clinic-plan';

checkPlan('checkup', CHECKUP, STATIONS);

describe('the big check', () => {
  it.each([['easy', 4], ['tricky', 5]] as const)('%s: %i stations at different places, and only children', (level, n) => {
    for (let seed = 0; seed < 60; seed++) {
      const guest = new Clinic(CHECKUP, seed).newcomer(level);
      expect(isChild(guest.head.look.kind)).toBe(true);
      expect(guest.ids).toHaveLength(n);
      const there = new Clinic(CHECKUP, seed + 1000);
      expect(there.admit(guest)).toBe(true);
      there.dispatch({ type: 'start', level });
      for (let i = 0; i < 240; i++) there.tick();
      expect(there.state.cases.map((c) => c.id)).toEqual(guest.ids);
      expect(new Set(there.state.cases.map((c) => c.zone)).size).toBe(n);
    }
  });
  it('sends grown-ups somewhere else', () => {
    let grown = 0;
    for (let seed = 0; seed < 30; seed++) {
      const guest = new Clinic(NEURO, seed).newcomer('easy');
      if (isChild(guest.head.look.kind)) continue;
      grown++;
      expect(new Clinic(CHECKUP, 1).admit({ head: guest.head, ids: ['hop'] })).toBe(false);
    }
    expect(grown).toBeGreaterThan(5);
  });
  it('names no size and no weight, whatever is said', () => {
    const c = (id: string): ReadonlyCase => ({ id } as ReadonlyCase);
    const said = STATIONS.flatMap((id) => [CHECKUP_ART.name(c(id)), CHECKUP_ART.complaint(c(id)), CHECKUP_ART.fact(id), ...CHECKUP_ART.steps(id)]).join(' ');
    expect(said).not.toMatch(/\bkg\b|Kilo|Zentimeter|\bcm\b|wieg|schwer|dick|dünn|zu klein|zu groß|kleiner als|größer als/i);
  });
  it('the whole bar can be taken, not only its knob', () => {
    const clinic = new Clinic(CHECKUP, 3, { ailments: ['measure'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    for (let i = 0; i < 240; i++) clinic.tick();
    clinic.dispatch({ type: 'enter', zone: 'ruler' });
    const { target } = clinic.state.cases[0]!;
    const y = RULER[0].y + (RULER[1].y - RULER[0].y) * target;
    for (const down of [true, true, false]) { clinic.dispatch({ type: 'pointer', x: -170, y, down }); clinic.tick(); }
    expect(clinic.state.cases[0]!.solved).toBe(true);
  });
  it('turns up in the hospital, and is still there after loading', () => {
    let met = 0;
    for (let seed = 0; seed < 40; seed++) {
      const hospital = new Hospital(seed);
      const cards = [...hospital.fill('easy')];
      if (!cards.some((c) => c.doctor === 'checkup')) continue;
      met++;
      const later = new Hospital(seed + 1);
      later.seat(JSON.parse(JSON.stringify(hospital.waiting)));
      expect(later.cards.map((c: Card) => c.doctor)).toEqual(cards.map((c) => c.doctor));
    }
    expect(met).toBeGreaterThan(10);
  });
});
describe('knocking along', () => {
  const inside = (): Clinic => {
    const clinic = new Clinic(NEURO, 5, { ailments: ['mri'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    for (let i = 0; i < 240; i++) clinic.tick();
    clinic.dispatch({ type: 'enter', zone: 'head' });
    expect(NEURO.ailments.mri!.moves.map((m) => m.way)).toEqual(['fit', 'pull', 'beat', 'guess']);
    for (let i = 0; i < 400 && clinic.current!.step < 2; i++) { const hint = clinic.next(); if (hint) follow(clinic, hint); clinic.tick(); }
    clinic.drainEvents();
    return clinic;
  };
  const tap = (clinic: Clinic): void => { for (const down of [true, false]) clinic.dispatch({ type: 'pointer', ...KNOCKER, down }); };
  /** Waits until the ring is this far. */
  const until = (clinic: Clinic, phase: number): void => { do clinic.tick(); while (Math.abs(((clinic.state.time / BEAT.ideal) % 1) - phase) > 0.02); };
  const good = (clinic: Clinic): boolean[] => clinic.drainEvents().flatMap((e) => (e.type === 'beat' ? [e.good] : []));
  it('the very first knock on the ring is good, and so is every other ring', () => {
    const clinic = inside();
    for (let i = 0; i < 4; i++) { until(clinic, 0.03); tap(clinic); until(clinic, 0.5); until(clinic, 0.03); until(clinic, 0.5); }
    expect(good(clinic)).toEqual([true, true, true, true]);
  });
  it('beside the ring counts a little, so everybody gets through', () => {
    const clinic = inside();
    let n = 0;
    for (; n < 60 && clinic.current!.step === 2; n++) { until(clinic, 0.5); tap(clinic); }
    expect(good(clinic).every((g) => !g)).toBe(true);
    expect([n > 20, n < 35]).toEqual([true, true]);
  });
});
describe('the breath test', () => {
  it('begins with a sip and is not to be heard', () => {
    expect(CURES.breath.steps.map((s) => s.tool)).toEqual(['juice', 'balloon']);
    const belly = new Belly(1, { troubles: ['breath'] });
    belly.dispatch({ type: 'start', level: 'easy' });
    belly.dispatch({ type: 'takeTool', tool: 'stethoscope' });
    belly.dispatch({ type: 'pointer', x: 0, y: 320, down: true });
    for (let i = 0; i < 400; i++) belly.tick();
    expect(belly.state.hears?.trouble ?? null).toBe(null);
    belly.dispatch({ type: 'takeTool', tool: 'balloon' });
    belly.dispatch({ type: 'pointer', x: CURES.breath.at.x, y: CURES.breath.at.y, down: true });
    for (let i = 0; i < 400; i++) belly.tick();
    expect(belly.state.troubles[0]).toMatchObject({ step: 0, solved: false });
  });
});
