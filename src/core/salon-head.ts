import { type Look, createLook, eyeBoxes, leanX } from './look';
import type { Rng } from './rng';

/** The head in the hair salon: one model, seen from four sides. Coordinates are those of the front view, x = 0 in the middle. */
export const VIEWS = ['front', 'left', 'right', 'back'] as const;
export type View = (typeof VIEWS)[number];
/** Angle that points towards the player. 0 is the face, 90 the ear on the right of the front view. */
export const VIEW_ANGLES: Record<View, number> = { front: 0, right: 90, back: 180, left: -90 };

export interface Point {
  x: number;
  y: number;
}

export type Row = 'top' | 'side' | 'nape';
export const HAIRDOS = ['loose', 'curl', 'braid', 'dread', 'knot'] as const;
export type Hairdo = (typeof HAIRDOS)[number];

export interface Lock {
  /** Place around the head in degrees, and how far down from the crown it grows. */
  angle: number;
  row: Row;
  /** 0 is bare skin, 1 reaches the shoulders. */
  length: number;
  color: number;
  /** Colour that is being painted on, and how far. */
  paint: number;
  dye: number;
  wet: number;
  dirt: number;
  /** Shampoo that has not been rinsed out. */
  foam: number;
  /** Combed until it shines. */
  glossy: boolean;
  /** The curl came from a roller. */
  rolled: boolean;
  hairdo: Hairdo;
  /** Progress of the hairdo that is being made. */
  work: number;
  roller: boolean;
  pin: number | null;
}

/** A tuft of beard. */
export interface Tuft {
  angle: number;
  y: number;
  length: number;
}

export const SPOTS = ['nose', 'browLeft', 'browRight', 'lip', 'earLeft', 'earRight'] as const;
export type Spot = (typeof SPOTS)[number];
export interface Jewel {
  kind: 'ring' | 'stud';
  style: number;
}

export interface Paint {
  color: number;
  amount: number;
}
export const FACE_PARTS = ['eyeLeft', 'eyeRight', 'cheekLeft', 'cheekRight', 'lips'] as const;
export type FacePart = (typeof FACE_PARTS)[number];
/** Make-up on one eye. */
export interface EyePaint {
  shadow: Paint;
  liner: number;
  mascara: number;
}

export interface Head {
  look: Look;
  locks: Lock[];
  /** Has been clean and dry once; getting wet again for rollers does not undo that. */
  washed: boolean;
  beard: Tuft[];
  beardColor: number;
  eyes: [EyePaint, EyePaint];
  cheeks: [Paint, Paint];
  lips: Paint;
  jewels: Record<Spot, Jewel | null>;
}

const RAD = Math.PI / 180;
/** The hair lies on an ellipsoid around this point. */
export const SKULL = { y: 330, rx: 284, ry: 224 } as const;
/** Pixels of a lock of length 1. */
export const LOCK_REACH = 560;
/** Where each row starts, in degrees from the crown. */
const START: Record<Row, number> = { top: 20, side: 56, nape: 90 };
const NAPE_DROP = 132;
/** Half the width of a lock at its root. */
export const LOCK_HALF = 34;
export const STUBBLE = 0.05;
/** Shorter locks cannot be braided, turned or tied. */
export const LEAST_FOR_HAIRDO = 0.3;

export const turn = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
/** How much something at this angle faces the player: 1 in the middle, 0 at the rim, below that behind the head. */
export const facing = (angle: number, view: View): number => Math.cos(turn(angle - VIEW_ANGLES[view]) * RAD);
const across = (angle: number, view: View): number => Math.sin(turn(angle - VIEW_ANGLES[view]) * RAD);

/** The crooked head leans when seen from the front or from behind. */
export function leaned(look: Look, view: View, x: number, y: number): Point {
  const side = view === 'front' ? 1 : view === 'back' ? -1 : 0;
  return { x: x + side * leanX(look.shape, y), y };
}

/** Point on the middle line of a lock, `s` pixels from its root. Below 0 it leads up to the crown. */
export function lockPoint(look: Look, lock: Pick<Lock, 'angle' | 'row'>, view: View, s: number): Point {
  const start = START[lock.row] * RAD;
  // Along the skull first, then straight down and a little outwards.
  const arc = SKULL.rx * 0.92;
  const phi = Math.max(0, Math.min(Math.PI / 2, start + s / arc));
  const fall = Math.max(0, s - (Math.PI / 2 - start) * arc);
  const radius = SKULL.rx * Math.sin(phi) + Math.min(34, fall * 0.12);
  const y = SKULL.y - SKULL.ry * Math.cos(phi) + fall + (lock.row === 'nape' ? NAPE_DROP : 0);
  return leaned(look, view, across(lock.angle, view) * radius * (lock.row === 'nape' ? 0.86 : 1), y);
}

/** Locks at the rim are still seen, those behind the head only where they hang beside it. */
export const isSeen = (lock: Pick<Lock, 'angle'>, view: View): boolean => facing(lock.angle, view) > -0.2;

/** Curls, knots and rollers pull a lock up. */
export function hang(lock: Lock): number {
  if (lock.roller) return Math.min(lock.length, 0.1);
  return lock.length * { loose: 1, curl: 0.8, braid: 0.92, dread: 0.95, knot: 0.12 }[lock.hairdo];
}

/** Later locks are drawn over earlier ones. */
const ROW_ORDER: Record<Row, number> = { nape: 0, side: 1, top: 2 };
export const lockOrder = (lock: Pick<Lock, 'angle' | 'row'>, view: View): number => ROW_ORDER[lock.row] * 10 + facing(lock.angle, view);

export interface LockHit {
  index: number;
  /** Distance from the middle line, and where on it. */
  distance: number;
  s: number;
}

/** All locks near a place, the uppermost first. Bare and short spots count with their root. */
export function locksAt(head: Pick<Head, 'locks' | 'look'>, view: View, x: number, y: number, reach: number): LockHit[] {
  const hits: LockHit[] = [];
  head.locks.forEach((lock, index) => {
    if (!isSeen(lock, view)) return;
    const end = Math.max(30, hang(lock) * LOCK_REACH);
    let best = { distance: Infinity, s: 0 };
    for (let s = 0; ; s += 12) {
      const at = Math.min(s, end);
      const p = lockPoint(head.look, lock, view, at);
      const distance = Math.hypot(p.x - x, p.y - y);
      if (distance < best.distance) best = { distance, s: at };
      if (at === end) break;
    }
    if (best.distance <= reach) hits.push({ index, ...best });
  });
  return hits.sort((a, b) => lockOrder(head.locks[b.index]!, view) - lockOrder(head.locks[a.index]!, view));
}

/** The one lock a finger means: the uppermost it lies on, otherwise the nearest. */
export function lockAt(head: Pick<Head, 'locks' | 'look'>, view: View, x: number, y: number): LockHit | null {
  const hits = locksAt(head, view, x, y, 64);
  return hits.find((h) => h.distance <= LOCK_HALF * 0.8) ?? hits.sort((a, b) => a.distance - b.distance)[0] ?? null;
}

/** Half width of the jaw at a height, for outline and beard. */
export function jawAt(look: Look, y: number): number {
  const t = Math.min(1, Math.max(0, (y - 520) / 230));
  return 268 - (268 - 128 * look.shape.jaw) * t ** 2.2;
}

const beardAngle = (angle: number, view: View): number => (view === 'back' ? 999 : angle - VIEW_ANGLES[view]);
export function tuftPoint(look: Look, tuft: Pick<Tuft, 'angle' | 'y'>, view: View): Point | null {
  const a = beardAngle(tuft.angle, view);
  if (a === 999 || Math.cos(a * RAD) < 0.05) return null;
  // In profile the lips stand out a little.
  const out = view === 'front' ? 0 : (tuft.y < 560 ? -64 : 1) * Math.max(0, Math.cos(tuft.angle * RAD) - 0.5) * (tuft.y < 560 ? 1 : 40) * Math.sign(Math.sin(a * RAD));
  return leaned(look, view, Math.sin(a * RAD) * jawAt(look, tuft.y) + out, tuft.y);
}

/** Where jewellery sits, or null if that side is turned away. */
export function spotPoint(look: Look, spot: Spot, view: View): Point | null {
  const eyes = eyeBoxes(look);
  const brow = (i: 0 | 1): number => eyes[i].y - eyes[i].ry - 22;
  if (view === 'back') {
    const side = { earLeft: 1, earRight: -1 }[spot as string];
    return side ? leaned(look, view, side * 306, 470) : null;
  }
  if (view === 'front') {
    const [x, y] = ({ nose: [34, 462], browLeft: [-150, brow(0) + 6], browRight: [150, brow(1) + 6], lip: [46, 596], earLeft: [-310, 470], earRight: [310, 470] } as const)[spot];
    return leaned(look, view, x, y);
  }
  // `face` points towards the face.
  const face = view === 'left' ? 1 : -1;
  const near = view === 'left' ? 0 : 1;
  if (spot === 'nose') return { x: face * 292, y: 462 };
  if (spot === 'lip') return { x: face * 232, y: 594 };
  if (spot === (near ? 'browRight' : 'browLeft')) return { x: face * 176, y: brow(near) + 4 };
  if (spot === (near ? 'earRight' : 'earLeft')) return { x: -face * 12, y: 484 };
  return null;
}

export interface PartBox extends Point {
  rx: number;
  ry: number;
}
/** Where make-up belongs. */
export function partBox(look: Look, part: FacePart, view: View): PartBox | null {
  if (view === 'back') return null;
  const eyes = eyeBoxes(look);
  const right = part === 'eyeRight' || part === 'cheekRight';
  if (view === 'front') {
    const side = right ? 1 : -1;
    if (part === 'lips') return { x: 0, y: 566, rx: 92, ry: 36 };
    if (part.startsWith('cheek')) return { ...leaned(look, view, side * 186, 476), rx: 56, ry: 40 };
    const eye = eyes[right ? 1 : 0];
    return { ...leaned(look, view, eye.x, eye.y), rx: eye.rx, ry: eye.ry };
  }
  const face = view === 'left' ? 1 : -1;
  if (part === 'lips') return { x: face * 218, y: 566, rx: 44, ry: 34 };
  if (right !== (view === 'right')) return null;
  if (part.startsWith('cheek')) return { x: face * 118, y: 480, rx: 50, ry: 40 };
  const eye = eyes[right ? 1 : 0];
  return { x: face * 178, y: eye.y, rx: eye.rx * 0.62, ry: eye.ry * 0.94 };
}

export const BEARD_SHAPES = ['mustache', 'goatee', 'sideburns', 'musketeer'] as const;
export type BeardShape = (typeof BEARD_SHAPES)[number];
/** Which tufts belong to a shape. */
export function inShape(shape: BeardShape, { angle, y }: Pick<Tuft, 'angle' | 'y'>): boolean {
  const a = Math.abs(angle);
  const lip = y < 530 && a < 40;
  const chin = y > 600 && a < 27;
  switch (shape) {
    case 'mustache': return lip;
    case 'goatee': return chin;
    case 'sideburns': return a > 58 && y < 620;
    case 'musketeer': return lip || chin;
  }
}

function createBeard(length: () => number): Tuft[] {
  const rows: [number, number[]][] = [
    [410, [70, 80]], [455, [68, 78]], [500, [66, 77]], [520, [6, 17, 28]], [548, [64, 76]], [596, [42, 53, 65, 76]],
    [640, [0, 11, 22, 33, 45, 57, 69]], [684, [0, 13, 26, 40, 54, 68]], [724, [0, 18, 36, 54]],
  ];
  return rows.flatMap(([y, angles]) => angles.flatMap((a) => (a ? [-a, a] : [0]).map((angle) => ({ angle, y: y + (Math.abs(angle * 7) % 9), length: length() }))));
}

const NONE: Paint = { color: 0xffffff, amount: 0 };
const bareEye = (): EyePaint => ({ shadow: { ...NONE }, liner: 0, mascara: 0 });

export function createHead(rng: Rng, previous?: Look): Head {
  const look = createLook(rng, previous);
  const long = rng.range(0.62, 0.98);
  const dirty = rng.chance(0.5);
  const lock = (angle: number, row: Row): Lock => {
    // The fringe leaves the eyes free.
    const fringe = row === 'top' && Math.abs(angle) <= 42;
    return {
      angle, row, length: fringe ? rng.range(0.2, 0.32) : Math.min(1, long * rng.range(0.84, 1.1)) * (row === 'nape' ? 0.56 : row === 'side' ? 0.88 : 1),
      color: look.hairColor, paint: look.hairColor, dye: 0, wet: 0, dirt: dirty && rng.chance(0.35) ? 1 : 0, foam: 0, glossy: false, rolled: false, hairdo: 'loose', work: 0, roller: false, pin: null,
    };
  };
  const locks: Lock[] = [];
  for (let a = -180; a < 180; a += 20) locks.push(lock(a, 'top'));
  for (let a = 70; a <= 290; a += 20) locks.push(lock(turn(a), 'side'));
  for (let a = 110; a <= 250; a += 20) locks.push(lock(turn(a), 'nape'));
  const bearded = look.kind === 'man';
  return {
    look, locks, washed: false, beard: createBeard(() => (bearded ? rng.range(0.75, 1) : 0)), beardColor: look.beardColor,
    eyes: [bareEye(), bareEye()], cheeks: [{ ...NONE }, { ...NONE }], lips: { ...NONE },
    jewels: { nose: null, browLeft: null, browRight: null, lip: null, earLeft: null, earRight: null },
  };
}
