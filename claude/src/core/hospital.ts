import { BEAUTY } from './beauty';
import { Belly } from './belly';
import { CHECKUP } from './checkup';
import { Clinic, type Plan } from './clinic';
import { ENT } from './ent';
import { Game } from './game';
import { NEURO } from './neuro';
import { OPTICS } from './optics';
import { type Past, Recent } from './recent';
import { Rng } from './rng';
import { Seats, readSeats } from './seats';
import { Salon } from './salon';
import { SKIN } from './skin';
import { TRAUMA } from './trauma';

/** Who works in the hospital. Even a hairdresser, because hair can be an emergency. */
export const DOCTORS = ['dentist', 'salon', 'race', 'trauma', 'ent', 'skin', 'optics', 'beauty', 'neuro', 'checkup'] as const;
export type Doctor = (typeof DOCTORS)[number];
export const HOSPITAL_SEATS = 5;

/** Somebody who waits, and what their doctor has to know. Only the doctor can read the guest. */
export interface Card {
  doctor: Doctor;
  guest: unknown;
}

const PLANS: Record<Exclude<Doctor, 'dentist' | 'salon' | 'race'>, Plan> = { trauma: TRAUMA, ent: ENT, skin: SKIN, optics: OPTICS, beauty: BEAUTY, neuro: NEURO, checkup: CHECKUP };

/** Everybody is made by the rules of the doctor they are going to see. */
function newcomer(doctor: Doctor, seed: number, level: 'easy' | 'tricky', past: Past): unknown {
  if (doctor === 'dentist') return new Game(seed, { past }).newcomer();
  if (doctor === 'race') return new Belly(seed, { past }).newcomer(level);
  if (doctor === 'salon') return new Salon(seed, { past }).newcomer(level);
  return new Clinic(PLANS[doctor], seed, { past }).newcomer(level);
}
function isTreatable(doctor: Doctor, guest: unknown): boolean {
  if (doctor === 'dentist') return new Game(1).meet(guest) !== null;
  if (doctor === 'salon') return new Salon(1).admit(guest);
  return doctor === 'race' ? new Belly(1).admit(guest) : new Clinic(PLANS[doctor], 1).admit(guest);
}

/** The big waiting room: five people for five different doctors. */
export class Hospital {
  private readonly rng: Rng;
  private readonly seats = new Seats<Card>(HOSPITAL_SEATS);
  /** Who has just been at work. */
  private last: Doctor | null = null;

  constructor(seed: number, private readonly recent = new Recent()) { this.rng = Rng.fromSeed(seed); }

  get cards(): readonly Card[] { return this.seats.people; }
  /** To be kept on the device. */
  get waiting(): unknown { return this.seats.list; }

  /** Empty chairs are taken, always by somebody for a doctor nobody else is waiting for. */
  fill(level: 'easy' | 'tricky'): readonly Card[] {
    return this.seats.fill((others) => {
      const free = DOCTORS.filter((d) => !others.some((o) => o.doctor === d));
      const doctor = this.recent.of('hospital').pick(this.rng, free.filter((d) => d !== this.last));
      return { doctor, guest: newcomer(doctor, this.rng.int(0, 2 ** 31), level, this.recent.of(doctor)) };
    });
  }

  /** Somebody is called in. */
  call(card: Card): void {
    this.seats.take(card);
    this.last = card.doctor;
    this.recent.of('hospital').played(card.doctor);
  }

  everybodyOut(level: 'easy' | 'tricky'): readonly Card[] {
    this.seats.clear();
    return this.fill(level);
  }

  seat(raw: unknown): void {
    const met = new Set<unknown>();
    this.seats.put(readSeats(raw, ({ doctor, guest }): Card | null => {
      if (!DOCTORS.includes(doctor as Doctor) || met.has(doctor) || !isTreatable(doctor as Doctor, guest)) return null;
      met.add(doctor);
      return { doctor: doctor as Doctor, guest };
    }, HOSPITAL_SEATS));
  }
}
