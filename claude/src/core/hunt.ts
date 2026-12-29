import { Rng } from './rng';
import { STEP } from './stepper';

/** The hunt for lost glasses: a blurred room, and a lens that makes things clear wherever it is. */
export const HUNT_SECONDS = 45;
export const PER_ROOM = 3;
/** How long the lens has to rest. */
export const LOOK_SECONDS = 0.38;
export const LENS_REACH = 74;
/** The room in scene coordinates. */
export const ROOM = { left: -540, right: 540, top: 190, bottom: 800 } as const;
export const THINGS = ['plant', 'cat', 'lamp', 'teapot', 'books', 'clock', 'fishbowl', 'cake', 'shoe', 'robot'] as const;
export type Thing = (typeof THINGS)[number];
export const HUNT_GOALS = { easy: [5, 14], tricky: [8, 20] } as const;
const [HUNT_COLS, HUNT_ROWS] = [6, 3];

export interface Item {
  thing: Thing;
  x: number;
  y: number;
  /** Somebody left glasses here; `found` once the lens has rested on them. */
  glasses: boolean;
  found: boolean;
  /** It was in the lens already, so a finger may point at it. */
  seen: boolean;
}
export type HuntCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'lens'; x: number; y: number; down: boolean; finger?: { x: number; y: number } };
export type HuntEvent =
  | { type: 'found'; index: number; left: number }
  | { type: 'newRoom' }
  | { type: 'bumped'; x: number }
  | { type: 'finished'; stars: number };
export interface HuntState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'done';
  since: number;
  room: number;
  items: Item[];
  lens: { x: number; y: number; down: boolean };
  /** What the lens rests on, and for how long. */
  look: { index: number; time: number };
  /** The customer, half blind. */
  walker: { x: number; speed: number; dizzy: number };
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyHuntState = DeepReadonly<HuntState>;

export class Hunt {
  private readonly data: HuntState;
  private readonly rng: Rng;
  private events: HuntEvent[] = [];
  private nextRoomAt = -1;
  private finger: { x: number; y: number } | null = null;

  constructor(seed: number) {
    this.data = {
      rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, room: 1, items: [], lens: { x: 0, y: 500, down: false }, look: { index: -1, time: 0 },
      walker: { x: -300, speed: 150, dizzy: 0 }, points: 0, stars: 0,
    };
    this.rng = new Rng(this.data);
    this.furnish();
  }

  get state(): ReadonlyHuntState { return this.data; }

  drainEvents(): HuntEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Things in loose rows, some of them with glasses on. */
  private furnish(): void {
    const s = this.data;
    const [w, h] = [(ROOM.right - ROOM.left) / HUNT_COLS, (ROOM.bottom - ROOM.top) / HUNT_ROWS];
    const things = this.rng.shuffle([...THINGS, ...THINGS]);
    s.items = Array.from({ length: HUNT_COLS * HUNT_ROWS }, (_, i) => ({
      thing: things[i]!, glasses: false, found: false, seen: false,
      x: ROOM.left + ((i % HUNT_COLS) + 0.5) * w + this.rng.range(-16, 16), y: ROOM.top + (Math.floor(i / HUNT_COLS) + 0.5) * h + this.rng.range(-18, 18),
    }));
    // Not where the lens happens to be, and one in each half at least.
    const far = this.rng.shuffle(s.items.filter((item) => Math.hypot(item.x - s.lens.x, item.y - s.lens.y) > 180));
    const chosen = [far.find((item) => item.x < 0)!, far.find((item) => item.x >= 0)!];
    chosen.push(far.find((item) => !chosen.includes(item))!);
    for (const item of chosen) item.glasses = true;
    s.look = { index: -1, time: 0 };
  }

  dispatch(command: HuntCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      Object.assign(s, { level: command.level, phase: 'play', since: s.time });
      return;
    }
    const { x, y, down } = command;
    if (s.phase !== 'play' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    s.lens = { x: Math.max(ROOM.left, Math.min(ROOM.right, x)), y: Math.max(ROOM.top, Math.min(ROOM.bottom, y)), down };
    this.finger = down && command.finger ? { x: command.finger.x, y: command.finger.y } : null;
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase !== 'play') return;
    this.walk();
    if (this.nextRoomAt >= 0 && s.time >= this.nextRoomAt) {
      this.nextRoomAt = -1;
      s.room++;
      this.furnish();
      this.events.push({ type: 'newRoom' });
    }
    this.watch();
    if (s.time - s.since < HUNT_SECONDS) return;
    s.phase = 'done';
    const [two, three] = HUNT_GOALS[s.level];
    s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }

  private watch(): void {
    const s = this.data;
    const { lens, look } = s;
    const at = (p: { x: number; y: number }, wanted: (item: Item) => boolean = () => true): number => s.items.findIndex((item) => wanted(item) && Math.hypot(item.x - p.x, item.y - p.y) < LENS_REACH);
    const open = (item: Item): boolean => item.glasses && !item.found;
    let index = at(lens);
    if (lens.down && index >= 0) s.items[index]!.seen = true;
    // The lens comes first. Only what it has shown already can be found with the finger.
    if (this.finger && (index < 0 || !open(s.items[index]!))) {
      const pointed = at(this.finger, (item) => open(item) && item.seen);
      if (pointed >= 0) index = pointed;
    }
    if (index !== look.index || !lens.down) s.look = { index: lens.down ? index : -1, time: 0 };
    if (s.look.index < 0) return;
    s.look.time += STEP;
    const item = s.items[index]!;
    if (!item.glasses || item.found || s.look.time < LOOK_SECONDS) return;
    item.found = true;
    s.points++;
    const left = s.items.filter((other) => other.glasses && !other.found).length;
    this.events.push({ type: 'found', index, left });
    if (!left) this.nextRoomAt = s.time + 0.9;
  }

  /** To and fro, from wall to wall. */
  private walk(): void {
    const { walker } = this.data;
    if (walker.dizzy > 0) { walker.dizzy -= STEP; return; }
    walker.x += walker.speed * STEP;
    if (Math.abs(walker.x) < ROOM.right - 40) return;
    walker.x = Math.sign(walker.x) * (ROOM.right - 40);
    walker.speed *= -1;
    walker.dizzy = 1.1;
    this.events.push({ type: 'bumped', x: walker.x });
  }
}
