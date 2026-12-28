import { Rng } from './rng';
import { STEP } from './stepper';

/** The rubber face: pull it into the shape of a shadow. It always wants to go back, only pegs hold it. */
export const RUBBER_SECONDS = 60;
export const RUBBER_GOALS = { easy: [3, 6], tricky: [4, 8] } as const;
export const PEGS = 3;
/** Close enough, for so long. */
export const NEAR = { easy: 46, tricky: 34 } as const;
export const HOLD_SECONDS = 0.5;
export const GRAB = 78;
const PAUSE_SECONDS = 0.9;
/** Keeping still for so long puts a peg on. */
export const PEG_SECONDS = 0.45;
/** Less is trembling, not pulling. */
const STILL = 22;
/** A peg holds against a finger that only rolls off. */
const TUG = 38;
/** Nobody pegs what is hardly pulled. */
const LEAST = 34;
/** How far a handle can be pulled. */
export const STRETCH = 170;
const SPRING = { stiff: 190, damp: 9 } as const;

export const HANDLES = ['top', 'browLeft', 'browRight', 'earLeft', 'earRight', 'cheekLeft', 'cheekRight', 'chin'] as const;
export type Handle = (typeof HANDLES)[number];
/** The face at rest, in scene coordinates. */
export const REST: Readonly<Record<Handle, { x: number; y: number }>> = {
  top: { x: 0, y: 250 }, browLeft: { x: -150, y: 300 }, browRight: { x: 150, y: 300 }, earLeft: { x: -215, y: 450 }, earRight: { x: 215, y: 450 }, cheekLeft: { x: -160, y: 610 }, cheekRight: { x: 160, y: 610 }, chin: { x: 0, y: 680 },
};
/** What the shadow wants, as shifts. Never more than one handle beyond the pegs, so one finger is enough. */
export const SHAPES: Readonly<Record<string, Partial<Record<Handle, readonly [number, number]>>>> = {
  cone: { top: [0, -95], chin: [0, 70] },
  pancake: { earLeft: [-140, 0], earRight: [140, 0] },
  cat: { browLeft: [-50, -110], browRight: [50, -110] },
  pear: { cheekLeft: [-130, 40], cheekRight: [130, 40], top: [0, -40] },
  moon: { top: [120, -30], chin: [130, 40] },
  bat: { earLeft: [-120, -110], earRight: [120, -110], chin: [0, 90] },
  boot: { chin: [150, 60], cheekLeft: [70, 0], earRight: [40, -110] },
  star: { top: [0, -90], earLeft: [-140, -20], earRight: [140, -20], chin: [0, 80] },
  sneeze: { browLeft: [-70, 60], cheekRight: [130, -60], top: [-90, -60] },
};
export type ShapeId = string;

interface Point { x: number; y: number; vx: number; vy: number }
export type RubberCommand =
  | { type: 'start'; level: 'easy' | 'tricky' }
  /** Kept still for a moment a peg snaps on by itself; a tap takes it off again. */
  | { type: 'finger'; id: number; x: number; y: number; down: boolean };
export type RubberEvent =
  | { type: 'grabbed'; handle: Handle }
  | { type: 'snapped'; handle: Handle; far: number }
  | { type: 'pegged'; handle: Handle; on: boolean }
  | { type: 'noPegs' }
  | { type: 'matched'; shape: ShapeId; count: number }
  | { type: 'finished'; stars: number };
export interface RubberState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'done';
  since: number;
  handles: Record<Handle, Point>;
  pegs: Handle[];
  fingers: Record<number, { handle: Handle; dx: number; dy: number; x: number; y: number; /** Since when it keeps still, and where. */ since: number; restX: number; restY: number; moved: boolean }>;
  shape: ShapeId;
  /** Shapes still to come in this round. */
  deck: ShapeId[];
  /** How long it has been right. */
  held: number;
  matchedAt: number;
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyRubberState = DeepReadonly<RubberState>;

/** Where a handle belongs in a shape. */
export function goalOf(shape: ShapeId, handle: Handle): { x: number; y: number } {
  const [dx, dy] = SHAPES[shape]?.[handle] ?? [0, 0];
  return { x: REST[handle].x + dx, y: REST[handle].y + dy };
}

export class Rubber {
  private readonly data: RubberState;
  private readonly rng: Rng;
  private events: RubberEvent[] = [];

  constructor(seed: number) {
    const handles = Object.fromEntries(HANDLES.map((h) => [h, { ...REST[h], vx: 0, vy: 0 }])) as Record<Handle, Point>;
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, handles, pegs: [], fingers: {}, shape: 'cone', deck: [], held: 0, matchedAt: -9, points: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyRubberState { return this.data; }

  drainEvents(): RubberEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private deal(): void {
    const s = this.data;
    if (!s.deck.length) {
      s.deck = this.rng.shuffle(Object.keys(SHAPES));
      if (s.deck[0] === s.shape && s.points) s.deck.push(s.deck.shift()!);
      // Two handles are enough to begin with.
      if (!s.points) s.deck.sort((a, b) => Math.min(3, Object.keys(SHAPES[a]!).length) - Math.min(3, Object.keys(SHAPES[b]!).length));
    }
    s.shape = s.deck.shift()!;
    s.held = 0;
  }

  /** The handle under a finger. */
  static handleAt(s: ReadonlyRubberState, x: number, y: number): Handle | null {
    const far = (h: Handle): number => Math.hypot(s.handles[h].x - x, s.handles[h].y - y);
    const near = [...HANDLES].sort((a, b) => far(a) - far(b))[0]!;
    return far(near) <= GRAB ? near : null;
  }
  static fits(s: ReadonlyRubberState): boolean {
    return HANDLES.every((h) => { const goal = goalOf(s.shape, h); return Math.hypot(s.handles[h].x - goal.x, s.handles[h].y - goal.y) <= NEAR[s.level]; });
  }

  dispatch(command: RubberCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      Object.assign(s, { level: command.level, phase: 'play', since: s.time });
      return this.deal();
    }
    if (s.phase !== 'play') return;
    const { id, x, y, down } = command;
    const finger = s.fingers[id];
    if (!down) {
      delete s.fingers[id];
      if (!finger) return;
      // Only touched: the peg comes off.
      if (!finger.moved && s.pegs.includes(finger.handle) && s.time - finger.since < PEG_SECONDS) this.unpeg(finger.handle);
      if (!s.pegs.includes(finger.handle)) this.events.push({ type: 'snapped', handle: finger.handle, far: this.farOf(finger.handle) });
      return;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (finger) {
      Object.assign(finger, { x, y });
      if (Math.hypot(x - finger.restX, y - finger.restY) <= (s.pegs.includes(finger.handle) ? TUG : STILL)) return;
      Object.assign(finger, { since: s.time, restX: x, restY: y, moved: true });
      return this.unpeg(finger.handle);
    }
    const handle = Rubber.handleAt(s, x, y);
    if (!handle || Object.values(s.fingers).some((f) => f.handle === handle)) return;
    const p = s.handles[handle];
    s.fingers[id] = { handle, dx: p.x - x, dy: p.y - y, x, y, since: s.time, restX: x, restY: y, moved: false };
    this.events.push({ type: 'grabbed', handle });
  }

  private farOf(h: Handle): number { return Math.hypot(this.data.handles[h].x - REST[h].x, this.data.handles[h].y - REST[h].y); }

  private unpeg(handle: Handle): void {
    const s = this.data;
    if (!s.pegs.includes(handle)) return;
    s.pegs = s.pegs.filter((h) => h !== handle);
    this.events.push({ type: 'pegged', handle, on: false });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    const held = new Map(Object.values(s.fingers).map((f) => [f.handle, f]));
    for (const h of HANDLES) {
      const p = s.handles[h];
      const f = held.get(h);
      if (f && !s.pegs.includes(h)) {
        const [gx, gy] = [f.x + f.dx - REST[h].x, f.y + f.dy - REST[h].y];
        const k = Math.min(1, STRETCH / (Math.hypot(gx, gy) || 1));
        Object.assign(p, { x: REST[h].x + gx * k, y: REST[h].y + gy * k, vx: 0, vy: 0 });
      } else if (!s.pegs.includes(h) || s.phase === 'done') {
        p.vx += ((REST[h].x - p.x) * SPRING.stiff - p.vx * SPRING.damp) * STEP;
        p.vy += ((REST[h].y - p.y) * SPRING.stiff - p.vy * SPRING.damp) * STEP;
        p.x += p.vx * STEP;
        p.y += p.vy * STEP;
      }
    }
    if (s.phase !== 'play') return;
    for (const f of held.values()) {
      if (!f.moved || s.time - f.since < PEG_SECONDS || s.pegs.includes(f.handle) || this.farOf(f.handle) < LEAST) continue;
      if (s.pegs.length < PEGS) { s.pegs.push(f.handle); Object.assign(f, { restX: f.x, restY: f.y }); this.events.push({ type: 'pegged', handle: f.handle, on: true }); }
      else { f.since = Infinity; this.events.push({ type: 'noPegs' }); }
    }
    if (s.time - s.matchedAt > PAUSE_SECONDS) {
      s.held = Rubber.fits(s) ? s.held + STEP : 0;
      if (s.held >= HOLD_SECONDS) {
        s.points++;
        s.matchedAt = s.time;
        this.events.push({ type: 'matched', shape: s.shape, count: s.points });
        s.pegs = [];
        s.fingers = {};
        this.deal();
      }
    }
    if (s.time - s.since < RUBBER_SECONDS) return;
    s.phase = 'done';
    s.fingers = {};
    s.pegs = [];
    const [two, three] = RUBBER_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }
}
