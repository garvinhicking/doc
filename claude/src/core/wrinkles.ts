import { Rng } from './rng';
import { STEP } from './stepper';

/** The wrinkle chase: cheeky wrinkles in the face of a pug want to be stroked behind the ears. Pressed, they only pop up elsewhere. */
export const CHASE_SECONDS = 45;
export const CHASE_GOALS = { easy: [9, 34], tricky: [12, 40] } as const;
/** The face in scene coordinates, and the two ears where wrinkles vanish. */
export const PUG = { x: 0, y: 500, rx: 350, ry: 270 } as const;
export const PUG_EARS: readonly { x: number; y: number }[] = [{ x: -400, y: 350 }, { x: 400, y: 350 }];
export const EAR_REACH = 125;
/** The place behind an ear goes on down the cheek, so a stroke straight outwards gets there too. */
const EAR_LONG = 190;
/** At the end everything comes back, one after the other. */
export const BACK_SECONDS = 1.8;
const behindEar = (x: number, y: number): boolean => PUG_EARS.some((ear) => Math.hypot(x - ear.x, y - Math.max(ear.y, Math.min(ear.y + EAR_LONG, y))) < EAR_REACH);
export const STROKE_REACH = 88;
/** Two that touch become one. */
export const MERGE = 62;
/** So far a finger may slip and still only press. */
const STILL = 16;
const SAMPLE = 14;

export interface Wrinkle {
  id: number;
  x: number;
  y: number;
  /** Where it would like to be; it slips back there. */
  homeX: number;
  homeY: number;
  /** How many it is made of. */
  size: number;
  gold: boolean;
  /** Seconds until it shows itself. */
  hidden: number;
}
interface Finger { x: number; y: number; startX: number; startY: number; stroked: boolean; /** The one it pushes. */ held: number }
export type ChaseCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'finger'; id: number; x: number; y: number; down: boolean };
export type ChaseEvent =
  | { type: 'tucked'; x: number; y: number; points: number; gold: boolean }
  | { type: 'hopped'; x: number; y: number }
  | { type: 'merged'; x: number; y: number; size: number }
  /** Time is up, Sir Knautsch wants his face back. */
  | { type: 'called' }
  | { type: 'finished'; stars: number };
export interface ChaseState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'back' | 'done';
  since: number;
  wrinkles: Wrinkle[];
  fingers: Record<number, Finger>;
  /** How many wait behind the ears. Sir Knautsch gets every one of them back. */
  tucked: number;
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyChaseState = DeepReadonly<ChaseState>;

export class Chase {
  private readonly data: ChaseState;
  private readonly rng: Rng;
  private events: ChaseEvent[] = [];
  private nextId = 0;

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, wrinkles: [], fingers: {}, tucked: 0, points: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyChaseState { return this.data; }

  drainEvents(): ChaseEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Somewhere in the middle of the face, away from the others. */
  private place(): { x: number; y: number } {
    let best: { x: number; y: number } = { x: 0, y: PUG.y };
    let far = -1;
    for (let i = 0; i < 8; i++) {
      const [a, r] = [this.rng.range(0, Math.PI * 2), this.rng.range(0.15, 0.7)];
      const spot = { x: PUG.x + Math.cos(a) * r * PUG.rx, y: PUG.y + Math.sin(a) * r * PUG.ry };
      const near = Math.min(...this.data.wrinkles.map((w) => Math.hypot(w.x - spot.x, w.y - spot.y)), 999);
      if (near > far) { far = near; best = spot; }
    }
    return best;
  }

  private fresh(hidden: number): Wrinkle {
    const { x, y } = this.place();
    return { id: this.nextId++, x, y, homeX: x, homeY: y, size: 1, gold: this.rng.chance(0.14), hidden };
  }

  dispatch(command: ChaseCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      s.phase = 'play';
      s.since = s.time;
      for (let i = 0; i < (command.level === 'easy' ? 4 : 5); i++) s.wrinkles.push(this.fresh(0));
      return;
    }
    const { id, x, y, down } = command;
    if (s.phase !== 'play' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const finger = s.fingers[id];
    if (!down) {
      delete s.fingers[id];
      if (finger && !finger.stroked) this.press(finger);
      return;
    }
    if (!finger) { s.fingers[id] = { x, y, startX: x, startY: y, stroked: false, held: -1 }; return; }
    if (!finger.stroked && Math.hypot(x - finger.startX, y - finger.startY) <= STILL) return;
    finger.stroked = true;
    // Quick fingers skip nothing.
    const [dx, dy] = [x - finger.x, y - finger.y];
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SAMPLE));
    for (let i = 0; i < n; i++) {
      const w = this.under(finger);
      finger.held = w?.id ?? -1;
      if (w) this.push(w, dx / n, dy / n);
      finger.x += dx / n;
      finger.y += dy / n;
    }
  }

  /** The wrinkle a finger means: the one it has already, otherwise the nearest. */
  private under({ x, y, held }: Finger): Wrinkle | undefined {
    const far = (w: Wrinkle): number => (w.id === held ? 0 : Math.hypot(w.x - x, w.y - y));
    return this.data.wrinkles.filter((w) => w.hidden <= 0 && Math.hypot(w.x - x, w.y - y) < STROKE_REACH).sort((a, b) => far(a) - far(b))[0];
  }

  /** Flattened on the spot it pops up somewhere else. */
  private press(finger: Finger): void {
    const near = this.under(finger);
    if (!near) return;
    this.events.push({ type: 'hopped', x: near.x, y: near.y });
    const { x: hx, y: hy } = this.place();
    Object.assign(near, { x: hx, y: hy, homeX: hx, homeY: hy, hidden: 0.35 });
  }

  private push(w: Wrinkle, dx: number, dy: number): void {
    const s = this.data;
    w.x += dx;
    w.y += dy;
    if (behindEar(w.x, w.y)) {
      // Big ones are worth more than their parts.
      const points = (w.size * 2 - 1) * (w.gold ? 2 : 1);
      s.points += points;
      s.tucked += w.size;
      this.events.push({ type: 'tucked', x: w.x, y: w.y, points, gold: w.gold });
      s.wrinkles.splice(s.wrinkles.indexOf(w), 1);
      for (let i = 0; i < w.size; i++) s.wrinkles.push(this.fresh(0.5 + i * 0.4));
      return;
    }
    // Everywhere else the face ends, and the wrinkle runs along the rim.
    const [ex, ey] = [(w.x - PUG.x) / PUG.rx, (w.y - PUG.y) / PUG.ry];
    const out = Math.hypot(ex, ey);
    if (out > 1) { w.x = PUG.x + (ex / out) * PUG.rx; w.y = PUG.y + (ey / out) * PUG.ry; }
    const other = s.wrinkles.find((o) => o !== w && o.hidden <= 0 && o.size + w.size <= 3 && Math.hypot(o.x - w.x, o.y - w.y) < MERGE);
    if (!other) return;
    w.size += other.size;
    w.gold ||= other.gold;
    s.wrinkles.splice(s.wrinkles.indexOf(other), 1);
    this.events.push({ type: 'merged', x: w.x, y: w.y, size: w.size });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'back' && s.time - s.since >= BACK_SECONDS) return this.end();
    if (s.phase !== 'play') return;
    const slip = (s.level === 'easy' ? 45 : 85) * STEP;
    const fingers = Object.values(s.fingers);
    for (const w of s.wrinkles) {
      if (w.hidden > 0) { w.hidden -= STEP; continue; }
      if (fingers.some((f) => Math.hypot(f.x - w.x, f.y - w.y) < STROKE_REACH)) continue;
      const [dx, dy] = [w.homeX - w.x, w.homeY - w.y];
      const far = Math.hypot(dx, dy);
      if (far > slip) { w.x += (dx / far) * slip; w.y += (dy / far) * slip; }
    }
    if (s.time - s.since < CHASE_SECONDS) return;
    Object.assign(s, { phase: 'back', since: s.time, fingers: {}, wrinkles: [] });
    this.events.push({ type: 'called' });
  }

  private end(): void {
    const s = this.data;
    s.phase = 'done';
    const [two, three] = CHASE_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
