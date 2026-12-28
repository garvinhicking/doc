import { Rng } from './rng';
import { STEP } from './stepper';

/** The nose factory: heads ride past on a belt, each wants a certain nose, and the belt gets faster. */
export const BELT_SECONDS = 50;
export const BELT_NOSES = 6;
/** The belt in scene coordinates. */
export const BELT = { from: -700, to: 700, y: 470 } as const;
/** Heads are this far apart. */
export const GAP = 330;
export const BELT_GOALS = { easy: [8, 20], tricky: [12, 28] } as const;
const SPEED = { easy: [105, 185], tricky: [140, 250] } as const;
export const BELT_STREAK = 4;
/** What is not a nose from the shelf but what grows if there is none. */
export const CARROT = -1;

export interface Rider {
  id: number;
  x: number;
  /** The nose it has ordered. */
  want: number;
  /** The nose it has got, `null` for none so far. */
  nose: number | null;
  /** Picks its looks. */
  face: number;
}
export type BeltCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'put'; rider: number; nose: number };
export type BeltEvent =
  | { type: 'fitted'; id: number; x: number; points: number; streak: number }
  | { type: 'odd'; id: number; x: number; nose: number }
  | { type: 'missed'; id: number; x: number }
  | { type: 'finished'; stars: number };
export interface BeltState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'done';
  since: number;
  riders: Rider[];
  streak: number;
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyBeltState = DeepReadonly<BeltState>;

export class NoseBelt {
  private readonly data: BeltState;
  private readonly rng: Rng;
  private events: BeltEvent[] = [];
  private nextId = 0;

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, riders: [], streak: 0, points: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyBeltState { return this.data; }

  drainEvents(): BeltEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  static speed(s: Pick<ReadonlyBeltState, 'level' | 'time' | 'since'>): number {
    const [slow, fast] = SPEED[s.level];
    return slow + (fast - slow) * Math.min(1, (s.time - s.since) / BELT_SECONDS);
  }

  private board(x: number): void {
    const { riders } = this.data;
    const last = riders.at(-1)?.want;
    let want: number;
    do want = this.rng.int(0, BELT_NOSES - 1); while (want === last);
    riders.push({ id: this.nextId++, x, want, nose: null, face: this.rng.int(0, 999) });
  }

  dispatch(command: BeltCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      Object.assign(s, { level: command.level, phase: 'play', since: s.time });
      // Two are on their way already, so nobody waits.
      this.board(BELT.from + GAP);
      this.board(BELT.from);
      return;
    }
    const rider = s.phase === 'play' ? s.riders.find((r) => r.id === command.rider) : undefined;
    if (!rider || rider.nose !== null || !Number.isInteger(command.nose) || command.nose < 0 || command.nose >= BELT_NOSES) return;
    rider.nose = command.nose;
    if (rider.nose !== rider.want) {
      s.streak = 0;
      this.events.push({ type: 'odd', id: rider.id, x: rider.x, nose: rider.nose });
      return;
    }
    s.streak++;
    const points = 1 + (s.streak % BELT_STREAK === 0 ? 2 : 0);
    s.points += points;
    this.events.push({ type: 'fitted', id: rider.id, x: rider.x, points, streak: s.streak });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase !== 'play') return;
    const by = NoseBelt.speed(s) * STEP;
    for (const r of s.riders) {
      r.x += by;
      if (r.x < BELT.to - 130 || r.nose !== null) continue;
      r.nose = CARROT;
      s.streak = 0;
      this.events.push({ type: 'missed', id: r.id, x: r.x });
    }
    s.riders = s.riders.filter((r) => r.x < BELT.to + 200);
    if (s.riders.at(-1)!.x >= BELT.from + GAP) this.board(s.riders.at(-1)!.x - GAP);
    if (s.time - s.since < BELT_SECONDS) return;
    s.phase = 'done';
    const [two, three] = BELT_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
