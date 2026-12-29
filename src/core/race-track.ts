import type { Rng } from './rng';

/** The way from the bottom to the teeth. Distances are in units of which the tunnel is `TUBE` wide on each side; places across it run from -1 to 1. */
export const SECTIONS = ['colon', 'gut', 'stomach', 'gullet'] as const;
export type Section = (typeof SECTIONS)[number];
export const TUBE = 10;
/** Length of one piece of the track. */
export const PIECE = 10;
export const BALL = 0.1;

export interface Piece {
  section: Section;
  /** How hard the tunnel bends to the right and down; 0 is straight. */
  bendX: number;
  bendY: number;
}

export const HAZARDS = ['polyp', 'puddle', 'lump', 'cloud'] as const;
export type Hazard = (typeof HAZARDS)[number];
export interface Obstacle {
  kind: Hazard;
  z: number;
  x: number;
  y: number;
  size: number;
  /** Look of the drawing. */
  variant: number;
}

export interface Track {
  length: number;
  pieces: Piece[];
  obstacles: Obstacle[];
  /** A line without any obstacle, one place per piece. The test driver follows it, nobody sees it. */
  line: { x: number; y: number }[];
}

/** Share of the way at which each section begins. */
export const SECTION_STARTS = [0, 0.36, 0.66, 0.82] as const;
export const sectionAt = (share: number): Section => SECTIONS[SECTION_STARTS.findLastIndex((s) => share >= s)] ?? 'colon';
/** The first and the last metres are free. */
const RUN_UP = 14;
const RUN_OUT = 8;
/** Room between the free line and everything one can hit. */
export const GAP = 0.13;

const BAG: readonly Hazard[] = ['polyp', 'polyp', 'polyp', 'polyp', 'polyp', 'polyp', 'polyp', 'puddle', 'puddle', 'lump', 'lump', 'cloud'];

export interface TrackPlan {
  pieces: number;
  /** Obstacles per piece at the start and at the end. */
  density: readonly [number, number];
  bend: number;
  /** A short way has few bends, so their sides are dealt out evenly. */
  allSides?: boolean;
}
export const PLANS = {
  /** Half the way of `easy`. */
  simple: { pieces: 125, density: [0.32, 0.48], bend: 0.8, allSides: true },
  easy: { pieces: 250, density: [0.32, 0.48], bend: 0.8 },
  tricky: { pieces: 310, density: [0.44, 0.64], bend: 1 },
} as const satisfies Record<string, TrackPlan>;

export function createTrack(rng: Rng, plan: TrackPlan): Track {
  const count = plan.pieces;
  const pieces: Piece[] = [];
  // Bends swell and fade; between them the tunnel winds a little.
  const bends: { from: number; long: number; x: number; y: number }[] = [];
  let sides: number[] = [];
  for (let at = 6; at < count - RUN_OUT; ) {
    const long = rng.int(7, 14);
    if (plan.allSides && !sides.length) sides = rng.shuffle([0, 1, 2, 3]);
    const angle = plan.allSides ? (sides.pop()! + rng.range(-0.5, 0.5)) * (Math.PI / 2) : rng.range(0, Math.PI * 2);
    const hard = rng.range(0.45, 1) * plan.bend;
    bends.push({ from: at, long, x: Math.cos(angle) * hard, y: Math.sin(angle) * hard * 0.8 });
    at += long + rng.int(1, 6);
  }
  const [wx, wy] = [rng.range(0, 6), rng.range(0, 6)];
  for (let i = 0; i < count; i++) {
    const bend = bends.find((b) => i >= b.from && i < b.from + b.long);
    const swell = bend ? Math.sin(((i - bend.from + 0.5) / bend.long) * Math.PI) : 0;
    pieces.push({ section: sectionAt(i / count), bendX: (bend?.x ?? 0) * swell + Math.sin(i * 0.31 + wx) * 0.12, bendY: (bend?.y ?? 0) * swell + Math.sin(i * 0.23 + wy) * 0.1 });
  }
  // The free line wanders slowly from side to side, often through the middle.
  const line: Track['line'] = [];
  let goal = { x: 0, y: 0 };
  let here = { x: 0, y: 0 };
  for (let i = 0; i < count; i++) {
    if (i >= RUN_UP && i % 9 === 0) {
      const angle = rng.range(0, Math.PI * 2);
      const far = rng.range(0.15, 0.6);
      goal = { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    }
    if (i >= count - RUN_OUT) goal = { x: 0, y: 0 };
    here = { x: here.x + (goal.x - here.x) * 0.24, y: here.y + (goal.y - here.y) * 0.24 };
    line.push(here);
  }
  const obstacles: Obstacle[] = [];
  let busy = 0;
  let bag: Hazard[] = [];
  for (let i = RUN_UP; i < count - RUN_OUT; i++) {
    const share = i / count;
    if (i < busy || !rng.chance(plan.density[0] + (plan.density[1] - plan.density[0]) * share)) continue;
    // Drawn from a bag, so every track has some of everything.
    if (!bag.length) bag = rng.shuffle(BAG);
    const kind = bag.at(-1)!;
    const spot = place(rng, kind, i, line);
    if (!spot) continue;
    bag.pop();
    obstacles.push({ kind, z: i * PIECE, ...spot, variant: rng.int(0, 5) });
    // Whoever reacts to one of them needs a moment before the next.
    busy = i + (kind === 'polyp' ? 2 : 1);
  }
  return { length: count * PIECE, pieces, obstacles, line };
}

/** A place across the tunnel that leaves the free line alone. Polyps grow at the wall, puddles lie on it, clouds float on the line itself. */
function place(rng: Rng, kind: Hazard, i: number, line: Track['line']): { x: number; y: number; size: number } | null {
  if (kind === 'cloud') return { ...line[i]!, size: 0.3 };
  for (let attempt = 0; attempt < 8; attempt++) {
    const angle = rng.range(0, Math.PI * 2);
    const size = kind === 'polyp' ? rng.range(0.2, 0.42) : kind === 'puddle' ? rng.range(0.26, 0.38) : rng.range(0.14, 0.2);
    const far = kind === 'polyp' ? rng.range(0.14, 0.86) : kind === 'puddle' ? rng.range(0.4, 0.8) : rng.range(0, 0.6);
    const at = { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
    // The line moves on while one passes, so its neighbours count as well.
    if ([i - 1, i, i + 1].every((k) => { const p = line[k] ?? line[i]!; return Math.hypot(p.x - at.x, p.y - at.y) > size + BALL + GAP; })) return { ...at, size };
  }
  return null;
}
