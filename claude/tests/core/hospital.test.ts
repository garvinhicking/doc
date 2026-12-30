import { describe, expect, it } from 'vitest';
import { Belly } from '../../src/core/belly';
import { Clinic, type ClinicGuest } from '../../src/core/clinic';
import { Game } from '../../src/core/game';
import { type Card, DOCTORS, Hospital } from '../../src/core/hospital';
import { CLINIC_PLANS } from '../../src/core/puzzles';
import { Salon } from '../../src/core/salon';
import { cureAll } from '../support/belly-play';
import { healAll } from '../support/clinic-play';
import { Driver } from '../support/play';

const seeds = Array.from({ length: 12 }, (_, i) => i + 1);
const text = (cards: readonly Card[]): string[] => cards.map((c) => JSON.stringify(c));

describe('the hospital', () => {
  it.each(['easy', 'tricky'] as const)('five people wait for five different doctors, visit after visit (%s)', (level) => {
    const met = new Set<string>();
    for (const seed of seeds) {
      const hospital = new Hospital(seed);
      let before = hospital.fill(level);
      for (let visit = 0; visit < 12; visit++) {
        expect(new Set(before.map((c) => c.doctor)).size).toBe(5);
        const chosen = (seed + visit) % 5;
        const { doctor } = before[chosen]!;
        met.add(doctor);
        const old = text(before);
        hospital.call(before[chosen]!);
        const after = hospital.fill(level);
        const now = text(after);
        for (let i = 0; i < 5; i++) if (i !== chosen) expect(now[i]).toBe(old[i]);
        // Another doctor has something to do now.
        expect(after[chosen]!.doctor).not.toBe(doctor);
        before = after;
      }
    }
    expect([...met].sort()).toEqual([...DOCTORS].sort());
  });
  it('sends everybody out, and five others come', () => {
    const hospital = new Hospital(4);
    const old = text(hospital.fill('easy'));
    const now = text(hospital.everybodyOut('easy'));
    expect(now).toHaveLength(5);
    for (const card of now) expect(old).not.toContain(card);
  });
  it('is the same after it was kept on the device, and empty chairs stay where they are', () => {
    for (const seed of seeds) {
      const hospital = new Hospital(seed);
      const old = text(hospital.fill('tricky'));
      hospital.call(hospital.cards[2]!);
      const later = new Hospital(seed + 99);
      later.seat(JSON.parse(JSON.stringify(hospital.waiting)));
      const now = text(later.fill('easy'));
      for (const i of [0, 1, 3, 4]) expect(now[i]).toBe(old[i]);
      expect(new Set(later.cards.map((c) => c.doctor)).size).toBe(5);
    }
  });
  it('takes nobody it cannot read', () => {
    const hospital = new Hospital(1);
    const good = JSON.parse(JSON.stringify(hospital.fill('easy'))) as Card[];
    for (const raw of [null, 7, 'x', {}, [1, null, 'a'], good.map((c) => ({ ...c, doctor: 'baker' })), good.map((c) => ({ ...c, guest: {} })), good.map((c) => ({ ...c, guest: null })), good.map((_, i) => ({ doctor: good[(i + 1) % 5]!.doctor, guest: { ids: ['x'] } }))]) {
      const later = new Hospital(2);
      later.seat(raw);
      expect(later.cards).toHaveLength(0);
      expect(later.fill('easy')).toHaveLength(5);
    }
    const twins = new Hospital(2);
    twins.seat([good[0], good[0]]);
    expect(twins.cards).toHaveLength(1);
  });
});

describe('whoever is sent to a doctor', () => {
  const cards = seeds.flatMap((seed) => { const h = new Hospital(seed); return [...h.fill(seed % 2 ? 'easy' : 'tricky'), ...h.everybodyOut('easy')]; });
  it('is the first patient there, with the same trouble, and can be healed', () => {
    for (const { doctor, guest } of cards) {
      if (doctor === 'dentist') continue;
      if (doctor === 'salon') {
        const customer = structuredClone(guest) as { head: { look: unknown }; wishes: unknown[] };
        const salon = new Salon(5);
        expect(salon.admit(guest)).toBe(true);
        salon.dispatch({ type: 'start', level: 'easy' });
        expect([salon.state.head.look, salon.state.wishes.map((w) => w.wish)]).toEqual([customer.head.look, customer.wishes]);
        continue;
      }
      const { head, ids } = guest as ClinicGuest;
      const look = structuredClone(head.look);
      if (doctor === 'race') {
        const belly = new Belly(5);
        expect(belly.admit(guest)).toBe(true);
        belly.dispatch({ type: 'start', level: 'easy' });
        expect([belly.state.head.look, belly.state.troubles.map((t) => t.id)]).toEqual([look, ids]);
        cureAll(belly);
        continue;
      }
      const clinic = new Clinic(CLINIC_PLANS[doctor], 5);
      expect(clinic.admit(guest)).toBe(true);
      clinic.dispatch({ type: 'start', level: 'easy' });
      expect([clinic.state.head.look, clinic.state.cases.map((c) => c.id)]).toEqual([look, ids]);
      healAll(clinic);
      expect(clinic.state.cases.every((c) => c.solved)).toBe(true);
    }
  });
  it('sits in the dentist\'s chair, the first time and later, and the right child has the turn', () => {
    const people = cards.filter((c) => c.doctor === 'dentist');
    expect(people.length).toBeGreaterThan(3);
    const d = new Driver(8);
    people.slice(0, 4).forEach(({ guest }, visit) => {
      const kept = guest as { name: string; problems: [number, string][]; obstacle: string | null };
      expect(d.game.admit(guest, 'easy', ['Mia', 'Ben'], visit === 2 ? 0 : 1)).toBe(true);
      expect([d.s.patient.name, d.s.obstacle?.id ?? null, d.s.phase, d.s.patientNumber]).toEqual([kept.name, kept.obstacle, 'lights', visit + 1]);
      expect(d.s.teeth.flatMap((t, i) => (t.problem ? [[i, t.problem]] : []))).toEqual(kept.problems);
      expect([d.s.players, d.s.player, d.s.announcing]).toEqual([['Mia', 'Ben'], visit === 2 ? 0 : 1, true]);
      expect(d.game.admit(guest, 'easy')).toBe(false);
      Object.assign(d.game.state, { phase: 'party', announcing: false, partyAt: d.s.time - 4, canContinue: true });
    });
  });
  it('is not changed by the treatment as long as somebody still waits', () => {
    const card = cards.find((c) => c.doctor === 'skin')!;
    const before = JSON.stringify(card);
    const clinic = new Clinic(CLINIC_PLANS.skin, 5);
    clinic.admit(card.guest);
    clinic.dispatch({ type: 'start', level: 'easy' });
    healAll(clinic);
    expect(JSON.stringify(card)).toBe(before);
  });
  it('is refused where nobody can read the card', () => {
    expect([new Game(1).admit({}, 'easy'), new Clinic(CLINIC_PLANS.ent, 1).admit(null), new Belly(1).admit({ head: 1 })]).toEqual([false, false, false]);
  });
});
