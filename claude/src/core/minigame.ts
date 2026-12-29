import type { Point } from './geometry';
import type { Difficulty } from './level';
import { type MoveGame, type MoveKind, type Thing, createMove, moveHint, playMove } from './minigame-moves';
import { Rng } from './rng';

/** Little games under the loupe. All places are relative to its middle; the finger works without a tool. */
export type GameKind = 'bands' | 'build' | MoveKind;
export type GameNote = 'taken' | 'hooked' | 'snapped' | 'twang' | 'turned' | 'clicked' | 'bounced' | 'done';

export interface Base {
  level: Difficulty;
  /** Seconds since it was opened first. */
  clock: number;
  slips: number;
  /** 0 to 1. */
  progress: number;
  /** What hangs at the finger is here. */
  carry: Point | null;
  /** Seconds since everything was right; the ending is shown before it closes. */
  ending: number;
  /** Whether a finger lies on the glass. */
  down: boolean;
}
/** Rubber bands round the hooks of a brace. */
export interface Bands extends Base {
  kind: 'bands';
  /** The tooth of the upper row that stands askew. */
  crooked: number;
  goals: { color: number; set: number[]; hung: number[]; done: boolean }[];
  /** The band at the finger. */
  held: number | null;
  /** The hook the finger rests on, and for how long. */
  over: number;
  dwell: number;
}
export type Joint = 'round' | 'square' | 'spike';
export interface Piece {
  /** 0 to 2 from left to right, 3 belongs nowhere. */
  id: number;
  /** Its place on the shelf. */
  home: number;
  /** Quarter turns, 0 is right. */
  rot: number;
  placed: boolean;
}
/** A bridge of three parts that are turned and put together. */
export interface Build extends Base {
  kind: 'build';
  pieces: Piece[];
  /** How the first and the second part, and the second and the third fit together, and what fits nowhere. */
  joints: [Joint, Joint, Joint];
  held: number | null;
  /** The finger below what it carries. */
  under: Point | null;
  /** A touch that may still be a tap. */
  press: { piece: number; at: Point; since: number } | null;
}
export type MiniGame = Bands | Build | MoveGame;

/** Four hooks on the upper teeth, four on the lower ones. */
export const HOOKS: readonly Point[] = [-112, 82].flatMap((y) => [-216, -72, 72, 216].map((x) => ({ x: x * (y < 0 ? 1 : 0.96), y })));
export const HOOK_REACH = 40;
const DWELL = 0.16;
/** A strange hook only counts once the finger really stays; children drag slowly. */
const DWELL_WRONG = 0.6;
/** Where the bands lie until they are taken. */
export const bandHome = (g: { readonly goals: { readonly length: number } }, i: number): Point => ({ x: 14 + (i - (g.goals.length - 1) / 2) * 100, y: 230 });
export const SLOTS: readonly Point[] = [-140, 0, 140].map((x) => ({ x, y: -62 }));
export const SLOT_REACH = 78;
export const pieceHome = (g: { readonly pieces: { readonly length: number } }, i: number): Point => ({ x: (i - (g.pieces.length - 1) / 2) * 122, y: 204 });
const GRAB = 60;
/** Further or longer than this is no tap. */
const TAP_FAR = 16;
const TAP_LONG = 0.32;
export const ENDING_SECONDS = 1.3;
/** With `tricky` the shapes are only shown at the beginning. */
export const SHOWN_SECONDS = 4;

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const base = (level: Difficulty): Base => ({ level, clock: 0, slips: 0, progress: 0, carry: null, ending: 0, down: false });

export function createGame(kind: GameKind, seed: number, level: Difficulty, thing?: Thing): MiniGame {
  const rng = Rng.fromSeed(seed * 7331 + 5);
  return kind === 'bands' ? createBands(rng, level) : kind === 'build' ? createBuild(rng, level) : createMove(kind, base(level), rng, thing);
}

function createBands(rng: Rng, level: Difficulty): Bands {
  const crooked = rng.int(1, 2);
  // Hooks of a row that lie next to each other, so no band runs over a strange hook.
  const edges = [0, 1, 2, 3].flatMap((i) => [[i, i + 4], ...(i < 3 ? [[i, i + 5], [i + 1, i + 4]] : [])]);
  const triangles = [0, 1, 2].flatMap((i) => [[i, i + 1, i + 4], [i, i + 1, i + 5], [i, i + 4, i + 5], [i + 1, i + 4, i + 5]]);
  const squares = [0, 1, 2].map((i) => [i, i + 1, i + 4, i + 5]);
  const shapes = level === 'simple' ? [edges, edges] : level === 'easy' ? [edges, edges, triangles] : [edges, triangles, triangles, squares];
  const sets: number[][] = [];
  shapes.forEach((from, i) => {
    const free = from.filter((set) => !sets.some((s) => s.join() === set.join()));
    // The first one always pulls at the crooked tooth.
    sets.push(rng.pick(i === 0 ? free.filter((set) => set.includes(crooked)) : free));
  });
  return { ...base(level), kind: 'bands', crooked, goals: sets.map((set, color) => ({ color, set, hung: [], done: false })), held: null, over: -1, dwell: 0 };
}

function createBuild(rng: Rng, level: Difficulty): Build {
  const ids = level === 'tricky' ? [0, 1, 2, 3] : [0, 1, 2];
  const joints = rng.shuffle(['round', 'square', 'spike'] as const) as [Joint, Joint, Joint];
  // With `simple` one part is right already, the others stand on their heads.
  const right = level === 'simple' ? rng.int(0, 2) : -1;
  const pieces = rng.shuffle(ids).map((id, home): Piece => ({ id, home, rot: level === 'simple' ? (id === right ? 0 : 2) : rng.int(1, 3), placed: false }));
  return { ...base(level), kind: 'build', pieces, joints, held: null, under: null, press: null };
}

/** Only the bands that can be taken now; the simplest level offers them one by one. */
export const isOffered = (g: { readonly level: Difficulty; readonly goals: readonly { readonly done: boolean }[] }, i: number): boolean => !g.goals[i]!.done && (g.level !== 'simple' || g.goals.findIndex((b) => !b.done) === i);

export interface Touch {
  /** Where the finger really is; it takes things. */
  finger: Point;
  /** Where things hang so that they can be seen beside the finger. */
  tip: Point;
}

/** One simulation step; `touch` is null while no finger is on the glass, `fresh` right after it came down. */
export function playGame(g: MiniGame, touch: Touch | null, fresh: boolean, dt: number): GameNote[] {
  g.clock += dt;
  g.down = touch !== null;
  const notes: GameNote[] = [];
  if (g.ending > 0) {
    g.carry = null;
    g.ending += dt;
    if (g.ending >= ENDING_SECONDS) notes.push('done');
    return notes;
  }
  if (g.kind === 'bands') playBands(g, touch, fresh, dt, notes);
  else if (g.kind === 'build') playBuild(g, touch, fresh, dt, notes);
  else playMove(g, touch, fresh, dt, notes);
  if (g.progress === 1) g.ending = dt;
  return notes;
}

const nearest = (points: readonly { at: Point; i: number }[], p: Point, reach: number): number => {
  const found = points.map(({ at, i }) => ({ i, d: dist(at, p) })).filter(({ d }) => d < reach).sort((a, b) => a.d - b.d)[0];
  return found?.i ?? -1;
};

function playBands(g: Bands, touch: Touch | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  if (!touch) {
    g.held = g.carry = null;
    g.over = -1;
    return;
  }
  if (fresh) {
    // From the shelf, or at any hook it hangs on already.
    const places = g.goals.flatMap((b, i) => (isOffered(g, i) ? [{ at: bandHome(g, i), i }, ...b.hung.map((h) => ({ at: HOOKS[h]!, i }))] : []));
    const taken = nearest(places, touch.finger, GRAB);
    g.held = taken < 0 ? null : taken;
    g.dwell = 0;
    g.over = -1;
    if (g.held !== null) notes.push('taken');
  }
  if (g.held === null) return;
  g.carry = { ...touch.tip };
  const band = g.goals[g.held]!;
  const hooks = HOOKS.map((at, i) => ({ at, i }));
  // The finger counts as well, but only where it is right.
  const own = nearest(hooks, touch.finger, HOOK_REACH);
  const tip = nearest(hooks, touch.tip, HOOK_REACH);
  const over = tip < 0 && band.set.includes(own) ? own : tip;
  if (over !== g.over) {
    g.over = over;
    g.dwell = 0;
  }
  if (over < 0 || band.hung.includes(over)) return;
  g.dwell += dt;
  if (g.dwell < (band.set.includes(over) ? DWELL : DWELL_WRONG)) return;
  if (!band.set.includes(over)) {
    // It flips off this hook only; what hangs already stays.
    g.dwell = -1;
    g.slips++;
    notes.push('twang');
    return;
  }
  band.hung.push(over);
  notes.push('hooked');
  if (band.hung.length < band.set.length) return;
  band.done = true;
  g.held = g.carry = null;
  g.progress = g.goals.filter((b) => b.done).length / g.goals.length;
  notes.push('snapped');
}

function playBuild(g: Build, touch: Touch | null, fresh: boolean, dt: number, notes: GameNote[]): void {
  if (fresh && touch) {
    const taken = nearest(g.pieces.flatMap((p, i) => (p.placed ? [] : [{ at: pieceHome(g, p.home), i }])), touch.finger, GRAB);
    g.press = taken < 0 ? null : { piece: taken, at: { ...touch.finger }, since: 0 };
  }
  if (touch) {
    if (g.press) {
      g.press.since += dt;
      if (dist(touch.finger, g.press.at) > TAP_FAR || g.press.since > TAP_LONG) {
        g.held = g.press.piece;
        g.press = null;
        notes.push('taken');
      }
    }
    if (g.held !== null) {
      g.carry = { ...touch.tip };
      g.under = { ...touch.finger };
    }
    return;
  }
  if (g.press) {
    const piece = g.pieces[g.press.piece]!;
    piece.rot = (piece.rot + (g.level === 'simple' ? 2 : 1)) % 4;
    g.press = null;
    notes.push('turned');
  }
  if (g.held === null) return;
  const piece = g.pieces[g.held]!;
  const free = SLOTS.flatMap((at, i) => (g.pieces.some((p) => p.placed && p.id === i) ? [] : [{ at, i }]));
  const tip = g.carry ? nearest(free, g.carry, SLOT_REACH) : -1;
  // The finger counts as well, but only where it is right.
  const own = g.under ? nearest(free, g.under, SLOT_REACH) : -1;
  const slot = tip < 0 && own === piece.id && piece.rot === 0 ? own : tip;
  g.held = g.carry = g.under = null;
  if (slot < 0) return;
  if (piece.id !== slot || piece.rot !== 0) {
    g.slips++;
    notes.push('bounced');
    return;
  }
  piece.placed = true;
  g.progress = g.pieces.filter((p) => p.placed).length / SLOTS.length;
  notes.push('clicked');
}

export const gameStars = (g: { readonly slips: number }): 1 | 2 | 3 => (g.slips === 0 ? 3 : g.slips <= 2 ? 2 : 1);

/** What to do next: tap somewhere, or drag from there to another place. */
export interface GameHint {
  at: Point;
  to: Point | null;
  /** Changes all the time while the finger follows it, and `lift` says when to let go. */
  flow?: boolean;
  lift?: boolean;
}
type ReadonlyGame = DeepReadonly<MiniGame>;
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export function gameHint(g: ReadonlyGame): GameHint | null {
  if (g.progress === 1) return null;
  if (g.kind !== 'bands' && g.kind !== 'build') return moveHint(g);
  if (g.kind === 'bands') {
    // The one at the finger first, then one that hangs already.
    const i = g.held ?? (g.goals.some((b) => !b.done && b.hung.length) ? g.goals.findIndex((b) => !b.done && b.hung.length > 0) : g.goals.findIndex((b) => !b.done));
    const band = g.goals[i]!;
    const last = band.hung.at(-1);
    const at = last === undefined ? bandHome(g, i) : HOOKS[last]!;
    const from = g.carry ?? at;
    const to = band.set.filter((h) => !band.hung.includes(h)).map((h) => HOOKS[h]!).sort((a, b) => dist(a, from) - dist(b, from))[0]!;
    return { at, to };
  }
  const id = SLOTS.findIndex((_, k) => !g.pieces.some((p) => p.id === k && p.placed));
  const piece = g.pieces.find((p) => p.id === id)!;
  const at = pieceHome(g, piece.home);
  return { at, to: piece.rot === 0 ? SLOTS[id]! : null };
}
