import type { FineKind, Stuff, ToolId } from './content';
import type { Point } from './geometry';
import { Rng } from './rng';

/** Fine work on one magnified tooth. All positions are relative to the centre of the loupe. */
export const LOUPE: Point = { x: 0, y: 490 };
export const LOUPE_RADIUS = 325;
export const CELL = 20;
export const COLS = 29;
export const ROWS = 23;
const HALF_W = (COLS * CELL) / 2;
const HALF_H = (ROWS * CELL) / 2;
/** Half the size of a magnified tooth. */
export const TOOTH_W = 170;
export const TOOTH_H = 230;

/** 1 on the edge of the magnified tooth, less inside. */
export const toothEdge = (x: number, y: number): number => Math.abs(x / TOOTH_W) ** 3.2 + Math.abs(y / TOOTH_H) ** 3.2;

/** The places that can be magnified. */
export type Shape = 'tooth' | 'stump' | 'socket' | 'gap' | 'gum' | 'tongue' | 'lips';
const SHAPES: Partial<Record<Stuff, Shape>> = { gumline: 'gum', stump: 'stump', socket: 'socket', crumbs: 'gap', fur: 'tongue', suds: 'tongue', flakes: 'lips', balm: 'lips' };
export const shapeOf = (stuff: Stuff): Shape => SHAPES[stuff] ?? 'tooth';
/** Half the width of the gap between two teeth. */
export const GAP = 36;
/** Where a broken tooth ends, seen from its middle towards the biting edge. */
export const jag = (x: number): number => 20 + Math.sin(x * 0.045) * 34 + Math.sin(x * 0.021 + 1) * 18;
/** The rim of the gum over the tooth, seen from the middle towards the gum. */
export const gumRim = (x: number): number => 118 + 46 * Math.cos((x / 170) * Math.PI) * -1 + 20;
export const TONGUE_W = 196;
export const LIP_W = 272;
/** Upper edge of the upper lip, the line between them, and the lower edge; `t` runs from -1 to 1. */
export const lipEdges = (t: number): readonly [top: number, line: number, bottom: number] => {
  const arch = Math.max(0, 1 - t * t) ** 0.62;
  return [-118 * arch + 30 * Math.exp(-((t * 5.5) ** 2)), 6 * Math.cos(t * 3), 138 * arch];
};
/** `f` is 1 for upper teeth, whose gum is at the top. */
export function inShape(shape: Shape, f: 1 | -1, x: number, y: number): boolean {
  switch (shape) {
    case 'tooth': return toothEdge(x, y) < 1;
    case 'stump': return toothEdge(x, y) < 1 && y * f < jag(x);
    case 'socket': return (x / 138) ** 2 + ((y * f + 70) / 104) ** 2 < 1;
    case 'gap': return Math.abs(x) < GAP && Math.abs(y) < 215;
    case 'gum': return Math.abs(x) < 262 && Math.abs(-y * f - gumRim(x)) < 34;
    case 'tongue': return y < 70 ? Math.abs(x) < TONGUE_W && y > -226 + 34 * Math.abs(Math.sin(x / 41)) : (x / TONGUE_W) ** 2 + ((y - 70) / 156) ** 2 < 1;
    case 'lips': {
      if (Math.abs(x) >= LIP_W) return false;
      const [top, line, bottom] = lipEdges(x / LIP_W);
      return (y > top + 4 && y < line - 5) || (y > line + 5 && y < bottom - 4);
    }
  }
}
export const cellAt = (x: number, y: number): number => {
  const [c, r] = [Math.floor((x + HALF_W) / CELL), Math.floor((y + HALF_H) / CELL)];
  return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c;
};
export const cellCentre = (i: number): Point => ({ x: ((i % COLS) + 0.5) * CELL - HALF_W, y: (Math.floor(i / COLS) + 0.5) * CELL - HALF_H });

export interface Critter extends Point {
  /** 1 healthy, 0 gone. */
  life: number;
  /** Useful bacteria must not be hit. */
  good: boolean;
  gone: boolean;
}

export interface Fine {
  kind: FineKind;
  stuff: Stuff;
  shape: Shape;
  /** 1 for upper teeth, whose gum is at the top. */
  up: 1 | -1;
  /** Work per second and cell, so that it takes as long as it should. */
  rate: number;
  /** Working time of somebody who does it well. */
  seconds: number;
  /** The tricky level: smaller tip, nothing may be left over. */
  hard: boolean;
  /** Tip radius before it grows. */
  size: number;
  /** Work left per cell, 0..1. */
  dirt: number[];
  /** Cells that belonged to the job from the start. */
  job: boolean[];
  /** The same as a list. */
  cells: number[];
  /** The tip has been where the work is; before that nothing counts as a slip. */
  begun: boolean;
  /** Paste put on top of a full cell. */
  over: number[];
  total: number;
  critters: Critter[];
  target: Point;
  /** Further places to find with the x-ray, and how many there were. */
  more: Point[];
  places: number;
  /** Seconds since it was opened first, and seconds with the tool pressed. */
  clock: number;
  worked: number;
  /** Seconds the tool was only held on instead of moved. */
  idle: number;
  heat: number;
  hot: boolean;
  /** How long the tip has been where it should not be, or on the x-ray target. */
  astray: number;
  held: number;
  pingIn: number;
  /** 0..1, how close the x-ray is. */
  near: number;
  slips: number;
  /** Where something went wrong, for a plaster. */
  marks: Point[];
  progress: number;
}

export type FineNote = 'slip' | 'spill' | 'friend' | 'hot' | 'cool' | 'caught' | 'ping' | 'found' | 'astray' | 'done';

/** So much longer than a good worker somebody needs before the tip starts to grow, so nobody gets stuck. */
export const PATIENCE = 1.9;
const SIZES: Record<FineKind, readonly [easy: number, tricky: number]> = { drill: [30, 23], fill: [34, 26], scrub: [54, 42], rinse: [58, 46], dry: [58, 46], cover: [48, 38], hunt: [38, 28], scan: [44, 30], steady: [54, 42] };
/** Seconds the x-ray has to rest on a place. */
const HOLD = 2.4;
/** Of the working time may be spent without moving before a star is gone. */
const LAZY = 0.9;
export const FINE_START = 0.45;

type Paced = { readonly worked: number; readonly seconds: number };
export const patient = (f: Paced): boolean => f.worked <= f.seconds * PATIENCE;
export const reachOf = (f: Paced & { readonly size: number }): number => f.size * (1 + Math.max(0, f.worked - f.seconds * PATIENCE) * 0.16);
/** Whoever only holds the tool on gets there too, but not with all stars. */
export const starsOf = (f: { readonly slips: number; readonly idle: number; readonly seconds: number }): 1 | 2 | 3 => (f.slips > 2 ? 1 : f.slips > 0 || f.idle > f.seconds * LAZY ? 2 : 3);

/** `f` is 1 for upper teeth, whose gum is at the top. The same seed always gives the same hole. */
export function createFine(kind: FineKind, tool: ToolId, seed: number, f: 1 | -1, hard: boolean, seconds = 16, stuff: Stuff = usual(kind, tool)): Fine {
  const rng = Rng.fromSeed(seed * 7919 + 17);
  const shape = shapeOf(stuff);
  const blobs: [x: number, y: number, r: number][] = [];
  const scatter = (n: number, wide: number, high: number, from: number, to: number): void => { for (let i = 0; i < n; i++) blobs.push([rng.range(-wide, wide), -high + ((i + 0.5) / n) * 2 * high + rng.range(-16, 16), rng.range(from, to)]); };
  if (stuff === 'hole' || stuff === 'dust') {
    const [x, y] = [rng.range(-45, 45), rng.range(-60, 70)];
    const turn = rng.range(0, 6.3);
    blobs.push([x, y, rng.range(56, 68)], [x + Math.cos(turn) * 62, y + Math.sin(turn) * 62, rng.range(36, 46)], [x - Math.cos(turn + 0.7) * 56, y - Math.sin(turn + 0.7) * 56, rng.range(28, 38)]);
    // The drill has thrown it far beyond the hole.
    if (stuff === 'dust') { for (const b of blobs) b[2] += 16; scatter(6, 115, 180, 22, 34); }
  } else if (stuff === 'tartar') {
    for (let i = 0; i < 6; i++) blobs.push([-130 + i * 52, -f * (165 - Math.abs(i - 2.5) * 12) + rng.range(-18, 18), rng.range(32, 48)]);
    for (let i = 0; i < 2; i++) blobs.push([rng.range(-90, 90), f * rng.range(-20, 120), rng.range(24, 34)]);
  } else if (stuff === 'carrot') scatter(8, 120, 185, 26, 42);
  else if (stuff === 'drops') scatter(10, 125, 200, 24, 38);
  else if (stuff === 'suds') scatter(9, 140, 190, 34, 52);
  else if (stuff === 'flakes') for (let i = 0; i < 14; i++) blobs.push([-235 + (i % 7) * 78 + rng.range(-14, 14), (i < 7 ? -48 : 62) + rng.range(-12, 12), rng.range(30, 44)]);
  else if (stuff === 'germs') for (let i = 0; i < 4; i++) blobs.push([rng.range(-110, 110), rng.range(-160, 160), rng.range(26, 40)]);
  const everywhere = blobs.length === 0 && stuff !== 'none';
  const job = Array.from({ length: COLS * ROWS }, (_, i) => {
    const p = cellCentre(i);
    return inShape(shape, f, p.x, p.y) && (everywhere || blobs.some(([x, y, r]) => Math.hypot(p.x - x, p.y - y) < r));
  });
  const dirt = job.map((own) => (own ? 1 : 0));
  const own = job.flatMap((yes, i) => (yes ? [i] : []));
  const critters: Critter[] = [];
  if (kind === 'drill') for (let i = 0; i < 3; i++) critters.push({ ...cellCentre(rng.pick(own)), life: 1, good: false, gone: false });
  if (kind === 'hunt') {
    const bad = hard ? 7 : 5;
    const spots = rng.shuffle(Array.from({ length: 12 }, (_, i): Point => ({ x: ((i % 3) - 1) * 88, y: (Math.floor(i / 3) - 1.5) * 96 })));
    for (let i = 0; i < bad + 2; i++) critters.push({ x: spots[i]!.x + rng.range(-16, 16), y: spots[i]!.y + rng.range(-16, 16), life: 1, good: i >= bad, gone: false });
  }
  // Inflamed spots sit along both root canals and in the pulp.
  const spots = rng.shuffle([[-58, 170], [58, 170], [-56, 70], [56, 70], [0, -40], [-70, -110], [70, -110]].map(([x, y]): Point => ({ x: x! + rng.range(-16, 16), y: -f * (y! + rng.range(-20, 20)) })));
  const target = kind === 'steady' ? { x: rng.range(-70, 70), y: -f * rng.range(150, 220) } : spots[0]!;
  const more = kind === 'scan' ? spots.slice(1, hard ? 4 : 3) : [];
  const size = SIZES[kind][hard ? 1 : 0] * (tool === 'scraper' ? 0.74 : 1);
  // As many cells as lie under the tip on the way, so every place takes its time however big it is.
  const under = Math.min(own.length, ((Math.PI * size * size) / (CELL * CELL)) * 0.62);
  const rate = own.length ? (own.length / Math.max(1, under) / seconds) * TEMPO[kind] : 1;
  return {
    kind, stuff, shape, up: f, rate, seconds, hard, size, dirt, job, cells: own, over: dirt.map(() => 0),
    total: own.length, critters, target, more, places: more.length + 1, begun: false,
    clock: 0, worked: 0, idle: 0, heat: 0, hot: false, astray: 0, held: 0, pingIn: 0, near: 0, slips: 0, marks: [], progress: 0,
  };
}

/** What a tool works on if nothing else is said. */
const usual = (kind: FineKind, tool: ToolId): Stuff => ({ drill: 'hole', fill: 'hole', scrub: tool === 'scraper' ? 'tartar' : 'foam', rinse: 'dust', dry: 'drops', cover: 'paste', hunt: 'germs', scan: 'none', steady: 'none' } as const)[kind];
/** Found by trying: how much of the time is lost on the way, with pauses and at the edges. */
const TEMPO: Record<FineKind, number> = { drill: 1.35, fill: 1.35, scrub: 1.5, rinse: 2.3, dry: 2.6, cover: 1.6, hunt: 2, scan: 1, steady: 1 };

/** The circle to stay in while injecting wanders slowly. */
export const steadyAt = (f: { readonly target: Point; readonly clock: number; readonly hard: boolean }): Point => {
  const swing = f.hard ? 1 : 0.8;
  return { x: f.target.x * 0.5 + Math.sin(f.clock * 0.9) * 78 * swing, y: f.target.y * 0.7 + Math.sin(f.clock * 1.37 + 1) * 46 * swing };
};

type ReadonlyFine = { readonly [K in keyof Fine]: Fine[K] extends (infer T)[] ? readonly Readonly<T>[] : Readonly<Fine[K]> };

/** Where to go next: the closest rest, germ or target. */
export function aimOf(f: ReadonlyFine, from: Point): Point {
  if (f.kind === 'scan') return f.target;
  if (f.kind === 'steady') return steadyAt(f);
  const far = (p: Point): number => Math.hypot(p.x - from.x, p.y - from.y);
  const germs = f.kind === 'hunt' ? f.critters.filter((c) => !c.good && !c.gone) : [];
  let best: Point | null = null;
  let least = Infinity;
  const look = (p: Point): void => { const d = far(p); if (d < least) [best, least] = [p, d]; };
  if (germs.length) for (const c of germs) look(c);
  else for (const i of f.cells) if (f.dirt[i]! > 0) look(cellCentre(i));
  return best ?? { x: 0, y: 0 };
}

const towards = (c: Point, x: number, y: number, step: number): void => {
  const gap = Math.hypot(x - c.x, y - c.y);
  const k = gap <= step ? 1 : step / gap;
  c.x += (x - c.x) * k;
  c.y += (y - c.y) * k;
};

function slip(f: Fine, at: Point, note: FineNote, notes: FineNote[]): void {
  notes.push(note);
  // Help is not a mistake.
  if (!patient(f)) return;
  f.slips++;
  f.marks.push({ x: at.x, y: at.y });
  if (f.marks.length > 6) f.marks.shift();
}

/** Whether there is something to do right here. */
export function fineHit(f: Fine, p: Point): boolean {
  const reach = reachOf(f);
  const near = (q: Point, far: number): boolean => Math.hypot(q.x - p.x, q.y - p.y) < far;
  if (f.kind === 'scan') return near(f.target, reach);
  if (f.kind === 'steady') return near(steadyAt(f), reach);
  if (f.kind === 'hunt' && f.critters.some((c) => !c.good && !c.gone && near(c, reach + 8))) return true;
  return f.cells.some((i) => f.dirt[i]! > 0 && near(cellCentre(i), reach));
}

/**
 * One simulation step. `tip` is null while the tool is lifted, `speed` its speed, `pace` the effect of rubbing,
 * `gain` makes everything faster with help or slower on wet teeth.
 */
export function workFine(f: Fine, tip: Point | null, speed: number, pace: number, dt: number, gain = 1): FineNote[] {
  const notes: FineNote[] = [];
  f.clock += dt;
  if (tip) f.worked += dt;
  if (tip && speed < 12 && f.kind !== 'steady' && f.kind !== 'hunt') f.idle += dt;
  const reach = reachOf(f);

  if (f.kind === 'drill') {
    if (tip && !f.hot) f.heat = Math.min(1, f.heat + dt / (f.hard ? 4.5 : 6));
    else f.heat = Math.max(0, f.heat - dt / (f.hot ? 1.5 : 1));
    if (!f.hot && f.heat >= 1) {
      f.hot = true;
      notes.push('hot');
    } else if (f.hot && f.heat < 0.2) {
      f.hot = false;
      notes.push('cool');
    }
  }
  if (f.kind === 'scan') return scan(f, tip, speed, reach, dt * gain, notes);
  if (f.kind === 'steady') return steady(f, tip, reach, dt * gain, notes);

  let left = 0;
  const rate = f.rate * (f.kind === 'scrub' ? pace : 1) * dt * gain;
  for (const i of f.cells) {
    if (f.dirt[i] === 0) continue;
    if (tip && !f.hot) {
      const c = cellCentre(i);
      if (Math.hypot(c.x - tip.x, c.y - tip.y) <= reach) f.dirt[i] = Math.max(0, f.dirt[i]! - rate);
    }
    left += f.dirt[i]!;
  }
  if (f.kind === 'drill' || f.kind === 'fill') precise(f, tip, dt, notes);
  if (f.kind === 'drill') flee(f, tip, left, dt, notes);
  if (f.kind === 'hunt') hunt(f, tip, speed, reach, dt * gain, notes);

  const bad = f.critters.filter((c) => !c.good);
  const germs = f.kind === 'hunt' ? bad.reduce((sum, c) => sum + (c.gone ? 0 : 0.4 + c.life * 0.6), 0) / bad.length : 0;
  const rest = f.total ? left / f.total : 0;
  f.progress = Math.max(f.progress, Math.min(0.99, 1 - (f.kind === 'hunt' ? germs * 0.7 + rest * 0.3 : rest)));
  // Whatever has to be covered has to be covered up to the edge.
  if (rest > (f.hard ? 0.004 : f.kind === 'cover' ? 0.012 : 0.03) || germs > 0) return notes;
  f.dirt.fill(0);
  f.progress = 1;
  notes.push('done');
  return notes;
}

/** Drill and paste belong into the hole and nowhere else. */
function precise(f: Fine, tip: Point | null, dt: number, notes: FineNote[]): void {
  if (!tip || f.hot) {
    f.astray = 0;
    return;
  }
  const cell = cellAt(tip.x, tip.y);
  // The rim of the hole is still fine.
  const close = [-1, 0, 1].some((x) => [-1, 0, 1].some((y) => f.job[cellAt(tip.x + x * CELL, tip.y + y * CELL)]));
  f.begun ||= close;
  f.astray = close || !f.begun ? 0 : f.astray + dt;
  if (f.astray > 0.4) {
    f.astray = -0.8;
    slip(f, tip, 'slip', notes);
  }
  if (f.kind !== 'fill' || cell < 0 || !f.job[cell] || f.dirt[cell]! > 0) return;
  f.over[cell] = f.over[cell]! + dt * Math.min(1.1, f.rate * 0.42);
  if (f.over[cell]! < 1) return;
  // One mess per place is enough.
  f.over[cell] = -Infinity;
  slip(f, tip, 'spill', notes);
}

/** Germs in the hole keep away from the drill and leave one by one as the rot gets less. */
function flee(f: Fine, tip: Point | null, left: number, dt: number, notes: FineNote[]): void {
  f.critters.forEach((c, k) => {
    if (c.gone) return;
    if (left <= f.total * (0.08 + k * 0.2)) {
      c.gone = true;
      return void notes.push('caught');
    }
    const danger = tip && !f.hot ? Math.hypot(tip.x - c.x, tip.y - c.y) < 100 : false;
    const here = f.dirt[cellAt(c.x, c.y)] ?? 0;
    if (!danger && here > 0) return;
    let best = -Infinity;
    let goal = c as Point;
    f.cells.forEach((i) => {
      if (f.dirt[i]! <= 0) return;
      const p = cellCentre(i);
      const others = f.critters.reduce((sum, o) => sum + (o === c || o.gone ? 0 : Math.min(60, Math.hypot(o.x - p.x, o.y - p.y))), 0);
      const score = (tip ? Math.hypot(tip.x - p.x, tip.y - p.y) : 0) + others * 0.5 - Math.hypot(c.x - p.x, c.y - p.y) * 0.3;
      if (score > best) [best, goal] = [score, p];
    });
    towards(c, goal.x, goal.y, dt * 210);
  });
}

/** A calm beam freezes a germ until it is gone; a hasty one scares them all. */
function hunt(f: Fine, tip: Point | null, speed: number, reach: number, dt: number, notes: FineNote[]): void {
  let friend = false;
  f.critters.forEach((c, k) => {
    if (c.gone) return;
    const gap = tip ? Math.hypot(tip.x - c.x, tip.y - c.y) : Infinity;
    const lit = gap < reach + 8;
    if (lit && c.good) friend = true;
    if (lit && !c.good) {
      c.life -= dt / (f.hard ? 1.3 : 1.2);
      if (c.life > 0) return;
      c.gone = true;
      return void notes.push('caught');
    }
    if (!c.good) c.life = Math.min(1, c.life + dt / 4);
    const angle = Math.sin(f.clock * 0.5 + k * 2.1) * 3 + k;
    let [vx, vy] = [Math.cos(angle) * 26, Math.sin(angle) * 26];
    if (tip && speed > 420 && gap < reach + 80 && gap > 0) [vx, vy] = [((c.x - tip.x) / gap) * 200, ((c.y - tip.y) / gap) * 200];
    const [x, y] = [c.x + vx * dt, c.y + vy * dt];
    if (toothEdge(x * 1.16, y * 1.12) < 1) [c.x, c.y] = [x, y];
    else towards(c, 0, 0, dt * 30);
  });
  f.astray = friend ? f.astray + dt : Math.min(0, f.astray + dt);
  if (f.astray < 0.55 || !tip) return;
  f.astray = -1.4;
  slip(f, tip, 'friend', notes);
}

function scan(f: Fine, tip: Point | null, speed: number, reach: number, dt: number, notes: FineNote[]): FineNote[] {
  const gap = tip ? Math.hypot(tip.x - f.target.x, tip.y - f.target.y) : Infinity;
  f.near = tip ? Math.max(0, 1 - gap / 420) : 0;
  f.pingIn -= dt;
  if (tip && f.pingIn <= 0) {
    f.pingIn = 0.12 + (1 - f.near) * 0.75;
    notes.push('ping');
  }
  const found = gap < reach && speed < 260;
  f.held = Math.max(0, Math.min(HOLD, f.held + (found ? dt : -dt * 0.7)));
  f.progress = Math.min(0.99, (f.places - 1 - f.more.length + f.held / HOLD) / f.places);
  if (f.held < HOLD) return notes;
  const next = f.more.pop();
  if (next) {
    f.marks.push(f.target);
    f.target = next;
    f.held = 0;
    notes.push('found');
    return notes;
  }
  f.progress = 1;
  notes.push('done');
  return notes;
}

function steady(f: Fine, tip: Point | null, reach: number, dt: number, notes: FineNote[]): FineNote[] {
  const goal = steadyAt(f);
  const gap = tip ? Math.hypot(tip.x - goal.x, tip.y - goal.y) : Infinity;
  if (gap < reach) {
    f.held += dt / (f.seconds * (f.hard ? 1.2 : 1));
    f.astray = 0;
  } else if (tip && f.held > 0) {
    f.astray += dt;
    if (f.astray > 0.5) {
      f.astray = -1.6;
      slip(f, tip, 'astray', notes);
    }
  }
  f.progress = Math.min(0.99, f.held);
  if (f.held < 1) return notes;
  f.progress = 1;
  notes.push('done');
  return notes;
}
