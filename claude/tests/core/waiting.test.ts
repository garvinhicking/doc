import { describe, expect, it } from 'vitest';
import { Belly } from '../../src/core/belly';
import { Clinic } from '../../src/core/clinic';
import { isChild } from '../../src/core/look';
import { CLINIC_PLANS } from '../../src/core/puzzles';
import { Salon } from '../../src/core/salon';
import { cureAll, prepareAll } from '../support/belly-play';
import { healAll, wait } from '../support/clinic-play';
import { Driver } from '../support/play';
import { followHelp } from '../support/salon-play';

const seeds = [1, 2, 3, 4, 5, 6];

describe('waiting room', () => {
  it.each(seeds)('dentist: whoever is called in sits in the chair, with the same trouble (seed %i)', (seed) => {
    const d = new Driver(seed);
    for (let visit = 0; visit < 3; visit++) {
      d.do({ type: 'invite' });
      expect(d.s.guests).toHaveLength(0);
      d.autoplay();
      d.wait(3.1).do({ type: 'invite' }, { type: 'invite' });
      const { guests } = structuredClone(d.s);
      expect(guests).toHaveLength(3);
      expect(new Set(guests.map((g) => g.patient.name)).size).toBe(3);
      d.do({ type: 'nextPatient', guest: visit });
      expect(d.s.patient.look).toEqual(guests[visit]!.patient.look);
      expect(d.s.teeth.map((t) => t.problem)).toEqual(guests[visit]!.teeth.map((t) => t.problem));
      expect([d.s.obstacle?.id, d.s.guests.length, d.s.patientNumber]).toEqual([guests[visit]!.obstacle?.id, 0, visit + 2]);
    }
  });
  it('dentist: characters that were not called in come back, and never two of the same', () => {
    const d = new Driver(5);
    const met = new Set<string>();
    for (let visit = 0; visit < 40 && met.size < 11; visit++) {
      Object.assign(d.game.state, { obstacle: null, phase: 'party', partyAt: d.s.time - 4, canContinue: true });
      d.do({ type: 'invite' });
      const guises = d.s.guests.flatMap((g) => g.patient.look.guise ?? []);
      expect(new Set(guises).size).toBe(guises.length);
      const i = Math.max(0, d.s.guests.findIndex((g) => g.patient.look.guise && !met.has(g.patient.look.guise)));
      d.do({ type: 'nextPatient', guest: i });
      if (d.s.patient.look.guise) met.add(d.s.patient.look.guise);
    }
    expect(met.size).toBe(11);
  });
  it.each(Object.entries(CLINIC_PLANS))('%s: the chosen one comes with exactly these complaints', (_, plan) => {
    let rushes = 0;
    for (const seed of seeds) for (const level of ['easy', 'tricky'] as const) {
      const clinic = new Clinic(plan, seed, {});
      clinic.dispatch({ type: 'start', level });
      for (let visit = 0; visit < 3; visit++) {
        healAll(clinic);
        wait(clinic, 1.1);
        clinic.dispatch({ type: 'invite' });
        const guests = structuredClone(clinic.state.guests);
        const { urgent } = plan as { urgent?: string };
        if (!guests.length) {
          // Only an ambulance takes the choice away.
          clinic.dispatch({ type: 'nextPatient' });
          expect(clinic.state.cases[0]!.id).toBe(urgent);
          rushes++;
          continue;
        }
        expect(new Set(guests.map((g) => g.ids[0])).size).toBe(3);
        for (const g of guests) for (const id of g.ids) if ((plan.ailments as Record<string, { grownUps?: boolean }>)[id]!.grownUps) expect(isChild(g.head.look.kind)).toBe(false);
        clinic.dispatch({ type: 'nextPatient', guest: visit });
        const ids = clinic.state.cases.map((c) => c.id);
        expect(clinic.state.head.look).toEqual(guests[visit]!.head.look);
        expect(ids).toEqual(guests[visit]!.ids);
      }
    }
    expect(rushes > 0).toBe((plan as { urgent?: string }).urgent !== undefined);
  });
  it('salon and tummy practice keep their word as well', () => {
    const salon = new Salon(3);
    salon.dispatch({ type: 'start', level: 'easy' });
    followHelp(salon);
    if (salon.state.phase === 'style') salon.dispatch({ type: 'finish' });
    for (let i = 0; i < 200; i++) salon.tick();
    salon.dispatch({ type: 'invite' });
    const customer = structuredClone(salon.state.guests[2]!);
    salon.dispatch({ type: 'nextCustomer', guest: 2 });
    expect([salon.state.customer, salon.state.wishes.map((w) => w.wish)]).toEqual([2, customer.wishes]);
    expect(salon.state.head.look).toEqual(customer.head.look);

    const belly = new Belly(3);
    belly.dispatch({ type: 'start', level: 'easy' });
    cureAll(belly);
    prepareAll(belly);
    belly.dispatch({ type: 'invite' });
    const patient = structuredClone(belly.state.guests[1]!);
    expect(new Set(belly.state.guests.map((g) => g.ids[0])).size).toBe(3);
    belly.dispatch({ type: 'nextPatient', guest: 1 });
    expect([belly.state.patient, belly.state.troubles.map((t) => t.id)]).toEqual([2, patient.ids]);
  });
});
