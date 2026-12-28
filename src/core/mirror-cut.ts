import { Rng } from './rng';
import { STEP } from './stepper';

/** The mirror cut: a cucumber mask lies on the table, and what one pair of scissors does on the left, the other does on the right. */
export const CUT_SECONDS = 60;
export const MASKS = 3;
export const CUT_GOALS = { easy: [19, 30], tricky: [17, 30] } as const;
/** The mask from top to bottom, and where its middle is. */
export const SHEET = { top: 210, bottom: 780, x: 0, half: 330 } as const;
/** So many heights are cut one after the other. */
export const ROWS = 24;
/** Good is within this distance of the line. */
export const EXACT = { easy: 30, tricky: 21 } as const;
const REACH = 150;
const SHOW_SECONDS = 1.8;
export const rowY = (row: number): number => SHEET.top + ((SHEET.bottom - SHEET.top) * row) / (ROWS - 1);

export interface Olive { row: number; side: 0 | 1; out: number; hit: boolean }
export type CutCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'finger'; id: number; x: number; y: number; down: boolean };
export type CutEvent =
  | { type: 'snipped'; side: 0 | 1; x: number; y: number; good: boolean }
  | { type: 'rolled'; x: number; y: number }
  | { type: 'maskDone'; points: number; olives: number }
  | { type: 'newMask'; mask: number }
  | { type: 'finished'; stars: number };
export interface CutState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'cut' | 'show' | 'done';
  since: number;
  began: number;
  mask: number;
  /** Distance of the line from the middle, row by row, the same on both sides. */
  line: number[];
  /** What has been cut, by side and row. */
  cuts: [(number | null)[], (number | null)[]];
  olives: Olive[];
  /** Two hands have shared this mask; from then on nobody cuts for the other. */
  shared: boolean;
  /** Fingers and the side each one works on. */
  fingers: Record<number, { side: 0 | 1; x: number; y: number }>;
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyCutState = DeepReadonly<CutState>;

export class MirrorCut {
  private readonly data: CutState;
  private readonly rng: Rng;
  private events: CutEvent[] = [];

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, began: 0, mask: 1, line: [], cuts: [[], []], olives: [], shared: false, fingers: {}, points: 0, stars: 0 };
    this.rng = new Rng(this.data);
    this.lay();
  }

  get state(): ReadonlyCutState { return this.data; }

  drainEvents(): CutEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Whether two hands are at work, one on each side. */
  static paired(s: ReadonlyCutState): boolean { return new Set(Object.values(s.fingers).map((f) => f.side)).size === 2; }
  /** The next row on a side, `ROWS` if it is finished. */
  static next(s: ReadonlyCutState, side: 0 | 1): number { const i = s.cuts[side].findIndex((c) => c === null); return i < 0 ? ROWS : i; }

  private lay(): void {
    const s = this.data;
    const [a, b] = [this.rng.range(0.7, 1.5), this.rng.range(1.6, 3)];
    const [u, v] = [this.rng.range(0, 6), this.rng.range(0, 6)];
    const wild = s.level === 'easy' ? 42 : 60;
    s.line = Array.from({ length: ROWS }, (_, i) => {
      const t = i / (ROWS - 1);
      // A face more or less, with waves of its own.
      const oval = Math.sin(Math.PI * (0.16 + t * 0.7)) * 250;
      return Math.max(70, Math.min(300, oval + (Math.sin(t * 6.3 * a + u) + Math.sin(t * 6.3 * b + v) * 0.6) * wild));
    });
    s.shared = false;
    s.cuts = [s.line.map(() => null), s.line.map(() => null)];
    // The first mask is for getting used to it.
    const n = s.mask === 1 ? (s.level === 'easy' ? 0 : 1) : s.level === 'easy' ? 2 : 3;
    s.olives = Array.from({ length: n }, (_, i): Olive => ({ row: Math.round(((i + 1) * ROWS) / (n + 1)) + this.rng.int(-1, 1), side: this.rng.chance(0.5) ? 0 : 1, out: this.rng.chance(0.5) ? -1 : 1, hit: false }));
  }

  /** Beside the line, so whoever stays on it hits nothing. */
  static oliveAt(s: ReadonlyCutState, o: DeepReadonly<Olive>): { x: number; y: number } {
    const far = s.line[o.row]! + o.out * (EXACT[s.level] + 26);
    return { x: SHEET.x + (o.side ? far : -far), y: rowY(o.row) };
  }

  dispatch(command: CutCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      this.lay();
      Object.assign(s, { phase: 'cut', since: s.time, began: s.time });
      return;
    }
    const { id, x, y, down } = command;
    if (!down) { delete s.fingers[id]; return; }
    if (s.phase !== 'cut' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const finger = s.fingers[id];
    if (!finger) {
      s.fingers[id] = { side: x < SHEET.x ? 0 : 1, x, y };
      return this.snip(s.fingers[id]!, x, y);
    }
    // Quick fingers skip nothing.
    const [fx, fy] = [finger.x, finger.y];
    const n = Math.max(1, Math.ceil(Math.hypot(x - fx, y - fy) / 10));
    for (let i = 1; i <= n && s.phase === 'cut'; i++) this.snip(finger, fx + ((x - fx) * i) / n, fy + ((y - fy) * i) / n);
  }

  /** Cuts every row the finger has come down to; alone, the other side does the same in the mirror. */
  private snip(finger: { side: 0 | 1; x: number; y: number }, x: number, y: number): void {
    const s = this.data;
    Object.assign(finger, { x, y });
    s.shared ||= MirrorCut.paired(s);
    const sides: (0 | 1)[] = s.shared ? [finger.side] : [finger.side, finger.side ? 0 : 1];
    const far = Math.max(20, Math.min(SHEET.half, finger.side ? x - SHEET.x : SHEET.x - x));
    for (const side of sides) {
      const row = MirrorCut.next(s, side);
      // The scissors do not jump: they go on where the cut ends.
      if (row >= ROWS || y < rowY(row) - 6 || y > rowY(row) + REACH) continue;
      this.cut(side, row, far);
    }
    if (s.cuts.every((cuts) => !cuts.includes(null))) this.finishMask();
  }

  private cut(side: 0 | 1, row: number, far: number): void {
    const s = this.data;
    s.cuts[side][row] = far;
    const good = Math.abs(far - s.line[row]!) <= EXACT[s.level];
    const x = SHEET.x + (side ? far : -far);
    this.events.push({ type: 'snipped', side, x, y: rowY(row), good });
    for (const o of s.olives) {
      if (o.hit || o.side !== side || o.row !== row) continue;
      const at = MirrorCut.oliveAt(s, o);
      if (Math.abs(at.x - x) > 34) continue;
      o.hit = true;
      this.events.push({ type: 'rolled', ...at });
    }
  }

  /** Up to 12 for the line, 3 for two good sides that are alike, and one for every olive still in its place. */
  private rate(): { points: number; olives: number } {
    const s = this.data;
    const good = s.cuts.flatMap((cuts) => cuts.map((c, row) => c !== null && Math.abs(c - s.line[row]!) <= EXACT[s.level])).filter(Boolean).length;
    const alike = s.line.filter((_, row) => { const [a, b] = [s.cuts[0][row], s.cuts[1][row]]; return a != null && b != null && Math.abs(a - b) <= 40; }).length;
    const olives = s.olives.filter((o) => !o.hit).length;
    return { points: Math.round((good / (ROWS * 2)) * 12) + (alike > ROWS * 0.85 && good > ROWS * 1.5 ? 3 : 0) + olives, olives };
  }

  private finishMask(): void {
    const s = this.data;
    const { points, olives } = this.rate();
    s.points += points;
    s.fingers = {};
    Object.assign(s, { phase: 'show', since: s.time });
    this.events.push({ type: 'maskDone', points, olives });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'cut' && s.time - s.began >= CUT_SECONDS) return this.end();
    if (s.phase !== 'show' || s.time - s.since < SHOW_SECONDS) return;
    if (s.mask >= MASKS || s.time - s.began >= CUT_SECONDS) return this.end();
    s.mask++;
    this.lay();
    Object.assign(s, { phase: 'cut', since: s.time });
    this.events.push({ type: 'newMask', mask: s.mask });
  }

  private end(): void {
    const s = this.data;
    s.fingers = {};
    s.phase = 'done';
    const [two, three] = CUT_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
