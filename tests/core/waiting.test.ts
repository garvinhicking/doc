import { describe, expect, it } from 'vitest';
import { Belly } from '../../src/core/belly';
import { Clinic } from '../../src/core/clinic';
import { type Look, isChild } from '../../src/core/look';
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
  it('dentist: all characters come sooner or later, and never two of the same wait', () => {
    const d = new Driver(5);
    const met = new Set<string>();
    for (let visit = 0; visit < 160 && met.size < 11; visit++) {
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

/** Every profession with a waiting room behind the same handles. */
interface Room {
  /** Ends the visit and opens the waiting room. */
  open(): void;
  guests(): readonly unknown[];
  call(guest: number): void;
  out(): void;
  waiting(): unknown;
  seat(seats: unknown): void;
}
const lookOf = (guest: unknown): Look => { const g = guest as { patient?: { look: Look }; head?: { look: Look } }; return (g.patient ?? g.head!).look; };
const troubleOf = (guest: unknown): unknown => { const g = guest as { teeth?: { problem: unknown }[]; ids?: unknown; wishes?: unknown; obstacle?: { id: string } | null }; return g.teeth ? [g.teeth.map((t) => t.problem), g.obstacle?.id] : g.ids ?? g.wishes; };
const who = (guest: unknown): string => JSON.stringify([lookOf(guest), troubleOf(guest)]);

const clinicRoom = (plan: ConstructorParameters<typeof Clinic>[0]) => (seed: number): Room => {
  const c = new Clinic(plan, seed, {});
  c.dispatch({ type: 'start', level: 'easy' });
  return {
    open: () => { for (let i = 0; i < 30 && !c.state.guests.length; i++) { if (c.state.phase !== 'party') healAll(c); wait(c, 1.1); c.dispatch({ type: 'invite' }); if (!c.state.guests.length) c.dispatch({ type: 'nextPatient' }); } },
    guests: () => c.state.guests, call: (guest) => c.dispatch({ type: 'nextPatient', guest }), out: () => c.dispatch({ type: 'everybodyOut' }), waiting: () => c.waiting, seat: (seats) => c.dispatch({ type: 'seat', seats }),
  };
};
const ROOMS: Record<string, (seed: number) => Room> = {
  dentist: (seed) => {
    const d = new Driver(seed);
    return {
      open: () => { Object.assign(d.game.state, { obstacle: null, phase: 'party', partyAt: d.s.time - 4, canContinue: true }); d.do({ type: 'invite' }); },
      guests: () => d.s.guests, call: (guest) => { d.do({ type: 'nextPatient', guest }); }, out: () => { d.do({ type: 'everybodyOut' }); }, waiting: () => d.game.waiting, seat: (seats) => { d.do({ type: 'seat', seats }); },
    };
  },
  salon: (seed) => {
    const s = new Salon(seed);
    s.dispatch({ type: 'start', level: 'easy' });
    return {
      open: () => { Object.assign(s.state, { phase: 'party', partyAt: s.state.time - 4 }); s.dispatch({ type: 'invite' }); },
      guests: () => s.state.guests, call: (guest) => s.dispatch({ type: 'nextCustomer', guest }), out: () => s.dispatch({ type: 'everybodyOut' }), waiting: () => s.waiting, seat: (seats) => s.dispatch({ type: 'seat', seats }),
    };
  },
  belly: (seed) => {
    const b = new Belly(seed);
    b.dispatch({ type: 'start', level: 'easy' });
    return {
      open: () => { Object.assign(b.state, { phase: 'done' }); b.dispatch({ type: 'invite' }); },
      guests: () => b.state.guests, call: (guest) => b.dispatch({ type: 'nextPatient', guest }), out: () => b.dispatch({ type: 'everybodyOut' }), waiting: () => b.waiting, seat: (seats) => b.dispatch({ type: 'seat', seats }),
    };
  },
  ...Object.fromEntries(Object.entries(CLINIC_PLANS).map(([name, plan]) => [name, clinicRoom(plan)])),
};

describe.each(Object.entries(ROOMS))('waiting room that stays: %s', (_, create) => {
  it('two stay on their chairs and exactly one is new', () => {
    for (const seed of seeds) {
      const room = create(seed);
      room.open();
      for (let visit = 0; visit < 5; visit++) {
        const before = room.guests().map(who);
        const chosen = (seed + visit) % 3;
        room.call(chosen);
        expect(room.guests()).toHaveLength(0);
        // An ambulance in between changes nothing.
        room.open();
        const after = room.guests().map(who);
        expect(after).toHaveLength(3);
        for (let i = 0; i < 3; i++) if (i === chosen) expect(before).not.toContain(after[i]); else expect(after[i]).toBe(before[i]);
      }
    }
  });
  it('sends everybody out, and three others come', () => {
    for (const seed of seeds) {
      const room = create(seed);
      room.out();
      room.open();
      const before = room.guests().map(who);
      room.out();
      const after = room.guests().map(who);
      expect(after).toHaveLength(3);
      for (const guest of after) expect(before).not.toContain(guest);
      room.call(0);
      room.out();
      expect(room.guests()).toHaveLength(0);
    }
  });
  it('is the same after it was kept on the device', () => {
    for (let seed = 1; seed < 25; seed++) {
      const room = create(seed);
      room.open();
      const guests = room.guests().map(who);
      const all = JSON.stringify(room.waiting());
      room.call(1);
      const two = JSON.stringify(room.waiting());
      const later = create(seed + 100);
      later.seat(JSON.parse(all));
      later.open();
      expect(later.guests().map(who)).toEqual(guests);
      const other = create(seed + 200);
      other.seat(JSON.parse(two));
      other.open();
      const seated = other.guests().map(who);
      expect([seated[0], seated[2]]).toEqual([guests[0], guests[2]]);
      expect(seated[1]).not.toBe(guests[1]);
    }
  });
  it('fills up with new people if what was kept is broken', () => {
    const room = create(3);
    room.open();
    const good = JSON.parse(JSON.stringify(room.waiting())) as Record<string, unknown>[];
    const spoilt = (change: (g: Record<string, unknown>) => void): unknown => { const copy = structuredClone(good); change(copy[1]!); return copy; };
    const inside = (g: Record<string, unknown>): Record<string, unknown> => (g.look ?? (g.head as { look: unknown }).look) as Record<string, unknown>;
    const broken = [
      spoilt((g) => { inside(g).kind = 'robot'; }), spoilt((g) => { delete inside(g).shape; }), spoilt((g) => { inside(g).skin = null; }), spoilt((g) => { inside(g).hair = 7; }),
      spoilt((g) => { for (const key of ['ids', 'wishes', 'problems']) if (key in g) g[key] = ['nonsense']; }), spoilt((g) => { for (const key of ['ids', 'wishes', 'problems']) if (key in g) g[key] = []; }),
    ];
    for (const seats of [undefined, null, 5, 'x', {}, [], [1, 'a', {}], ...broken]) {
      const later = create(9);
      later.seat(seats);
      later.open();
      expect(later.guests()).toHaveLength(3);
      if (broken.includes(seats)) expect(who(later.guests()[1])).not.toBe(who(room.guests()[1]));
      if (broken.includes(seats)) expect(who(later.guests()[0])).toBe(who(room.guests()[0]));
    }
  });
});

describe('kept characters', () => {
  it('a pirate who waits is the only pirate, before and after loading', () => {
    for (let seed = 1; seed < 20; seed++) {
      const room = ROOMS.dentist!(seed);
      room.open();
      for (let visit = 0; visit < 12; visit++) {
        const guises = room.guests().map((g) => lookOf(g).guise).filter(Boolean);
        expect(new Set(guises).size).toBe(guises.length);
        room.call(visit % 3);
        const kept = JSON.parse(JSON.stringify(room.waiting())) as unknown;
        room.seat(kept);
        room.open();
      }
    }
  });
  it('nobody who waits has the name of the first patient after loading', () => {
    for (let seed = 1; seed < 30; seed++) {
      const room = ROOMS.dentist!(seed);
      room.open();
      const kept = JSON.parse(JSON.stringify(room.waiting())) as { name: string }[];
      const first = new Driver(seed + 50);
      kept[0]!.name = first.s.patient.name;
      first.do({ type: 'seat', seats: kept });
      expect(kept.map((g) => g.name)).not.toContain(first.s.patient.name);
    }
  });
});
