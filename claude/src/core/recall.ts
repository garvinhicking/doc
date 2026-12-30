import { Rng } from './rng';
import { STEP } from './stepper';

/** Memories that lie about in a head: only good and funny ones. */
export const PICTURES = [
  'icecream', 'cake', 'puppy', 'snowman', 'treehouse', 'kite', 'swim', 'goal', 'balloon', 'campfire',
  'rainbow', 'sandcastle', 'bike', 'pancake', 'puddle', 'present', 'comet', 'sockcat', 'pirate', 'guitar',
  'butterfly', 'spaghetti', 'tent', 'slide', 'granny', 'pillow', 'sunflower', 'ghost', 'rocket', 'cow',
] as const;
export type Picture = (typeof PICTURES)[number];
export const TONES = ['drum', 'trumpet', 'bell', 'frog', 'laugh', 'piano', 'bird', 'cuckoo', 'whoopee', 'hiccup'] as const;
export type Tone = (typeof TONES)[number];
export type Memory = Picture | Tone;
export const isTone = (m: Memory): m is Tone => (TONES as readonly string[]).includes(m);

export const PAIRS = { easy: 4, tricky: 6 } as const;
/** How many of them are heard. */
const HEARD = { easy: 1, tricky: 2 } as const;
/** Missed pairs that could have been known, for three stars and for two. */
export const RECALL_LIMITS = { easy: [2, 5], tricky: [4, 9] } as const;
export const SCREWS = [{ x: -330, y: 420 }, { x: -120, y: 300 }, { x: 120, y: 300 }, { x: 330, y: 420 }] as const;
const SCREW_REACH = 92;
/** Seconds the drill needs for one screw. */
export const SCREW_SECONDS = 0.55;
export const FOLD_REACH = 82;
/** So long two different ones can be compared. */
export const LOOK_AGAIN = 1.5;
/** The last pair can be enjoyed before the lid closes. */
const ENJOY = 1.6;

/** Folds of the brain in scene coordinates. */
export function foldsFor(pairs: number): { x: number; y: number }[] {
  const rows = pairs > 4 ? 3 : 2;
  return Array.from({ length: pairs * 2 }, (_, i) => {
    const [col, row] = [i % 4, Math.floor(i / 4)];
    // Both halves lie a little apart, and every other fold sits lower.
    return { x: (col - 1.5) * 200 + (col < 2 ? -22 : 22), y: (rows === 3 ? 330 + row * 172 : 400 + row * 200) + (col % 2 ? 14 : -14) };
  });
}

export interface Fold {
  x: number;
  y: number;
  memory: Memory;
  /** Lies open for good. */
  found: boolean;
  /** Somebody has looked at it before. */
  seen: boolean;
}
export type RecallCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'touch'; x: number; y: number } | { type: 'lift' };
export type RecallEvent =
  | { type: 'unscrewed'; index: number }
  | { type: 'opened' }
  | { type: 'pressed'; index: number; memory: Memory }
  | { type: 'pair'; memory: Memory; left: number }
  | { type: 'different' }
  | { type: 'finished'; stars: number };
export interface RecallState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'lid' | 'play' | 'done';
  since: number;
  /** How far each screw is out, 0 to 1. */
  screws: number[];
  folds: Fold[];
  /** Folds that are open but not found yet. */
  open: number[];
  openedAt: number;
  /** Where the finger drills, or null. */
  finger: { x: number; y: number } | null;
  points: number;
  misses: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyRecallState = DeepReadonly<RecallState>;

export class Recall {
  private readonly data: RecallState;
  private readonly rng: Rng;
  private events: RecallEvent[] = [];
  private endAt = Infinity;

  /** `used` are memories of earlier rounds; they come back only when nothing else is left. */
  constructor(seed: number, private readonly used: readonly Memory[] = []) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, screws: SCREWS.map(() => 0), folds: [], open: [], openedAt: 0, finger: null, points: 0, misses: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyRecallState { return this.data; }
  drainEvents(): RecallEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }
  /** Everything that is in this head. */
  get memories(): Memory[] { return [...new Set(this.data.folds.map((f) => f.memory))]; }

  private draw<T extends Memory>(from: readonly T[], n: number): T[] {
    const age = (m: T): number => this.used.lastIndexOf(m);
    return this.rng.shuffle(from).sort((a, b) => age(a) - age(b)).slice(0, n);
  }

  dispatch(command: RecallCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      const pairs = PAIRS[command.level];
      const memories = [...this.draw(TONES, HEARD[command.level]), ...this.draw(PICTURES, pairs - HEARD[command.level])];
      const cards = this.rng.shuffle([...memories, ...memories]);
      Object.assign(s, { level: command.level, phase: 'lid', since: s.time, folds: foldsFor(pairs).map((at, i) => ({ ...at, memory: cards[i]!, found: false, seen: false })) });
      return;
    }
    if (command.type === 'lift') { s.finger = null; return; }
    const { x, y } = command;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const fresh = s.finger === null;
    s.finger = { x, y };
    if (s.phase === 'play' && fresh) this.press(x, y);
  }

  private press(x: number, y: number): void {
    const s = this.data;
    let index = -1;
    let near: number = FOLD_REACH;
    s.folds.forEach((f, i) => { const d = Math.hypot(f.x - x, f.y - y); if (d < near) { near = d; index = i; } });
    const fold = s.folds[index];
    if (!fold || fold.found) return;
    if (s.open.length === 2) s.open = [];
    this.events.push({ type: 'pressed', index, memory: fold.memory });
    // The same one again: once more to look at or listen to.
    if (s.open.includes(index)) return;
    const known = fold.seen;
    s.open.push(index);
    s.openedAt = s.time;
    if (s.open.length === 2) this.compare(known);
    fold.seen = true;
  }

  /** `known` tells whether the second one had been open before. */
  private compare(known: boolean): void {
    const s = this.data;
    const [a, b] = s.open.map((i) => s.folds[i]!) as [Fold, Fold];
    if (a.memory === b.memory) {
      a.found = b.found = true;
      s.open = [];
      s.points++;
      const left = PAIRS[s.level] - s.points;
      this.events.push({ type: 'pair', memory: a.memory, left });
      if (!left) this.endAt = s.time + ENJOY;
      return;
    }
    // It only counts if the right place could have been known.
    const partner = s.folds.find((f) => f !== a && f.memory === a.memory)!;
    if (partner.seen || known) s.misses++;
    this.events.push({ type: 'different' });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'lid') return this.unscrew();
    if (s.phase !== 'play') return;
    if (s.open.length === 2 && s.time - s.openedAt > LOOK_AGAIN) s.open = [];
    if (s.time < this.endAt) return;
    s.phase = 'done';
    s.open = [];
    const [three, two] = RECALL_LIMITS[s.level];
    s.stars = s.misses <= three ? 3 : s.misses <= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }

  private unscrew(): void {
    const s = this.data;
    if (!s.finger) return;
    const { x, y } = s.finger;
    const i = SCREWS.findIndex((p, k) => s.screws[k]! < 1 && Math.hypot(p.x - x, p.y - y) < SCREW_REACH);
    if (i < 0) return;
    s.screws[i] = Math.min(1, s.screws[i]! + STEP / SCREW_SECONDS);
    if (s.screws[i]! < 1) return;
    this.events.push({ type: 'unscrewed', index: i });
    if (s.screws.some((v) => v < 1)) return;
    s.phase = 'play';
    s.since = s.time;
    // The finger that drilled presses nothing yet.
    this.events.push({ type: 'opened' });
  }

  /** What the question mark points at. */
  next(): { x: number; y: number } | null {
    const s = this.data;
    if (s.phase === 'lid') return SCREWS.find((_, i) => s.screws[i]! < 1) ?? null;
    if (s.phase !== 'play') return null;
    const free = s.folds.filter((f, i) => !f.found && !s.open.includes(i));
    if (s.open.length === 1) {
      const { memory } = s.folds[s.open[0]!]!;
      const partner = free.find((f) => f.memory === memory && f.seen);
      if (partner) return partner;
    } else {
      // Two that are known already
      const twin = free.find((f) => f.seen && free.some((o) => o !== f && o.seen && o.memory === f.memory));
      if (twin) return twin;
    }
    return free.find((f) => !f.seen) ?? free[0] ?? null;
  }
}
