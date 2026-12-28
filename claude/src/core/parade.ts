import { Rng } from './rng';
import { STEP } from './stepper';

/** The popping parade: a mat of bubbles that grow, ripen and want to be popped. Several fingers may help. */
export const PARADE_COLS = 7;
export const PARADE_ROWS = 4;
export const PARADE_SECONDS = 40;
/** From here on a bubble is ripe; at 1 it bursts by itself. */
export const RIPE = 0.55;
export const STREAK = 5;
export const PARADE_GOALS = { easy: [22, 57], tricky: [34, 80] } as const;
const REST = [0.4, 2.2] as const;
/** At the end everything ripens at once. */
export const WAVE_SECONDS = 8;

export interface Bubble {
  /** 0 just begun to 1 about to burst; negative while the place rests. */
  size: number;
  /** Growth in a second. */
  speed: number;
  kind: 'plain' | 'gold' | 'beetle';
}
export type ParadeCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'tap'; index: number };
export type ParadeEvent =
  | { type: 'popped'; index: number; gold: boolean; points: number; streak: number }
  | { type: 'squeaked'; index: number }
  | { type: 'flew'; index: number }
  | { type: 'burst'; index: number }
  | { type: 'wave' }
  | { type: 'finished'; stars: number };
export interface ParadeState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'done';
  since: number;
  bubbles: Bubble[];
  points: number;
  streak: number;
  best: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyParadeState = DeepReadonly<ParadeState>;

export class Parade {
  private readonly data: ParadeState;
  private readonly rng: Rng;
  private events: ParadeEvent[] = [];

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, bubbles: [], points: 0, streak: 0, best: 0, stars: 0 };
    this.rng = new Rng(this.data);
    this.data.bubbles = Array.from({ length: PARADE_COLS * PARADE_ROWS }, () => ({ ...this.fresh(), size: this.rng.range(-0.6, 0.5) }));
  }

  get state(): ReadonlyParadeState { return this.data; }
  private told = false;
  /** The big finish has begun. */
  private get wave(): boolean { return this.data.time - this.data.since > PARADE_SECONDS - WAVE_SECONDS; }

  drainEvents(): ParadeEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private fresh(): Bubble {
    const roll = this.rng.next();
    const quick = this.data.level === 'easy' ? 1 : 1.35;
    const speed = this.rng.range(0.16, 0.3) * quick;
    return { size: -this.rng.range(REST[0], REST[1]) * speed, speed, kind: roll < 0.13 ? 'gold' : roll < 0.2 ? 'beetle' : 'plain' };
  }

  dispatch(command: ParadeCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      s.phase = 'play';
      s.since = s.time;
      return;
    }
    const { index } = command;
    const b = s.phase === 'play' ? s.bubbles[index] : undefined;
    if (!b || b.size < 0.08) return;
    if (b.kind === 'beetle') {
      s.bubbles[index] = this.fresh();
      this.events.push({ type: 'flew', index });
      return;
    }
    if (b.size < RIPE) {
      s.streak = 0;
      this.events.push({ type: 'squeaked', index });
      return;
    }
    s.streak++;
    s.best = Math.max(s.best, s.streak);
    const gold = b.kind === 'gold';
    const points = (gold ? 3 : 1) + (s.streak % STREAK === 0 ? 2 : 0);
    s.points += points;
    s.bubbles[index] = this.fresh();
    this.events.push({ type: 'popped', index, gold, points, streak: s.streak });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase !== 'play') return;
    const wave = this.wave;
    if (wave && !this.told) { this.told = true; this.events.push({ type: 'wave' }); }
    s.bubbles.forEach((b, i) => {
      b.size += b.speed * STEP * (wave ? 2 : 1);
      if (b.size < 1) return;
      const { kind } = b;
      s.bubbles[i] = this.fresh();
      // A missed bubble costs nothing.
      this.events.push({ type: kind === 'beetle' ? 'flew' : 'burst', index: i });
    });
    if (s.time - s.since < PARADE_SECONDS) return;
    s.phase = 'done';
    const [two, three] = PARADE_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
