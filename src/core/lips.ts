import { Rng } from './rng';
import { STEP } from './stepper';

/** Inflatable lips: every stroke makes them bigger and the round worth more, until one is too many. */
export const LIP_ROUNDS = 5;
export const LIP_GOALS = { easy: [14, 45], tricky: [18, 65] } as const;
/** Strokes that are safe at least and at most. */
const LIMIT = { easy: [2, 8], tricky: [2, 9] } as const;
/** So many strokes before the last safe one the trembling begins, at least one and nobody knows how many. */
const LEAD = { easy: 3, tricky: 2 } as const;
/** A round nobody plays ends by itself. */
export const WAIT_SECONDS = 9;
const BANK_SECONDS = 1.3;
export const FLIGHT_SECONDS = 2.2;
/** Between two strokes the pump has to come up again. */
export const STROKE_SECONDS = 0.28;
/** What so many strokes are worth together. */
export const worth = (strokes: number): number => (strokes * (strokes + 1)) / 2;

export type LipCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'pump' } | { type: 'stop' };
export type LipEvent =
  | { type: 'pumped'; strokes: number; warning: boolean }
  | { type: 'banked'; points: number }
  /** Nobody has pumped at all. */
  | { type: 'slept' }
  | { type: 'flown'; lost: number }
  | { type: 'round'; round: number }
  | { type: 'finished'; stars: number };
export interface LipState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'banked' | 'flying' | 'done';
  since: number;
  round: number;
  strokes: number;
  /** The last stroke that still holds. Drawn by lot before the round, so the warning is honest. */
  limit: number;
  /** Trembles from this stroke on. */
  warnFrom: number;
  /** Limits of the rounds to come, every one different. */
  deck: number[];
  pumpedAt: number;
  /** How every round ended: points, 0 for a flight, -1 for a nap. */
  results: number[];
  points: number;
  stars: number;
}
export type ReadonlyLipState = Readonly<Omit<LipState, 'results' | 'deck'>> & { readonly results: readonly number[] };

export class Lips {
  private readonly data: LipState;
  private readonly rng: Rng;
  private events: LipEvent[] = [];

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, round: 1, strokes: 0, limit: 0, warnFrom: 1, deck: [], pumpedAt: -9, results: [], points: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyLipState { return this.data; }

  drainEvents(): LipEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Some more may be fine, or not. */
  static trembles(s: ReadonlyLipState): boolean { return s.phase === 'play' && s.strokes > 0 && s.strokes >= s.warnFrom; }
  /** How hard, 0 to 1. It only counts the strokes since it began, so it does not give the limit away. */
  static alarm(s: ReadonlyLipState): number { return Lips.trembles(s) ? Math.min(1, 0.4 + (s.strokes - s.warnFrom) * 0.3) : 0; }

  private enter(phase: LipState['phase']): void {
    this.data.phase = phase;
    this.data.since = this.data.time;
  }

  private begin(): void {
    const s = this.data;
    s.strokes = 0;
    s.limit = s.deck.shift()!;
    s.warnFrom = Math.max(1, s.limit - this.rng.int(1, LEAD[s.level]));
    this.enter('play');
    this.events.push({ type: 'round', round: s.round });
  }

  dispatch(command: LipCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      const [least, most] = LIMIT[s.level];
      s.deck = this.rng.shuffle(Array.from({ length: most - least + 1 }, (_, i) => least + i)).slice(0, LIP_ROUNDS);
      return this.begin();
    }
    if (s.phase !== 'play') return;
    if (command.type === 'stop') { if (s.strokes) this.bank(); return; }
    if (s.time - s.pumpedAt < STROKE_SECONDS) return;
    s.pumpedAt = s.time;
    s.since = s.time;
    if (s.strokes >= s.limit) {
      this.events.push({ type: 'flown', lost: worth(s.strokes) });
      s.results.push(0);
      return this.enter('flying');
    }
    s.strokes++;
    this.events.push({ type: 'pumped', strokes: s.strokes, warning: Lips.trembles(s) });
  }

  private bank(): void {
    const s = this.data;
    if (!s.strokes) {
      s.results.push(-1);
      this.events.push({ type: 'slept' });
      return this.enter('banked');
    }
    const points = worth(s.strokes);
    s.points += points;
    s.results.push(points);
    this.events.push({ type: 'banked', points });
    this.enter('banked');
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    const past = s.time - s.since;
    if (s.phase === 'play' && past >= WAIT_SECONDS) return this.bank();
    if (!(s.phase === 'banked' && past >= BANK_SECONDS) && !(s.phase === 'flying' && past >= FLIGHT_SECONDS)) return;
    if (s.round < LIP_ROUNDS) { s.round++; return this.begin(); }
    s.strokes = 0;
    const [two, three] = LIP_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.enter('done');
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
