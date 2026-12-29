import type { Point } from './geometry';
import type { Base, GameHint, GameNote, Touch } from './minigame';
import type { Rng } from './rng';

/**
 * Little games that follow one movement of the finger: pull, rock, loop, turn, squeeze, blow. The finger grabs a handle and
 * only its way from there counts, so it does not matter where exactly it lies.
 */

/** Something wedged in between two teeth: food comes out along its crooked way, a carrot has to be wiggled, a bone pushed in first. */
export interface Pull extends Base {
  kind: 'pull';
  thing: 'food' | 'carrot' | 'bone';
  /** From where it sticks to where it is out. */
  way: Point[];
  /** How far along the way, in units. */
  out: number;
  /** 0 stuck, 1 loose. */
  loose: number;
  /** Side of the last wiggle. */
  side: number;
  /** Finger when it took hold, minus the place of the thing. */
  grip: Point | null;
  /** Seconds of pulling the wrong way. */
  strain: number;
}
/** A tooth on the pliers: rocking snaps its fibres, only then does it come out. */
export interface Extract extends Base {
  kind: 'extract';
  thing: 'rotten' | 'wood';
  /** Fibres left on the left and on the right. */
  fibres: [number, number];
  side: number;
  grip: Point | null;
  /** -1 to 1, how far it leans, and 0 to 1, how far it is out. */
  lean: number;
  out: number;
  strain: number;
}
/** A thread round a loose tooth, then three tugs in the right moment. */
export interface Noose extends Base {
  kind: 'noose';
  /** Places round the tooth the thread has passed. */
  laid: boolean[];
  drawing: boolean;
  tugs: number;
  grip: Point | null;
  /** The thread has to go slack before the next tug. */
  taut: boolean;
  /** 0 to 1, how far the thread is pulled. */
  pull: number;
  /** Whether this tug began in the right moment; null while none has begun. */
  timely: boolean | null;
}
/** The crown that has the colour of the teeth beside it, then three taps to make it sit. */
export interface Shade extends Base {
  kind: 'shade';
  /** 0 white to 1 yellow. */
  wanted: number;
  crowns: number[];
  held: number | null;
  under: Point | null;
  placed: number | null;
  taps: number;
}
/** A new tooth that is screwed in with a circling finger, up to the mark. */
export interface Screw extends Base {
  kind: 'screw';
  thing: 'tooth' | 'fang';
  turns: number;
  /** Turns done, and turns the finger is ahead. */
  turned: number;
  ahead: number;
  /** Direction of the finger, null without one. */
  angle: number | null;
  /** Turned on although it sat; counts once. */
  over: number;
}
/** Hold to spread, let go in the green part, three times. */
export interface Spread extends Base {
  kind: 'spread';
  /** Beginning and end of the green part for every round. */
  zones: [number, number][];
  round: number;
  open: number;
  held: boolean;
}
/** An icicle that melts from its tip upwards. */
export interface Thaw extends Base {
  kind: 'thaw';
  pieces: number;
  /** Pieces left, the lowest one partly. */
  left: number;
  /** Seconds of blowing too high up. */
  strain: number;
  blowing: boolean;
}
/** All teeth, one after the other: brushed clean, or covered with gel and then lit until they are white. */
export interface Sweep extends Base {
  kind: 'polish' | 'bleach';
  /** 1 as it was, 0 clean, for every tooth; the upper row comes first. */
  stain: number[];
  /** 0 to 1, how much gel lies on it. Nothing to do for the brush. */
  gel: number[];
  /** Seconds at a tooth that is done already. */
  strain: number;
  /** Where the finger was, and how fast it goes. */
  last: Point | null;
  speed: number;
  /** The tooth that is worked on. */
  tooth: number;
}
/** Water on a tooth that is about to be dried. */
export interface Drop extends Point {
  vx: number;
  vy: number;
  /** What is left of it; 1 is a drop of usual size. */
  water: number;
  /** Follows the drop, for the wet track behind it. */
  tail: Point;
}
/** Warm air pushes drops off the tooth and makes them smaller on the way. */
export interface Blow extends Base {
  kind: 'blow';
  thing: 'hole' | 'stump';
  drops: Drop[];
  /** Water at the beginning. */
  total: number;
  /** Seconds of blowing where it is dry already. */
  strain: number;
  blowing: boolean;
}
/** Germs swim in the mouthwash; the finger stirs it until all are dizzy, then they are spat out. */
export interface Swirl extends Base {
  kind: 'swirl';
  /** 0 fresh to 1 dizzy, one after the other. */
  dizzy: number[];
  /** How fast the water turns, in radians per second, and how far it has turned. */
  spin: number;
  turn: number;
  /** Direction of the finger, seen from the middle. */
  angle: number | null;
  /** Seconds of stirring much too wildly. */
  strain: number;
  /** Since when all are dizzy, on the clock of the game. */
  since: number;
  /** Where the finger was while everything is spat out, and how far all swipes down came together. */
  grip: Point | null;
  out: number;
}
/** Three bites on coloured paper, then every dot that is left on the tooth is polished away. */
export interface Bite extends Base {
  kind: 'bite';
  bites: number;
  /** When the last bite was, on the clock of the game. */
  bitten: number;
  /** What is left of each dot, 1 to 0. */
  dots: (Point & { left: number })[];
  strain: number;
  polishing: boolean;
}
export const BITES = 3;
const DOT_REACH = 58;
export type MoveGame = Bite | Blow | Swirl | Sweep | Pull | Extract | Noose | Shade | Screw | Spread | Thaw;
export type MoveKind = MoveGame['kind'];
export type Thing = Blow['thing'] | Pull['thing'] | Extract['thing'] | Screw['thing'];

type Loose<T> = T extends object ? { readonly [K in keyof T]: Loose<T[K]> } : T;
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, min = 0, max = 1): number => Math.min(max, Math.max(min, v));
const GRAB = 85;
const AGAIN = 34;
/** Nobody loses hold for a short slip. */
const PATIENCE = 0.6;

// --- pull -----------------------------------------------------------------------------------------------------------

const PULL_SPEED = 80;
/** So far ahead of the thing the finger may be; further on it waits for the finger to follow the way. */
const AHEAD = 110;
/** Nearly out is out. */
const NEARLY_OUT = 12;
const WIGGLE = 26;
const PUSH = 34;
const SOFT = { simple: 95, easy: 70, tricky: 52 } as const;
const lengths = (way: readonly Point[]): number[] => way.slice(1).map((p, i) => dist(p, way[i]!));
export const wayLength = (g: Loose<Pull>): number => lengths(g.way).reduce((a, b) => a + b, 0);
/** Where something is after so many units, and which way it goes on. */
export function onWay(way: readonly Point[], at: number): Point & { dx: number; dy: number } {
  const parts = lengths(way);
  let left = Math.max(0, at);
  let i = 0;
  while (i < parts.length - 1 && left > parts[i]!) left -= parts[i++]!;
  const [a, b, long] = [way[i]!, way[i + 1]!, parts[i]!];
  const [dx, dy] = [(b.x - a.x) / long, (b.y - a.y) / long];
  return { x: a.x + dx * left, y: a.y + dy * left, dx, dy };
}

// --- shared places --------------------------------------------------------------------------------------------------

export const PLIERS: Point = { x: 0, y: 96 };
const LEAN = 130;
const DRAW = 150;
/** Middle of the loose tooth and size of the loop round it. */
export const LOOP = { x: 0, y: -96, rx: 104, ry: 112 } as const;
export const loopSpot = (g: Loose<Noose>, i: number): Point => { const a = Math.PI / 2 + (i / g.laid.length) * Math.PI * 2; return { x: LOOP.x + Math.cos(a) * LOOP.rx, y: LOOP.y + Math.sin(a) * LOOP.ry }; };
export const THREAD: Point = { x: 0, y: 138 };
export const TUG = 70;
export const TUGS = 3;
const TUG_BEGUN = 0.25;
const BEAT = 2.4;
const WINDOW = { simple: 0.62, easy: 0.46, tricky: 0.32 } as const;
/** 0 to 1 through one swing of the loose tooth; in the first part it leans over and wants to be tugged. */
export const swingOf = (g: Loose<Noose>): number => (g.clock % BEAT) / BEAT;
export const isMoment = (g: Loose<Noose>): boolean => swingOf(g) < WINDOW[g.level];
export const STUMP: Point = { x: 0, y: -40 };
export const crownHome = (g: Loose<Shade>, i: number): Point => ({ x: 14 + (i - (g.crowns.length - 1) / 2) * 92, y: 214 });
export const CROWN_TAPS = 3;
export const SCREW: Point = { x: 0, y: -20 };
export const SCREW_RADIUS = 165;
const SCREW_SPEED = 0.75;
export const SPREADER: Point = { x: 0, y: 178 };
const SPREAD_SPEED = { simple: 0.26, easy: 0.3, tricky: 0.3 } as const;
/** Middle of the lowest piece of ice; the icicle sways a little, more so when it is tricky. */
export function iceTip(g: Loose<Thaw>): Point {
  const y = -70 + (Math.max(0.35, g.left) / g.pieces) * 270;
  return { x: Math.sin(g.clock * 0.9) * { simple: 0, easy: 40, tricky: 125 }[g.level] * ((y + 70) / 270), y };
}

/** Six teeth above, six below. */
export const ROW = 6;
export const sweepSpot = (i: number): Point => ({ x: ((i % ROW) - (ROW - 1) / 2) * 90, y: i < ROW ? -98 : 84 });
const SWEEP_REACH = 74;
/** Seconds for one tooth. */
const BRUSHED = 1.4;
const GELLED = 0.45;
const LIT = 1.1;
export const isGelling = (g: Loose<Sweep>): boolean => g.kind === 'bleach' && g.gel.some((v) => v < 1);

/** Air reaches this far. */
const AIR = 135;
const ROLL = 165;
/** Water a drop loses in a second of warm air; with `tricky` it has to be pushed over the edge. */
const WARMTH = { simple: 0.42, easy: 0.42, tricky: 0.26 } as const;
/** Seconds beside all drops until it is too much. */
const DRY_STRAIN = 2;
export const dropSize = (water: number): number => 8 + 28 * Math.sqrt(water);
/** 1 at the edge of the wet tooth, less inside; beyond it drops fall off. */
export const wetEdge = (thing: Blow['thing'], x: number, y: number): number => (thing === 'hole' ? Math.abs(x / 186) ** 3 + Math.abs((y - 6) / 208) ** 3 : Math.abs(x / 186) ** 3 + Math.abs((y + 72) / 106) ** 3);
/** Middle of the wet part. */
export const wetMiddle = (thing: Blow['thing']): Point => ({ x: 0, y: thing === 'hole' ? 6 : -72 });

/** The mouth full of water. */
export const POOL: Point = { x: 0, y: 36 };
export const POOL_RADIUS = 196;
const STIR = 135;
/** Radians per second that do it best, and what is too wild. */
const GOOD_SPIN = 5;
const WILD_SPIN = 17;
const SPIT = 110;
/** Whoever is still stirring is not spitting yet. */
const SPIT_PAUSE = 0.6;
export const isSpitting = (g: Loose<Swirl>): boolean => g.dizzy.every((v) => v === 1);
/** Dizzy germs drift towards the middle. */
export function swimmer(g: Loose<Swirl>, i: number): Point {
  const a = (i / g.dizzy.length) * Math.PI * 2 + g.turn;
  const r = 146 - g.dizzy[i]! * 72;
  return { x: POOL.x + Math.cos(a) * r, y: POOL.y + Math.sin(a) * r * 0.86 };
}

// --- new games ------------------------------------------------------------------------------------------------------

export function createMove(kind: MoveKind, base: Base, rng: Rng, thing: Thing | undefined): MoveGame {
  const { level } = base;
  const many = <T>(simple: T, easy: T, tricky: T): T => ({ simple, easy, tricky })[level];
  switch (kind) {
    case 'pull': {
      const side = rng.pick([-1, 1]);
      const bends = thing === 'food' || thing === undefined ? many(1, 2, 3) : 1;
      const end = { x: side * rng.range(20, 70), y: 214 };
      const way: Point[] = [{ x: 0, y: 14 }];
      for (let i = 1; i < bends; i++) way.push({ x: side * (i % 2 ? 78 : -60), y: 14 + (200 * i) / bends });
      return { ...base, kind, thing: (thing as Pull['thing']) ?? 'food', way: [...way, end], out: 0, loose: thing === 'carrot' || thing === 'bone' ? 0 : 1, side: 0, grip: null, strain: 0 };
    }
    case 'extract': { const n = many(2, 3, 4); return { ...base, kind, thing: (thing as Extract['thing']) ?? 'rotten', fibres: [n, n], side: 0, grip: null, lean: 0, out: 0, strain: 0 }; }
    case 'noose': return { ...base, kind, laid: Array.from({ length: many(6, 8, 10) }, () => false), drawing: false, tugs: 0, grip: null, taut: false, pull: 0, timely: null };
    case 'shade': {
      const crowns = rng.shuffle([...many([0, 1], [0, 0.5, 1], [0, 0.33, 0.66, 1])]);
      return { ...base, kind, wanted: rng.pick(crowns), crowns, held: null, under: null, placed: null, taps: 0 };
    }
    case 'screw': return { ...base, kind, thing: (thing as Screw['thing']) ?? 'tooth', turns: many(3, 4, 5), turned: 0, ahead: 0, angle: null, over: 0 };
    case 'spread': {
      const wide = many(0.34, 0.26, 0.17);
      return { ...base, kind, zones: Array.from({ length: 3 }, (): [number, number] => { const from = rng.range(0.45, 0.92 - wide); return [from, from + wide]; }), round: 0, open: 0, held: false };
    }
    case 'polish':
    case 'bleach': return { ...base, kind, stain: Array.from({ length: ROW * 2 }, () => 1), gel: Array.from({ length: ROW * 2 }, () => (kind === 'bleach' ? 0 : 1)), strain: 0, last: null, speed: 0, tooth: -1 };
    case 'blow': {
      const on = (thing as Blow['thing']) ?? 'hole';
      const middle = wetMiddle(on);
      const drops: Drop[] = [];
      while (drops.length < (on === 'hole' ? many(5, 8, 11) : many(4, 6, 8))) {
        // Not on top of each other as far as there is room.
        let p = middle;
        for (let i = 0; i < 24; i++) {
          p = { x: rng.range(-150, 150), y: middle.y + rng.range(-1, 1) * (on === 'hole' ? 165 : 78) };
          if (wetEdge(on, p.x, p.y) < 0.5 && drops.every((d) => dist(d, p) > 74)) break;
          p = { x: p.x * 0.6, y: middle.y + (p.y - middle.y) * 0.6 };
        }
        drops.push({ ...p, vx: 0, vy: 0, water: rng.range(0.6, 1.3), tail: { ...p } });
      }
      return { ...base, kind, thing: on, drops, total: drops.reduce((a, d) => a + d.water, 0), strain: 0, blowing: false };
    }
    case 'swirl': return { ...base, kind, dizzy: Array.from({ length: many(4, 6, 8) }, () => 0), spin: 0, turn: rng.range(0, 6), angle: null, strain: 0, since: 0, grip: null, out: 0 };
    case 'bite': {
      const dots: Bite['dots'] = [];
      while (dots.length < many(2, 3, 5)) {
        const p = { x: rng.range(-135, 135), y: rng.range(-50, 110) };
        if (dots.every((d) => dist(d, p) > 82)) dots.push({ ...p, left: 1 });
      }
      return { ...base, kind, bites: 0, bitten: -9, dots, strain: 0, polishing: false };
    }
    case 'thaw': { const pieces = many(5, 6, 8); return { ...base, kind, pieces, left: pieces, strain: 0, blowing: false }; }
  }
}

// --- playing --------------------------------------------------------------------------------------------------------

export function playMove(g: MoveGame, touch: Touch | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  const finger = touch?.finger ?? null;
  switch (g.kind) {
    case 'pull': return playPull(g, finger, fresh, dt, notes);
    case 'extract': return playExtract(g, finger, fresh, dt, notes);
    case 'noose': return playNoose(g, finger, fresh, dt, notes);
    case 'shade': return playShade(g, touch, fresh, notes);
    case 'screw': return playScrew(g, finger, dt, notes);
    case 'spread': return playSpread(g, finger, fresh, dt, notes);
    case 'polish':
    case 'bleach': return playSweep(g, touch, dt, notes);
    case 'thaw': return playThaw(g, touch, dt, notes);
    case 'bite': return playBite(g, touch, fresh, dt, notes);
    case 'blow': return playBlow(g, touch, dt, notes);
    case 'swirl': return playSwirl(g, touch, fresh, dt, notes);
  }
}
/** The handle slips out of the hand; nothing that was done is lost. */
function slip(g: { slips: number; strain: number; grip: Point | null }, notes: GameNote[]): void {
  g.slips++;
  g.strain = 0;
  g.grip = null;
  notes.push('twang');
}

function playPull(g: Pull, finger: Point | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  const here = onWay(g.way, g.out);
  // A finger that stayed on the glass after a slip takes hold again right on the knob.
  if (finger && !g.grip && dist(finger, here) < (fresh ? GRAB : AGAIN)) {
    g.grip = { x: finger.x - here.x, y: finger.y - here.y };
    g.strain = 0;
    notes.push('taken');
  }
  if (!finger) g.grip = null;
  g.carry = null;
  if (!g.grip || !finger) return;
  const at = { x: finger.x - g.grip.x, y: finger.y - g.grip.y };
  g.carry = at;
  const [x, y] = [at.x - here.x, at.y - here.y];
  const along = x * here.dx + y * here.dy;
  if (g.loose < 1) {
    const need = g.thing === 'carrot' ? { simple: 6, easy: 9, tricky: 12 }[g.level] : 1;
    const side = x * -here.dy + y * here.dx;
    if (g.thing === 'carrot' && Math.abs(side) > WIGGLE && Math.sign(side) !== g.side) {
      g.side = Math.sign(side);
      g.loose = Math.min(1, g.loose + 1 / need);
      notes.push('hooked');
    } else if (g.thing === 'bone' && along < -PUSH) {
      // The barbs let go while it is pushed in.
      const before = Math.floor(g.loose * 4);
      g.loose = Math.min(1, g.loose + dt / 1.6);
      if (Math.floor(g.loose * 4) > before) notes.push('hooked');
    }
    if (g.loose > 0.999) g.loose = 1;
    g.progress = g.loose * 0.4;
    // Pulling does not help yet.
    g.strain = (along > 60 || (g.thing === 'bone' && Math.abs(side) > 110)) && g.loose < 1 ? g.strain + dt : 0;
    if (g.strain > PATIENCE) slip(g, notes);
    return;
  }
  const long = wayLength(g);
  // Follows the finger to the nearest place on what is left of the way, also round a bend; ahead of it is fine.
  let [off, goal] = [Infinity, g.out];
  for (let s = g.out; s <= long + 130; s += 6) {
    const d = dist(onWay(g.way, s), at);
    if (d < off) [off, goal] = [d, s];
  }
  // Straight to the end does not count: it only comes along where the finger leads it.
  if (Math.min(goal, long) - g.out <= AHEAD) g.out = Math.min(long, g.out + Math.min(goal - g.out, PULL_SPEED * dt));
  g.strain = off > SOFT[g.level] ? g.strain + dt : 0;
  const start = g.thing === 'food' ? 0 : 0.4;
  g.progress = start + (1 - start) * (g.out / long);
  if (g.out >= long - NEARLY_OUT) {
    g.out = long;
    g.progress = 1;
    g.grip = null;
    notes.push('snapped');
  } else if (g.strain > PATIENCE) slip(g, notes);
}

function playExtract(g: Extract, finger: Point | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  const total = { simple: 2, easy: 3, tricky: 4 }[g.level] * 2;
  if (finger && !g.grip && dist(finger, { x: PLIERS.x, y: PLIERS.y + g.out * DRAW }) < (fresh ? GRAB + 20 : AGAIN)) {
    g.grip = { x: finger.x, y: finger.y - g.out * DRAW };
    g.strain = 0;
    notes.push('taken');
  }
  if (!finger) g.grip = null;
  const wanted = g.grip && finger ? clamp((finger.x - g.grip.x) / LEAN, -1, 1) : 0;
  g.lean += clamp(wanted - g.lean, -dt * 5, dt * 5);
  if (!g.grip || !finger) return;
  const left = g.fibres[0] + g.fibres[1];
  const down = finger.y - g.grip.y;
  if (left > 0) {
    const side = Math.sign(g.lean);
    const i = side < 0 ? 0 : 1;
    if (Math.abs(g.lean) > 0.72 && side !== g.side && g.fibres[i] > 0) {
      g.side = side;
      g.fibres[i]--;
      g.progress = ((total - left + 1) / total) * 0.6;
      notes.push('hooked');
    }
    // Pulling at a tooth that still holds on.
    g.strain = down > 80 && Math.abs(g.lean) < 0.72 ? g.strain + dt : 0;
    if (g.strain > PATIENCE) slip(g, notes);
    return;
  }
  g.out += clamp(down / DRAW - g.out, 0, dt * 0.6);
  g.progress = 0.6 + g.out * 0.39;
  if (g.out < 0.97) return;
  g.out = g.progress = 1;
  g.grip = null;
  notes.push('snapped');
}

function playNoose(g: Noose, finger: Point | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  if (!finger) {
    g.drawing = g.taut = false;
    g.grip = null;
    g.carry = null;
    g.pull = Math.max(0, g.pull - dt * 5);
    return;
  }
  const n = g.laid.length;
  if (!g.laid.every(Boolean)) {
    g.drawing = true;
    g.carry = { ...finger };
    // One place after the other, in either direction.
    const i = g.laid.findIndex((done, k) => !done && dist(finger, loopSpot(g, k)) < 48 && (!g.laid.includes(true) || g.laid[(k + 1) % n] || g.laid[(k + n - 1) % n]));
    if (i < 0) return;
    g.laid[i] = true;
    const done = g.laid.every(Boolean);
    if (done) {
      g.drawing = false;
      g.carry = null;
    }
    notes.push(done ? 'clicked' : 'hooked');
    g.progress = (g.laid.filter(Boolean).length / n) * 0.4;
    return;
  }
  if (fresh && dist(finger, THREAD) < GRAB + 15) {
    g.grip = { ...finger };
    notes.push('taken');
  }
  if (!g.grip) return;
  g.pull = clamp((finger.y - g.grip.y) / TUG);
  if (g.taut) {
    if (g.pull < 0.35) g.taut = false;
    return;
  }
  // The beginning counts, not how fast somebody pulls.
  if (g.pull < TUG_BEGUN) g.timely = null;
  else g.timely ??= isMoment(g);
  if (g.pull < 1) return;
  g.taut = true;
  if (!g.timely) {
    g.slips++;
    notes.push('twang');
    return;
  }
  g.tugs++;
  g.progress = 0.4 + (g.tugs / TUGS) * 0.6;
  if (g.tugs === TUGS) g.progress = 1;
  notes.push(g.tugs === TUGS ? 'snapped' : 'clicked');
}

function playShade(g: Shade, touch: Touch | null, fresh: boolean, notes: GameNote[]): void {
  if (g.placed !== null) {
    if (!fresh || !touch || dist(touch.finger, STUMP) > 130) return;
    g.taps++;
    g.progress = 0.6 + (g.taps / CROWN_TAPS) * 0.4;
    if (g.taps === CROWN_TAPS) g.progress = 1;
    notes.push(g.taps === CROWN_TAPS ? 'snapped' : 'clicked');
    return;
  }
  if (fresh && touch) {
    const near = g.crowns.map((_, i) => ({ i, d: dist(touch.finger, crownHome(g, i)) })).sort((a, b) => a.d - b.d)[0]!;
    if (near.d < 60) {
      g.held = near.i;
      notes.push('taken');
    }
  }
  if (g.held === null) return;
  if (touch) {
    g.carry = { ...touch.tip };
    g.under = { ...touch.finger };
    return;
  }
  const right = g.crowns[g.held] === g.wanted;
  // The finger counts as well, but only with the right crown.
  const there = (g.carry && dist(g.carry, STUMP) < 95) || (right && g.under && dist(g.under, STUMP) < 95);
  if (there && right) {
    g.placed = g.held;
    g.progress = 0.6;
    notes.push('clicked');
  } else if (there) {
    g.slips++;
    notes.push('bounced');
  }
  g.held = g.carry = g.under = null;
}

function playScrew(g: Screw, finger: Point | null, dt: number, notes: GameNote[]): void {
  const far = finger ? dist(finger, SCREW) : 0;
  if (!finger || far < 45) {
    g.angle = null;
    g.ahead = 0;
    // It sits as soon as the finger lets go.
    if (!finger && g.turned >= g.turns) {
      g.progress = 1;
      notes.push('snapped');
    }
    return;
  }
  const angle = Math.atan2(finger.y - SCREW.y, finger.x - SCREW.x);
  if (g.angle !== null) {
    const step = Math.atan2(Math.sin(angle - g.angle), Math.cos(angle - g.angle)) / (Math.PI * 2);
    g.ahead = clamp(g.ahead + step, -0.1, 0.4);
  }
  g.angle = angle;
  const turn = Math.min(Math.max(0, g.ahead), SCREW_SPEED * dt);
  g.ahead -= turn;
  if (g.turned < g.turns) {
    const before = Math.floor(g.turned * 2);
    g.turned = Math.min(g.turns, g.turned + turn);
    g.progress = (g.turned / g.turns) * 0.98;
    if (g.turned >= g.turns) {
      // What the finger was ahead does not count against it.
      g.ahead = 0;
      notes.push('clicked');
    }
    else if (Math.floor(g.turned * 2) > before) notes.push('turned');
    return;
  }
  if (g.level === 'simple') return;
  const limit = g.level === 'easy' ? 0.8 : 0.45;
  if (g.over < limit && g.over + turn >= limit) {
    g.slips++;
    notes.push('bounced');
  }
  g.over += turn;
}

function playSpread(g: Spread, finger: Point | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  const [from, to] = g.zones[g.round]!;
  if (fresh && finger && dist(finger, SPREADER) < GRAB + 15) {
    g.held = true;
    notes.push('taken');
  }
  if (finger && g.held) {
    // The simplest level waits in the green part.
    g.open = Math.min(g.level === 'simple' ? to - 0.02 : 1, g.open + SPREAD_SPEED[g.level] * dt);
    if (g.open <= to + 0.03) return;
    g.held = false;
    g.slips++;
    notes.push('twang');
    return;
  }
  if (g.held && g.open >= from) {
    g.round++;
    g.progress = g.round / g.zones.length;
    notes.push(g.round === g.zones.length ? 'snapped' : 'clicked');
    // Keeps the last round open; the next one starts from closed.
    if (g.round === g.zones.length) g.round--;
    else g.open = 0;
  }
  g.held = false;
  if (g.progress < 1) g.open = Math.max(0, g.open - dt * 1.6);
}

function playBite(g: Bite, touch: Touch | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  g.polishing = false;
  g.carry = null;
  if (!touch) { g.strain = 0; return; }
  if (g.bites < BITES) {
    if (!fresh) return;
    g.bites++;
    g.bitten = g.clock;
    g.progress = (g.bites / BITES) * 0.3;
    notes.push(g.bites === BITES ? 'clicked' : 'hooked');
    return;
  }
  // The finger that bit last has to come back first.
  if (g.clock - g.bitten < 0.35) return;
  const near = (p: Point): Bite['dots'][number] | undefined => g.dots.filter((d) => d.left > 0 && dist(d, p) < DOT_REACH).sort((a, b) => dist(a, p) - dist(b, p))[0];
  const own = near(touch.finger);
  const dot = own ?? near(touch.tip);
  g.carry = own ? { ...touch.finger } : { ...touch.tip };
  if (!dot) {
    g.strain = g.level === 'simple' ? 0 : g.strain + dt;
    if (g.strain > 1.5) { g.strain = -1.5; g.slips++; notes.push('bounced'); }
    return;
  }
  g.strain = 0;
  g.polishing = true;
  dot.left = Math.max(0, dot.left - dt / 1.1);
  g.progress = 0.3 + 0.7 * (1 - g.dots.reduce((a, d) => a + d.left, 0) / g.dots.length);
  if (dot.left > 0) return;
  const done = g.dots.every((d) => d.left === 0);
  if (done) g.progress = 1;
  notes.push(done ? 'snapped' : 'turned');
}

function playThaw(g: Thaw, touch: Touch | null, dt: number, notes: GameNote[]): void {
  g.blowing = false;
  g.carry = null;
  if (!touch) { g.strain = 0; return; }
  const tip = iceTip(g);
  const near = (p: Point): boolean => Math.abs(p.x - tip.x) < { simple: 95, easy: 80, tricky: 62 }[g.level] && Math.abs(p.y - tip.y) < 58;
  const own = near(touch.finger);
  g.blowing = own || near(touch.tip);
  g.carry = own ? { ...touch.finger } : { ...touch.tip };
  if (g.blowing) {
    g.strain = 0;
    const before = Math.ceil(g.left);
    g.left = Math.max(0, g.left - (dt * g.pieces) / 9);
    g.progress = 1 - g.left / g.pieces;
    if (Math.ceil(g.left) < before) notes.push(g.left === 0 ? 'snapped' : 'hooked');
    return;
  }
  // Warm air too high up: it cracks.
  const high = touch.finger.y < tip.y - 75 && touch.finger.y > -110 && Math.abs(touch.finger.x - tip.x) < 85;
  g.strain = high && g.level !== 'simple' ? g.strain + dt : 0;
  if (g.strain < 1) return;
  g.strain = -1.5;
  g.slips++;
  notes.push('bounced');
}

function playBlow(g: Blow, touch: Touch | null, dt: number, notes: GameNote[]): void {
  const reached = (p: Point): boolean => g.drops.some((d) => dist(d, p) < AIR);
  // The tool comes first; the finger counts where the tool has nothing to do.
  const own = touch !== null && !reached(touch.tip) && reached(touch.finger);
  const air = touch && (own ? touch.finger : touch.tip);
  g.carry = air && { ...air };
  g.blowing = air !== null && reached(air);
  const before = g.drops.length;
  for (const d of g.drops) {
    const far = air ? dist(d, air) : Infinity;
    if (air && far < AIR) {
      // Straight from above it runs down.
      const [dx, dy] = far < 1 ? [0, 1] : [(d.x - air.x) / far, (d.y - air.y) / far];
      const push = ROLL * (1 - (far / AIR) * 0.6);
      const k = Math.min(1, dt * 7);
      d.vx += (dx * push - d.vx) * k;
      d.vy += (dy * push - d.vy) * k;
      d.water -= dt * WARMTH[g.level];
    } else {
      const k = Math.exp(-dt * 3.5);
      d.vx *= k;
      d.vy *= k;
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    const k = Math.min(1, dt * 2.6);
    d.tail.x += (d.x - d.tail.x) * k;
    d.tail.y += (d.y - d.tail.y) * k;
  }
  // Two that touch become one with the water of both.
  for (let i = 0; i < g.drops.length; i++) for (let j = g.drops.length - 1; j > i; j--) {
    const [a, b] = [g.drops[i]!, g.drops[j]!];
    if (a.water <= 0 || b.water <= 0 || dist(a, b) > (dropSize(a.water) + dropSize(b.water)) * 0.72) continue;
    const share = b.water / (a.water + b.water);
    for (const key of ['x', 'y', 'vx', 'vy'] as const) a[key] += (b[key] - a[key]) * share;
    a.water += b.water;
    g.drops.splice(j, 1);
    notes.push('turned');
  }
  const merged = g.drops.length;
  g.drops = g.drops.filter((d) => d.water > 0.05 && wetEdge(g.thing, d.x, d.y) < 1);
  g.progress = g.drops.length ? Math.max(g.progress, Math.min(0.99, 1 - g.drops.reduce((a, d) => a + d.water, 0) / g.total)) : 1;
  if (g.drops.length < merged) notes.push(g.drops.length ? 'hooked' : 'snapped');
  if (before > g.drops.length || g.blowing || !air) { g.strain = Math.min(g.strain, 0); return; }
  g.strain = g.level === 'simple' ? 0 : g.strain + dt;
  if (g.strain < DRY_STRAIN) return;
  // Said once, it may take a while to find out.
  g.strain = -5;
  g.slips++;
  notes.push('bounced');
}

function playSwirl(g: Swirl, touch: Touch | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  const finger = touch?.finger ?? null;
  g.carry = touch && { ...touch.tip };
  if (isSpitting(g)) {
    g.spin *= Math.exp(-dt * 0.8);
    g.turn += g.spin * 0.5 * dt;
    if (!finger || g.clock - g.since < SPIT_PAUSE) { g.grip = null; return; }
    // Several short swipes do it as well as a long one.
    if (g.grip && !fresh) g.out = clamp(g.out + Math.max(0, finger.y - g.grip.y) / SPIT);
    g.grip = { ...finger };
    g.progress = g.out === 1 ? 1 : 0.85 + 0.14 * g.out;
    if (g.out === 1) notes.push('snapped');
    return;
  }
  let speed = 0;
  // In the very middle there is no direction.
  if (!finger || Math.hypot(finger.x - POOL.x, finger.y - POOL.y) < 24) g.angle = null;
  else {
    const angle = Math.atan2(finger.y - POOL.y, finger.x - POOL.x);
    if (g.angle !== null && !fresh) {
      const by = angle - g.angle;
      speed = clamp(Math.atan2(Math.sin(by), Math.cos(by)) / dt, -24, 24);
    }
    g.angle = angle;
  }
  g.spin += (speed - g.spin) * (1 - Math.exp(-dt * (finger ? 5 : 1.4)));
  g.turn += g.spin * 0.5 * dt;
  if (finger) {
    const i = g.dizzy.findIndex((v) => v < 1);
    g.dizzy[i] = Math.min(1, g.dizzy[i]! + (dt * g.dizzy.length * clamp(Math.abs(g.spin) / GOOD_SPIN)) / { simple: 7, easy: 8, tricky: 10 }[g.level]);
    g.progress = 0.85 * (g.dizzy.reduce((a, b) => a + b, 0) / g.dizzy.length);
    if (g.dizzy[i] === 1) notes.push('hooked');
    if (isSpitting(g)) { g.since = g.clock; g.grip = null; g.strain = 0; notes.push('clicked'); return; }
  }
  g.strain = Math.abs(g.spin) > WILD_SPIN && g.level !== 'simple' ? g.strain + dt : Math.min(0, g.strain + dt);
  if (g.strain < 2) return;
  g.strain = -2;
  g.slips++;
  notes.push('bounced');
}

function playSweep(g: Sweep, touch: Touch | null, dt: number, notes: GameNote[]): void {
  g.carry = null;
  g.tooth = -1;
  if (!touch) {
    g.last = null;
    g.speed = g.strain = 0;
    return;
  }
  if (g.last) g.speed += (Math.hypot(touch.finger.x - g.last.x, touch.finger.y - g.last.y) / dt - g.speed) * Math.min(1, dt * 8);
  g.last = { ...touch.finger };
  g.carry = { ...touch.tip };
  const gelling = isGelling(g);
  const left = gelling ? g.gel.map((v) => 1 - v) : g.stain;
  const nearest = (p: Point, open: boolean): number => left.map((v, i) => ({ i, v, d: dist(p, sweepSpot(i)) })).filter(({ v, d }) => d < SWEEP_REACH && (!open || v > 0)).sort((a, b) => a.d - b.d)[0]?.i ?? -1;
  // The tool comes first; the finger counts where the tool has nothing to do.
  const own = nearest(touch.tip, true);
  const i = own < 0 ? nearest(touch.finger, true) : own;
  // The tool is seen where it works.
  if (own < 0 && i >= 0) g.carry = { ...touch.finger };
  if (i < 0) {
    const clean = nearest(touch.tip, false) >= 0 && nearest(touch.finger, false) >= 0;
    // Too much gel does no harm.
    g.strain = clean && !gelling && g.level !== 'simple' ? g.strain + dt : 0;
    if (g.strain < 2.5) return;
    g.strain = -2;
    g.slips++;
    notes.push('bounced');
    return;
  }
  g.strain = 0;
  g.tooth = i;
  const n = g.stain.length;
  if (gelling) {
    g.gel[i] = Math.min(1, g.gel[i]! + dt / GELLED);
    if (g.gel[i] === 1) notes.push(isGelling(g) ? 'hooked' : 'clicked');
  } else {
    // Resting works as well, only more slowly.
    const pace = g.kind === 'polish' ? 0.35 + 0.65 * clamp(g.speed / 160) : 1;
    g.stain[i] = Math.max(0, g.stain[i]! - (dt * pace) / (g.kind === 'polish' ? BRUSHED : LIT));
    if (g.stain[i] === 0) notes.push(g.stain.some((v) => v > 0) ? 'hooked' : 'snapped');
  }
  const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
  const cleaned = 1 - sum(g.stain) / n;
  g.progress = g.kind === 'polish' ? cleaned : (sum(g.gel) / n) * 0.3 + cleaned * 0.7;
  if (g.stain.every((v) => v === 0)) g.progress = 1;
}

// --- help -----------------------------------------------------------------------------------------------------------

/** `at` is where to put the finger, `to` where to go with it; `lift` says to let go right now. */
export function moveHint(g: Loose<MoveGame>): GameHint {
  const flow = (at: Point, to: Point | null = null, lift = false): GameHint => ({ at, to, flow: true, lift });
  /** The finger lies somewhere it does not help. */
  const lost = g.down;
  switch (g.kind) {
    case 'pull': {
      const here = onWay(g.way, g.out);
      if (!g.grip) return flow(here, null, lost);
      const go = (x: number, y: number): GameHint => flow(here, { x: here.x + x + g.grip!.x, y: here.y + y + g.grip!.y });
      if (g.loose < 1 && g.thing === 'carrot') { const side = g.side > 0 ? -1 : 1; return go(-here.dy * side * 44, here.dx * side * 44); }
      if (g.loose < 1) return go(-here.dx * 52, -here.dy * 52);
      const next = onWay(g.way, g.out + 34);
      return go(next.x - here.x, next.y - here.y);
    }
    case 'extract': {
      const at = { x: PLIERS.x, y: PLIERS.y + g.out * DRAW };
      if (!g.grip) return flow(at, null, lost);
      const side = g.side || 1;
      const next = g.side === 0 ? 1 : -side;
      if (g.fibres[0] + g.fibres[1] > 0) return flow(at, { x: g.grip.x + next * LEAN, y: g.grip.y });
      return flow(at, { x: g.grip.x, y: g.grip.y + DRAW + 6 });
    }
    case 'noose': {
      const n = g.laid.length;
      if (!g.laid.every(Boolean)) {
        const first = g.laid.includes(true) ? g.laid.findIndex((done, i) => !done && g.laid[(i + n - 1) % n]) : 0;
        const spot = loopSpot(g, first);
        return g.drawing ? flow(spot, spot) : flow(spot, g.laid.includes(true) ? null : loopSpot(g, 1));
      }
      if (!g.grip) return flow(THREAD, null, lost);
      const time = (WINDOW[g.level] - swingOf(g)) * BEAT;
      return flow(THREAD, !g.taut && time > 0.3 ? { x: g.grip.x, y: g.grip.y + TUG + 12 } : { ...g.grip });
    }
    case 'shade': {
      if (g.placed !== null) return flow(STUMP, null, lost);
      const i = g.crowns.indexOf(g.wanted);
      return { at: crownHome(g, i), to: STUMP, flow: false, lift: false };
    }
    case 'screw': {
      const on = (a: number): Point => ({ x: SCREW.x + Math.cos(a) * SCREW_RADIUS, y: SCREW.y + Math.sin(a) * SCREW_RADIUS });
      if (g.turned >= g.turns) return flow(on(-Math.PI / 2), null, true);
      return g.angle === null ? flow(on(-Math.PI / 2), g.down ? on(-Math.PI / 2) : null) : flow(on(-Math.PI / 2), on(g.angle + 0.45));
    }
    case 'spread': {
      const [from, to] = g.zones[g.round]!;
      return flow(SPREADER, null, g.held ? g.open > Math.min(to - 0.03, from + 0.05) : lost);
    }
    case 'polish':
    case 'bleach': {
      const left = isGelling(g) ? g.gel.map((v) => 1 - v) : g.stain;
      const from = g.last ?? sweepSpot(0);
      const i = left.map((v, k) => ({ v, k, d: dist(from, sweepSpot(k)) })).filter(({ v }) => v > 0).sort((a, b) => a.d - b.d)[0]!.k;
      const at = sweepSpot(i);
      return flow(at, g.kind === 'polish' ? { x: at.x + (Math.floor(g.clock * 5) % 2 ? 26 : -26), y: at.y } : at);
    }
    case 'thaw': { const tip = iceTip(g); return flow(tip, tip); }
    case 'bite': {
      if (g.bites < BITES) return flow({ x: 0, y: 20 }, null, lost);
      const { x, y } = g.dots.find((d) => d.left > 0) ?? g.dots[0]!;
      return flow({ x, y }, { x, y });
    }
    case 'blow': {
      const from = g.carry ?? wetMiddle(g.thing);
      const drop = [...g.drops].sort((a, b) => dist(a, from) - dist(b, from))[0]!;
      const middle = wetMiddle(g.thing);
      const far = Math.max(1, dist(drop, middle));
      // From the middle it goes over the edge the short way.
      const back = Math.min(46, far);
      const at = { x: drop.x - ((drop.x - middle.x) / far) * back, y: drop.y - ((drop.y - middle.y) / far) * back };
      return flow(at, at);
    }
    case 'swirl': {
      const on = (a: number): Point => ({ x: POOL.x + Math.cos(a) * STIR, y: POOL.y + Math.sin(a) * STIR });
      const top = on(-Math.PI / 2);
      if (!isSpitting(g)) return flow(top, g.angle === null ? (g.down ? top : null) : on(g.angle + 0.45));
      if (g.grip) return flow(top, { x: g.grip.x, y: g.grip.y + SPIT + 12 });
      return flow(top, g.carry ? { ...g.carry } : { x: top.x, y: top.y + SPIT + 12 });
    }
  }
}
