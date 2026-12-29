import { Rng } from './rng';
import { STEP } from './stepper';

/** How somebody gets to the emergency room: five vehicles, one set of rules. */
export const RIDES = ['ambulance', 'boat', 'helicopter', 'sled', 'spaceship'] as const;
export type RideKind = (typeof RIDES)[number];
export const isRide = (game: unknown): game is RideKind => RIDES.includes(game as RideKind);

/** What gets in the way. All of them are figures of our own. */
export const BARRIERS = {
  ambulance: ['car', 'icecream', 'roller', 'kid', 'roadworks', 'pothole', 'yeti', 'bathtub', 'cow', 'pizza', 'snail', 'hedgehog'],
  boat: ['whirl', 'paperboat', 'jetski', 'swimmer', 'swan', 'croc', 'palm', 'snake', 'nessie', 'walrus', 'duck', 'bottle'],
  helicopter: ['cloud', 'bolt', 'mast', 'pylon', 'plane', 'bumblecopter', 'rocket', 'drone', 'crane', 'parrot', 'sock', 'pig'],
  sled: ['fir', 'stump', 'stone', 'icehole', 'iceblock', 'bigyeti', 'skier', 'boarder', 'gondola', 'icetooth', 'snowman', 'penguin'],
  spaceship: ['mars', 'star', 'wormhole', 'camper', 'santa', 'liberty', 'toaster', 'teapot', 'ufo', 'scooter', 'comet', 'vacuum', 'fridge'],
} as const satisfies Record<RideKind, readonly string[]>;
export type Barrier = (typeof BARRIERS)[RideKind][number];

/** Back, middle, front: where the ground of each lane is, in scene coordinates. */
export const LANE_Y: Readonly<Record<RideKind, readonly [number, number, number]>> = { ambulance: [585, 695, 815], boat: [585, 695, 815], helicopter: [430, 610, 790], sled: [585, 695, 815], spaceship: [410, 600, 790] };
export const LANES = 3;
/** The way is measured in seconds at full speed. */
export const RIDE_SECONDS = 60;
export const MAX_HITS = 4;
export const SPIN_SECONDS = 1.3;
export const END_SECONDS = 5.5;
/** Nothing counts for so long after the spin. */
const MERCY = 1.6;
const PICK_UP = 0.45;
const LANE_CHANGE = 4.6;
/** Where things touch, in seconds of the way before and behind the middle of the vehicle: its nose is further out. */
const NOSE = 0.42;
const TAIL = 0.25;
const FIRST = 4;
const LAST = RIDE_SECONDS - 2.5;
const PLANS = { easy: { gap: [2.3, 3], double: 0.3 }, tricky: { gap: [1.6, 2.1], double: 0.55 } } as const;
/** No lane stays free for more rows than this. */
const IDLE_ROWS = 4;

export interface Hurdle { /** One of the barriers, or something that was added from outside. */ kind: string; at: number; lane: number; hit: boolean }
export interface RideState {
  kind: RideKind;
  time: number;
  phase: 'drive' | 'arrive' | 'lost' | 'done';
  since: number;
  way: number;
  /** Share of full speed. */
  speed: number;
  /** Where it is heading, and where it is on the way there. */
  lane: number;
  pos: number;
  hits: number;
  spinUntil: number;
  safeUntil: number;
  hurdles: Hurdle[];
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyRideState = DeepReadonly<RideState>;
export type RideCommand =
  | { type: 'start'; level: 'easy' | 'tricky' }
  /** Straight to a lane. */
  | { type: 'lane'; lane: number }
  | { type: 'step'; by: 1 | -1 };
export type RideEvent =
  | { type: 'started' }
  | { type: 'swerved' }
  | { type: 'crashed'; into: string; hits: number; lane: number }
  | { type: 'restarted' }
  | { type: 'halfway' }
  | { type: 'lost' }
  | { type: 'arrived' }
  /** The patient complains on the way in. */
  | { type: 'ouch' }
  | { type: 'finished'; stars: number };

/** Whether this visit begins with a ride: every other one does. */
export const rideComes = (seed: number, patient: number): boolean => Rng.fromSeed((seed ^ Math.imul(patient, 0x9e3779b1)) >>> 0).chance(0.5);

export function createHurdles(rng: Rng, kinds: readonly string[], level: 'easy' | 'tricky'): Hurdle[] {
  const { gap, double } = PLANS[level];
  const out: Hurdle[] = [];
  const idle = [0, 0, 0];
  let bag: string[] = [];
  // Nothing comes twice before everything has been there.
  const draw = (): string => { if (!bag.length) bag = rng.shuffle(kinds); return bag.pop()!; };
  for (let at = FIRST; at < LAST; at += rng.range(gap[0], gap[1])) {
    const longest = idle.indexOf(Math.max(...idle));
    const first = idle[longest]! >= IDLE_ROWS - 1 ? longest : rng.int(0, LANES - 1);
    const lanes = [first];
    // At least one lane always stays open.
    if (rng.chance(double)) lanes.push((first + rng.int(1, 2)) % LANES);
    for (const lane of lanes) out.push({ kind: draw(), at, lane, hit: false });
    idle.forEach((n, i) => { idle[i] = lanes.includes(i) ? 0 : n + 1; });
  }
  return out;
}

export class Ride {
  private readonly data: RideState;
  private readonly rng: Rng;
  private events: RideEvent[] = [];
  private running = false;
  private cries = 0;

  /** `more` obstacles come on top of those that belong to the vehicle. */
  constructor(seed: number, kind: RideKind, private readonly more: readonly string[] = []) {
    this.rng = Rng.fromSeed(seed);
    this.data = { kind, time: 0, phase: 'drive', since: 0, way: 0, speed: 0, lane: 1, pos: 1, hits: 0, spinUntil: -1, safeUntil: -1, hurdles: [], stars: 0 };
  }

  get state(): ReadonlyRideState { return this.data; }
  /** Broken for good; the patient has wings now. */
  get failed(): boolean { return this.data.hits >= MAX_HITS; }
  drainEvents(): RideEvent[] { const out = this.events; this.events = []; return out; }

  dispatch(command: RideCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (this.running) return;
      this.running = true;
      s.hurdles = createHurdles(this.rng, [...BARRIERS[s.kind], ...this.more], command.level);
      this.events.push({ type: 'started' });
      return;
    }
    // While it whirls round the wish is kept for the moment it goes on.
    if (!this.running || s.phase !== 'drive') return;
    const lane = Math.max(0, Math.min(LANES - 1, Math.round(command.type === 'lane' ? command.lane : s.lane + command.by)));
    if (!Number.isFinite(lane) || lane === s.lane) return;
    s.lane = lane;
    this.events.push({ type: 'swerved' });
  }

  private enter(phase: RideState['phase']): void { this.data.phase = phase; this.data.since = this.data.time; }

  tick(): void {
    const s = this.data;
    if (!this.running) return;
    s.time += STEP;
    if (s.phase === 'drive') return this.drive();
    if (s.phase === 'done') return;
    const age = s.time - s.since;
    if (s.phase === 'arrive') {
      s.speed = Math.max(0, s.speed - STEP);
      // Twice, and once more for good measure.
      if (this.cries < 3 && age > 1.5 + this.cries * 1.1) { this.cries++; this.events.push({ type: 'ouch' }); }
    }
    if (age < END_SECONDS) return;
    s.stars = this.failed ? 0 : s.hits === 0 ? 3 : s.hits < 3 ? 2 : 1;
    this.enter('done');
    this.events.push({ type: 'finished', stars: s.stars });
  }

  private drive(): void {
    const s = this.data;
    if (s.time < s.spinUntil) return;
    if (s.spinUntil > 0) { s.spinUntil = -1; this.events.push({ type: 'restarted' }); }
    s.speed = Math.min(1, s.speed + PICK_UP * STEP);
    const move = LANE_CHANGE * STEP;
    s.pos += Math.max(-move, Math.min(move, s.lane - s.pos));
    const before = s.way;
    s.way += s.speed * STEP;
    if (before < RIDE_SECONDS / 2 && s.way >= RIDE_SECONDS / 2) this.events.push({ type: 'halfway' });
    if (s.time >= s.safeUntil) {
      const met = s.hurdles.find((h) => !h.hit && h.at - s.way < NOSE && s.way - h.at < TAIL && Math.abs(h.lane - s.pos) < 0.5);
      if (met) return this.crash(met);
    }
    if (s.way >= RIDE_SECONDS) { this.enter('arrive'); this.events.push({ type: 'arrived' }); }
  }

  private crash(into: Hurdle): void {
    const s = this.data;
    into.hit = true;
    s.hits++;
    s.speed = 0;
    s.spinUntil = s.time + SPIN_SECONDS;
    s.safeUntil = s.spinUntil + MERCY;
    // It comes to rest in the lane where it was hit.
    s.lane = s.pos = into.lane;
    this.events.push({ type: 'crashed', into: into.kind, hits: s.hits, lane: into.lane });
    if (s.hits < MAX_HITS) return;
    this.enter('lost');
    this.events.push({ type: 'lost' });
  }

  /** The lane that is free for the longest time, the nearest one if in doubt; never through something in the middle. */
  next(): number {
    const { hurdles, way, lane } = this.data;
    const free = (l: number): number => Math.min(3, (hurdles.find((h) => !h.hit && h.lane === l && h.at > way - TAIL)?.at ?? Infinity) - way);
    const worth = (l: number): number => (Math.abs(l - lane) === 2 && free(1) < 1.1 ? -1 : free(l) < 0.8 && l !== lane ? -1 : free(l));
    return [0, 1, 2].sort((a, b) => worth(b) - worth(a) || Math.abs(a - lane) - Math.abs(b - lane))[0]!;
  }
}
/** How far one has come, 0 to 1. */
export const rideShare = (s: ReadonlyRideState): number => Math.min(1, s.way / RIDE_SECONDS);
