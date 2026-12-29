import { Rng } from './rng';
import { STEP } from './stepper';

/** The little games in the blood laboratory. They take turns after the visits. */
export const LAB_GAMES = ['count', 'stain', 'clump', 'safari', 'net', 'filter', 'swim'] as const;
export type LabGame = (typeof LAB_GAMES)[number];
type Level = 'easy' | 'tricky';
interface At { x: number; y: number }

/** The round dish under the microscope, in scene coordinates. */
export const DISH = { x: 0, y: 496, r: 300 } as const;
export const CELL = 36;

// --- counting and the safari -------------------------------------------------------------------------------------------

export type Sort = 'red' | 'white' | 'plate' | Form;
export const FORMS = ['target', 'drop', 'sickle', 'star', 'egg'] as const;
export type Form = (typeof FORMS)[number];
export interface Cell extends At {
  vx: number;
  vy: number;
  sort: Sort;
  /** Counted or photographed. */
  done: boolean;
}
export interface CountGame { kind: 'count'; cells: Cell[]; /** What is counted now. */ sort: 'white' | 'plate' }
export interface SafariGame { kind: 'safari'; cells: Cell[]; wanted: Form[]; /** Where the finder is, what it rests on and for how long. */ finder: At; on: number; rest: number }

// --- stain ------------------------------------------------------------------------------------------------------------

export const BOTTLES = { blue: { x: -430, y: 560 }, pink: { x: 430, y: 560 } } as const;
const BOTTLE_REACH = 130;
export interface StainGame { kind: 'stain'; blue: number; pink: number; /** Share of pink that is wanted. */ target: number; pouring: 'blue' | 'pink' | null; stage: 'mix' | 'swirl'; swirl: number; angle: number | null }
export const hueOf = (g: { readonly blue: number; readonly pink: number }): number => (g.blue + g.pink > 0 ? g.pink / (g.blue + g.pink) : 0);
export const HUE_EXACT = { easy: 0.095, tricky: 0.065 } as const;
/** So much has to be in the dish before a colour counts. */
const ENOUGH = 0.25;

// --- clump ------------------------------------------------------------------------------------------------------------

export const GROUPS = ['A', 'B', 'AB', '0'] as const;
export type Group = (typeof GROUPS)[number];
export const FIELDS = [{ x: -262, y: 430, r: 206 }, { x: 262, y: 430, r: 206 }] as const;
export const GROUP_TILES: readonly At[] = [-255, -85, 85, 255].map((x) => ({ x, y: 750 }));
export interface Guest extends At { hooked: boolean }
export interface ClumpGame { kind: 'clump'; group: Group; /** One dish with what is against A, one with what is against B. */ fields: { cells: Guest[]; tries: number; result: 'open' | 'clump' | 'clear' }[] }
/** Whether cells of a group stick together in a dish, 0 is against A, 1 against B. */
export const sticks = (group: Group, field: number): boolean => group.includes(field ? 'B' : 'A');
/** Slipping off so often is proof enough. */
export const TRIES = 3;

// --- net --------------------------------------------------------------------------------------------------------------

export const NET = { cols: 8, rows: 6, size: 100, x: -350, y: 246 } as const;
export interface NetGame { kind: 'net'; /** Colours, row by row from the top. */ grid: number[]; colors: number }
export const spotOf = (i: number): At => ({ x: NET.x + (i % NET.cols) * NET.size, y: NET.y + Math.floor(i / NET.cols) * NET.size });
export const FEWEST = 3;
/** Everything of the same colour that hangs together. */
export function bunch(grid: readonly number[], from: number): number[] {
  const found = [from];
  for (let n = 0; n < found.length; n++) {
    const i = found[n]!;
    const col = i % NET.cols;
    for (const j of [col > 0 ? i - 1 : -1, col < NET.cols - 1 ? i + 1 : -1, i - NET.cols, i + NET.cols]) if (j >= 0 && j < grid.length && grid[j] === grid[from] && !found.includes(j)) found.push(j);
  }
  return found;
}

// --- filter -----------------------------------------------------------------------------------------------------------

/** Holes that hold everything back, that sort, and that let everything through. */
export const HOLES = ['tiny', 'right', 'huge'] as const;
export type Hole = (typeof HOLES)[number];
export const FILTER_TILES: readonly At[] = [-210, 0, 210].map((x) => ({ x, y: 740 }));
/** The wheel of the pump, and the line where the filter lies. */
export const WHEEL = { x: 0, y: 740, r: 104 } as const;
export const MESH_Y = 420;
const PUMP_TURNS = 3;
const LUMP_TAPS = 2;
export interface FilterGame { kind: 'filter'; /** What lies on the tiles. */ order: Hole[]; stage: 'choose' | 'pump'; /** The one that was tried and failed, and when. */ wrong: Hole | null; tried: number; /** 0 to 1, how much waste is out. */ flow: number; angle: number | null; lumps: { x: number; at: number; left: number }[] }
/** The lump that blocks the way right now. */
export const blocking = (g: { readonly flow: number; readonly lumps: readonly { readonly x: number; readonly at: number; readonly left: number }[] }): number => g.lumps.findIndex((l) => l.left > 0 && g.flow >= l.at - 1e-9);

// --- swimmers ---------------------------------------------------------------------------------------------------------

/** One cup for the wanted colour, one for those that do not move, one for those with too much of something. */
export const CUPS: readonly At[] = [-330, 0, 330].map((x) => ({ x, y: 880 }));
export const SWIM_COLORS = 5;
export const TO_SORT = 12;
export interface Swimmer extends At { /** Where it is heading. */ a: number; pace: number; color: number; still: boolean; eyes: number; tails: number; /** A propeller is one more drive. */ prop: boolean; /** The cup it is in, or -1. */ cup: number }
export interface SwimGame { kind: 'swim'; wanted: number; swimmers: Swimmer[]; held: number }
const isOdd = (s: { readonly eyes: number; readonly tails: number; readonly prop: boolean }): boolean => s.eyes > 2 || s.tails + (s.prop ? 1 : 0) > 1;
/** Where one belongs, or -1 if it stays in the dish. Not moving comes first, then odd, then the colour. */
export const cupFor = (s: { readonly still: boolean; readonly eyes: number; readonly tails: number; readonly prop: boolean; readonly color: number }, wanted: number): number => (s.still ? 1 : isOdd(s) ? 2 : s.color === wanted ? 0 : -1);
export const cupAt = (p: At): number => (p.y < 800 ? -1 : CUPS.findIndex((c) => Math.abs(c.x - p.x) < 150));

// ----------------------------------------------------------------------------------------------------------------------

export type LabCommand = { type: 'start'; level: Level } | { type: 'touch'; x: number; y: number } | { type: 'lift' };
export type LabEvent =
  /** Counted, photographed, hooked or knotted. */
  | { type: 'hit'; at: At; n: number }
  | { type: 'miss'; at: At }
  | { type: 'poured'; what: 'blue' | 'pink' }
  | { type: 'right' }
  /** The colour is right, but there is hardly anything in the dish. */
  | { type: 'little' }
  /** An answer before both dishes have been tried. */
  | { type: 'early' }
  | { type: 'tested'; field: number; clump: boolean }
  | { type: 'shuffled' }
  /** This filter does not sort. */
  | { type: 'leaks'; hole: Hole }
  | { type: 'pumped' }
  | { type: 'caught'; at: At }
  /** Hops back into the dish: it belongs to `cup`, or to none. */
  | { type: 'wrongCup'; at: At; cup: number }
  | { type: 'round'; round: number }
  | { type: 'finished'; stars: number };
export interface LabState {
  rngState: number;
  time: number;
  level: Level;
  phase: 'ready' | 'play' | 'done';
  round: number;
  rounds: number;
  /** For the counter and the way to the end. */
  points: number;
  goal: number;
  slips: number;
  stars: number;
  finger: At | null;
  game: CountGame | SafariGame | StainGame | ClumpGame | NetGame | FilterGame | SwimGame;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyLabState = DeepReadonly<LabState>;
/** Where the finger should go, and whether it stays down. */
export interface LabHint extends At { hold: boolean }

/** Slips for three stars and for two. */
const LIMITS: Record<LabGame, Record<Level, readonly [number, number]>> = {
  count: { easy: [2, 6], tricky: [2, 5] }, safari: { easy: [1, 4], tricky: [1, 3] }, stain: { easy: [8, 16], tricky: [10, 18] }, clump: { easy: [0, 2], tricky: [0, 2] }, net: { easy: [3, 8], tricky: [3, 8] }, filter: { easy: [1, 3], tricky: [1, 3] }, swim: { easy: [2, 5], tricky: [2, 5] },
};
const REST = 0.45;
/** Before somebody is told that this one is quite ordinary. */
const ORDINARY = 1.2;
const PAUSE = 0.9;
const dist = (a: At, b: At): number => Math.hypot(a.x - b.x, a.y - b.y);

export class Lab {
  private readonly data: LabState;
  private readonly rng: Rng;
  private events: LabEvent[] = [];
  /** The next round begins, or it is over, at this time. */
  private nextAt = Infinity;

  constructor(seed: number, readonly kind: LabGame) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', round: 0, rounds: 1, points: 0, goal: 1, slips: 0, stars: 0, finger: null, game: { kind: 'net', grid: [], colors: 4 } };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyLabState { return this.data; }
  drainEvents(): LabEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // --- setting up -----------------------------------------------------------------------------------------------------

  /** Loose places in the dish that do not lie on top of each other. */
  private scatter(n: number, gap: number): At[] {
    const out: At[] = [];
    while (out.length < n) {
      let best: At = DISH;
      let far = -1;
      for (let i = 0; i < 14; i++) {
        const [a, r] = [this.rng.range(0, Math.PI * 2), Math.sqrt(this.rng.next()) * (DISH.r - CELL - 8)];
        const p = { x: DISH.x + Math.cos(a) * r, y: DISH.y + Math.sin(a) * r };
        const d = Math.min(Infinity, ...out.map((o) => dist(o, p)));
        if (d > far) { far = d; best = p; }
        if (d > gap) break;
      }
      out.push({ x: best.x, y: best.y });
    }
    return out;
  }
  private crowd(sorts: readonly Sort[]): Cell[] {
    return this.scatter(sorts.length, 78).map((p, i) => { const a = this.rng.range(0, Math.PI * 2); const v = this.rng.range(8, 20); return { ...p, vx: Math.cos(a) * v, vy: Math.sin(a) * v, sort: sorts[i]!, done: false }; });
  }

  private deal(): void {
    const s = this.data;
    const { rng } = this;
    const hard = s.level === 'tricky';
    switch (this.kind) {
      case 'count': {
        const [white, plate] = [rng.int(hard ? 5 : 3, hard ? 8 : 5), rng.int(hard ? 6 : 4, hard ? 9 : 6)];
        // Red ones are always the great majority.
        s.game = { kind: 'count', sort: 'white', cells: this.crowd(rng.shuffle([...Array.from({ length: hard ? 24 : 17 }, () => 'red' as const), ...Array.from({ length: white }, () => 'white' as const), ...Array.from({ length: plate }, () => 'plate' as const)])) };
        s.goal = white + plate;
        return;
      }
      case 'safari': {
        const wanted = rng.shuffle(FORMS).slice(0, hard ? 5 : 3);
        s.game = { kind: 'safari', wanted, finder: { x: DISH.x, y: DISH.y }, on: -1, rest: 0, cells: this.crowd(rng.shuffle([...Array.from({ length: hard ? 21 : 14 }, () => 'red' as const), ...wanted])) };
        s.goal = wanted.length;
        return;
      }
      case 'stain': {
        const last = s.game.kind === 'stain' ? s.game.target : 0.5;
        let target = last;
        while (Math.abs(target - last) < 0.17) target = rng.range(0.16, 0.84);
        s.game = { kind: 'stain', blue: 0, pink: 0, target, pouring: null, stage: 'mix', swirl: 0, angle: null };
        s.goal = s.rounds;
        return;
      }
      case 'clump': {
        const last = s.game.kind === 'clump' ? s.game.group : null;
        const group = rng.pick(GROUPS.filter((g) => g !== last));
        s.game = { kind: 'clump', group, fields: FIELDS.map((f) => ({ tries: 0, result: 'open' as const, cells: Array.from({ length: hard ? 7 : 5 }, (_, i) => { const a = (i / (hard ? 7 : 5)) * Math.PI * 2 + rng.range(-0.2, 0.2); const r = rng.range(96, 136); return { x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, hooked: false }; }) })) };
        s.goal = s.rounds;
        return;
      }
      case 'net': {
        const colors = hard ? 5 : 4;
        s.game = { kind: 'net', colors, grid: [] };
        s.goal = hard ? 60 : 44;
        return this.shake();
      }
      case 'filter':
        s.game = { kind: 'filter', order: rng.shuffle(HOLES), stage: 'choose', wrong: null, tried: -9, flow: 0, angle: null, lumps: (hard ? [0.25, 0.5, 0.78] : [0.35, 0.7]).map((at) => ({ x: rng.range(-260, 260), at, left: LUMP_TAPS })) };
        s.goal = s.rounds;
        return;
      case 'swim': {
        const wanted = rng.int(0, SWIM_COLORS - 1);
        const other = (): number => (wanted + rng.int(1, SWIM_COLORS - 1)) % SWIM_COLORS;
        // With `tricky` the colour alone is not enough.
        const any = (): number => (hard && rng.chance(0.4) ? wanted : other());
        const plain = { still: false, eyes: 2, tails: 1, prop: false };
        const odd = [{ eyes: 3 }, { tails: 2 }, { prop: true }, { eyes: 5 }];
        const kinds = [
          ...Array.from({ length: 5 }, () => ({ ...plain, color: wanted })),
          ...Array.from({ length: 3 }, () => ({ ...plain, still: true, color: any() })),
          ...odd.map((o) => ({ ...plain, ...o, color: any() })),
          ...Array.from({ length: hard ? 9 : 6 }, () => ({ ...plain, color: other() })),
        ];
        const places = this.scatter(kinds.length, 100);
        s.game = { kind: 'swim', wanted, held: -1, swimmers: rng.shuffle(kinds).map((k, i) => ({ ...k, ...places[i]!, a: rng.range(0, Math.PI * 2), pace: rng.range(22, hard ? 52 : 38), cup: -1 })) };
        s.goal = TO_SORT;
        return;
      }
    }
  }
  /** Mixes until there is a bunch to be found. */
  private shake(): void {
    const { game } = this.data;
    if (game.kind !== 'net') return;
    do game.grid = Array.from({ length: NET.cols * NET.rows }, () => this.rng.int(0, game.colors - 1)); while (!this.best(game.grid));
  }
  /** One place of the biggest bunch, or null. */
  private best(grid: readonly number[]): { at: number; n: number } | null {
    let out: { at: number; n: number } | null = null;
    const seen = new Set<number>();
    grid.forEach((_, i) => { if (seen.has(i)) return; const b = bunch(grid, i); for (const j of b) seen.add(j); if (b.length >= FEWEST && b.length > (out?.n ?? 0)) out = { at: i, n: b.length }; });
    return out;
  }

  // --- playing --------------------------------------------------------------------------------------------------------

  dispatch(command: LabCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      s.rounds = this.kind === 'stain' ? (s.level === 'easy' ? 3 : 4) : this.kind === 'clump' ? (s.level === 'easy' ? 2 : 3) : this.kind === 'filter' ? 2 : 1;
      s.phase = 'play';
      return this.deal();
    }
    if (command.type === 'lift') {
      const last = s.finger;
      s.finger = null;
      if (s.game.kind === 'swim' && last) this.drop(s.game, last);
      if (s.game.kind === 'filter') s.game.angle = null;
      if (s.game.kind === 'stain') this.settle(s.game);
      if (s.game.kind === 'safari') Object.assign(s.game, { on: -1, rest: 0 });
      return;
    }
    const { x, y } = command;
    if (!Number.isFinite(x) || !Number.isFinite(y) || s.phase !== 'play') return;
    const fresh = s.finger === null;
    s.finger = { x, y };
    if (this.nextAt < Infinity) return;
    const { game } = s;
    switch (game.kind) {
      case 'count': return fresh ? this.pickCell(game, s.finger) : undefined;
      case 'safari': game.finder = { x: Math.max(DISH.x - DISH.r, Math.min(DISH.x + DISH.r, x)), y: Math.max(DISH.y - DISH.r, Math.min(DISH.y + DISH.r, y)) }; return;
      case 'stain': return this.stir(game, s.finger, fresh);
      case 'clump': return this.hook(game, s.finger, fresh);
      case 'net': return fresh ? this.knot(game, s.finger) : undefined;
      case 'filter': return this.pump(game, s.finger, fresh);
      case 'swim': return this.fish(game, s.finger, fresh);
    }
  }

  private hit(at: At, n = 1): void { this.events.push({ type: 'hit', at: { x: at.x, y: at.y }, n }); }
  private miss(at: At): void {
    this.data.slips++;
    this.events.push({ type: 'miss', at: { x: at.x, y: at.y } });
  }
  /** This round is done; a moment to look at it, then the next one. */
  private roundDone(): void { this.nextAt = this.data.time + PAUSE; }

  private pickCell(game: CountGame, p: At): void {
    const s = this.data;
    const near = game.cells.filter((c) => !c.done).map((c) => ({ c, d: dist(c, p) })).sort((a, b) => a.d - b.d);
    // Whoever aims at the right sort gets it, even if a red one lies closer to the finger.
    const right = near.find(({ c, d }) => c.sort === game.sort && d < CELL + 24);
    if (right) {
      right.c.done = true;
      s.points++;
      this.hit(right.c);
      if (game.cells.some((c) => c.sort === game.sort && !c.done)) return;
      if (game.sort === 'plate') return this.roundDone();
      game.sort = 'plate';
      return void this.events.push({ type: 'round', round: 1 });
    }
    const wrong = near.find(({ d }) => d < CELL + 6);
    if (wrong) this.miss(wrong.c);
  }

  private stir(game: StainGame, p: At, fresh: boolean): void {
    if (game.stage === 'mix') {
      const what = dist(p, BOTTLES.blue) < BOTTLE_REACH ? 'blue' : dist(p, BOTTLES.pink) < BOTTLE_REACH ? 'pink' : null;
      if (what && what !== game.pouring) { this.data.slips++; this.events.push({ type: 'poured', what }); }
      game.pouring = what;
      return;
    }
    const angle = Math.atan2(p.y - DISH.y, p.x - DISH.x);
    if (game.angle !== null && !fresh && dist(p, DISH) > 24) {
      const by = Math.abs(Math.atan2(Math.sin(angle - game.angle), Math.cos(angle - game.angle)));
      game.swirl = Math.min(1, game.swirl + Math.min(by, 0.6) / (Math.PI * 3));
      if (game.swirl === 1) { this.data.points++; this.hit(DISH); this.roundDone(); }
    }
    game.angle = angle;
  }
  /** The finger is gone: is it the right colour? */
  private settle(game: StainGame): void {
    game.pouring = null;
    game.angle = null;
    if (game.stage !== 'mix' || !(game.blue + game.pink > 0) || Math.abs(hueOf(game) - game.target) > HUE_EXACT[this.data.level]) return;
    if (game.blue + game.pink < ENOUGH) return void this.events.push({ type: 'little' });
    game.stage = 'swirl';
    this.events.push({ type: 'right' });
  }

  private hook(game: ClumpGame, p: At, fresh: boolean): void {
    const s = this.data;
    for (const [f, field] of game.fields.entries()) {
      if (field.result !== 'open') continue;
      const cell = field.cells.find((c) => !c.hooked && dist(c, p) < CELL + 20);
      if (!cell) continue;
      if (sticks(game.group, f)) {
        // The first one waits for a second to hold on to.
        cell.hooked = true;
        this.hit(cell);
        if (field.cells.some((c) => !c.hooked)) return;
        field.result = 'clump';
      } else {
        if (!fresh) return;
        field.tries++;
        this.events.push({ type: 'miss', at: { x: cell.x, y: cell.y } });
        if (field.tries < TRIES) return;
        field.result = 'clear';
      }
      return void this.events.push({ type: 'tested', field: f, clump: field.result === 'clump' });
    }
    if (!fresh) return;
    const i = GROUP_TILES.findIndex((t) => Math.abs(t.x - p.x) < 78 && Math.abs(t.y - p.y) < 72);
    if (i < 0) return;
    if (game.fields.some((f) => f.result === 'open')) return void this.events.push({ type: 'early' });
    if (GROUPS[i] !== game.group) return this.miss(GROUP_TILES[i]!);
    s.points++;
    this.hit(GROUP_TILES[i]!);
    this.roundDone();
  }

  private knot(game: NetGame, p: At): void {
    const s = this.data;
    const [col, row] = [Math.round((p.x - NET.x) / NET.size), Math.round((p.y - NET.y) / NET.size)];
    if (col < 0 || row < 0 || col >= NET.cols || row >= NET.rows) return;
    const i = row * NET.cols + col;
    const group = bunch(game.grid, i);
    if (group.length < FEWEST) return this.miss(spotOf(i));
    s.points = Math.min(s.goal, s.points + group.length);
    this.hit(spotOf(i), group.length);
    // Everything above slides down, new ones come in from the top.
    for (let c = 0; c < NET.cols; c++) {
      const kept: number[] = [];
      for (let r = 0; r < NET.rows; r++) { const j = r * NET.cols + c; if (!group.includes(j)) kept.push(game.grid[j]!); }
      while (kept.length < NET.rows) kept.unshift(this.rng.int(0, game.colors - 1));
      kept.forEach((v, r) => { game.grid[r * NET.cols + c] = v; });
    }
    if (s.points >= s.goal) return this.roundDone();
    if (this.best(game.grid)) return;
    this.shake();
    this.events.push({ type: 'shuffled' });
  }

  private pump(game: FilterGame, p: At, fresh: boolean): void {
    if (game.stage === 'choose') {
      if (!fresh) return;
      const i = FILTER_TILES.findIndex((t) => Math.abs(t.x - p.x) < 95 && Math.abs(t.y - p.y) < 90);
      if (i < 0) return;
      const hole = game.order[i]!;
      if (hole === 'right') { game.stage = 'pump'; game.wrong = null; return void this.events.push({ type: 'right' }); }
      Object.assign(game, { wrong: hole, tried: this.data.time });
      this.data.slips++;
      return void this.events.push({ type: 'leaks', hole });
    }
    const stuck = blocking(game);
    if (stuck >= 0) {
      const lump = game.lumps[stuck]!;
      game.angle = null;
      if (!fresh || dist(p, { x: lump.x, y: MESH_Y }) > 90) return;
      lump.left--;
      // 0 as long as it still sits there
      return this.hit({ x: lump.x, y: MESH_Y }, lump.left > 0 ? 0 : 1);
    }
    const far = dist(p, WHEEL);
    const angle = far > 26 && far < 230 ? Math.atan2(p.y - WHEEL.y, p.x - WHEEL.x) : null;
    if (game.angle !== null && angle !== null && !fresh) {
      const by = Math.abs(Math.atan2(Math.sin(angle - game.angle), Math.cos(angle - game.angle)));
      const before = Math.floor(game.flow * 8);
      // It stops right at the next lump.
      const next = Math.min(1, ...game.lumps.filter((l) => l.left > 0).map((l) => l.at));
      game.flow = Math.min(next, game.flow + Math.min(by, 0.6) / (Math.PI * 2 * PUMP_TURNS));
      if (Math.floor(game.flow * 8) > before) this.events.push({ type: 'pumped' });
      if (game.flow === 1) { this.data.points++; this.hit({ x: 0, y: MESH_Y }, 3); this.roundDone(); }
    }
    game.angle = angle;
  }

  private fish(game: SwimGame, p: At, fresh: boolean): void {
    if (fresh) {
      const near = game.swimmers.map((s, i) => ({ s, i, d: dist(s, p) })).filter(({ s, d }) => s.cup < 0 && d < CELL + 30).sort((a, b) => a.d - b.d);
      // Whoever has to go somewhere is easier to catch than whoever may stay.
      const best = near.find(({ s, d }) => cupFor(s, game.wanted) >= 0 && d < near[0]!.d + 26) ?? near[0];
      if (!best) return;
      game.held = best.i;
      this.events.push({ type: 'caught', at: { x: best.s.x, y: best.s.y } });
    }
    const held = game.swimmers[game.held];
    if (held) Object.assign(held, { x: Math.max(-640, Math.min(640, p.x)), y: Math.max(170, Math.min(930, p.y)) });
  }
  /** Let go: into a cup, or back into the dish. */
  private drop(game: SwimGame, p: At): void {
    const s = this.data;
    const it = game.swimmers[game.held];
    game.held = -1;
    if (!it) return;
    const cup = cupAt(p);
    const right = cupFor(it, game.wanted);
    if (cup >= 0 && cup === right) {
      it.cup = cup;
      s.points++;
      this.hit(CUPS[cup]!);
      if (s.points === s.goal) this.roundDone();
      return;
    }
    // Back into the water
    const d = dist(it, DISH);
    const room = DISH.r - CELL - 14;
    if (d > room) Object.assign(it, { x: DISH.x + ((it.x - DISH.x) / d) * room, y: DISH.y + ((it.y - DISH.y) / d) * room });
    if (cup < 0) return;
    s.slips++;
    this.events.push({ type: 'wrongCup', at: { x: it.x, y: it.y }, cup: right });
  }
  private swim(game: SwimGame): void {
    game.swimmers.forEach((it, i) => {
      if (it.cup >= 0 || i === game.held) return;
      if (it.still) { it.y += Math.sin(this.data.time * 1.2 + i) * 0.02; return; }
      it.a += Math.sin(this.data.time * (0.7 + (i % 5) * 0.13) + i * 1.9) * STEP * 1.1;
      it.x += Math.cos(it.a) * it.pace * STEP;
      it.y += Math.sin(it.a) * it.pace * STEP;
      const d = dist(it, DISH);
      if (d < DISH.r - CELL - 8) return;
      // Turns round at the rim
      it.a = Math.atan2(DISH.y - it.y, DISH.x - it.x) + Math.sin(i) * 0.5;
      it.x += ((DISH.x - it.x) / d) * 1.5;
      it.y += ((DISH.y - it.y) / d) * 1.5;
    });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase !== 'play') return;
    const { game } = s;
    if (game.kind === 'count' || game.kind === 'safari') this.drift(game.cells);
    if (game.kind === 'swim') this.swim(game);
    if (this.nextAt === Infinity) {
      if (game.kind === 'stain' && game.pouring) {
        game[game.pouring] += STEP * 0.27;
        // The dish never runs over: what is too much runs off, and the colour stays.
        const all = game.blue + game.pink;
        if (all > 1) { game.blue /= all; game.pink /= all; }
      }
      if (game.kind === 'safari' && s.finger) this.watch(game);
      return;
    }
    if (s.time < this.nextAt) return;
    this.nextAt = Infinity;
    s.round++;
    if (s.round < s.rounds) { this.deal(); return void this.events.push({ type: 'round', round: s.round }); }
    s.phase = 'done';
    const [three, two] = LIMITS[this.kind][s.level];
    s.stars = s.slips <= three ? 3 : s.slips <= two ? 2 : 1;
    this.events.push({ type: 'finished', stars: s.stars });
  }

  private drift(cells: Cell[]): void {
    for (const c of cells) {
      c.x += c.vx * STEP;
      c.y += c.vy * STEP;
      const d = dist(c, DISH);
      if (d < DISH.r - CELL) continue;
      // Bounces off the rim
      const [nx, ny] = [(c.x - DISH.x) / d, (c.y - DISH.y) / d];
      const out = c.vx * nx + c.vy * ny;
      if (out > 0) { c.vx -= 2 * out * nx; c.vy -= 2 * out * ny; }
    }
  }

  private watch(game: SafariGame): void {
    const s = this.data;
    const near = game.cells.map((c, i) => ({ c, i, d: dist(c, game.finder) })).filter(({ c, d }) => !c.done && d < CELL + 16).sort((a, b) => a.d - b.d);
    const best = near.find(({ c }) => c.sort !== 'red') ?? near[0];
    const on = best?.i ?? -1;
    if (on !== game.on) Object.assign(game, { on, rest: 0 });
    if (!best) return;
    game.rest += STEP;
    if (best.c.sort === 'red') { if (game.rest > ORDINARY) { game.rest = -2; this.miss(best.c); } return; }
    if (game.rest < REST) return;
    best.c.done = true;
    s.points++;
    this.hit(best.c);
    Object.assign(game, { on: -1, rest: 0 });
    if (s.points === s.goal) this.roundDone();
  }

  // --- help -----------------------------------------------------------------------------------------------------------

  next(): LabHint | null {
    const s = this.data;
    const { game } = s;
    if (s.phase !== 'play' || this.nextAt < Infinity) return null;
    switch (game.kind) {
      case 'count': { const c = game.cells.find((e) => e.sort === game.sort && !e.done); return c ? { x: c.x, y: c.y, hold: false } : null; }
      case 'safari': { const c = game.cells.find((e) => e.sort !== 'red' && !e.done); return c ? { x: c.x, y: c.y, hold: true } : null; }
      case 'stain': {
        if (game.stage === 'swirl') { const a = (game.angle ?? -Math.PI / 2) + 0.4; return { x: DISH.x + Math.cos(a) * 150, y: DISH.y + Math.sin(a) * 150, hold: true }; }
        const off = game.target - hueOf(game);
        if (Math.abs(off) < HUE_EXACT[s.level] * 0.6 && game.blue + game.pink >= ENOUGH) return null;
        // First as much blue as will be needed, then pink until it is right.
        const cup = 0.7;
        const what = game.blue < (1 - game.target) * cup ? 'blue' : game.pink < game.target * cup ? 'pink' : off > 0 ? 'pink' : 'blue';
        return { ...BOTTLES[what], hold: true };
      }
      case 'clump': {
        for (const field of game.fields) if (field.result === 'open') { const c = field.cells.find((e) => !e.hooked)!; return { x: c.x, y: c.y, hold: false }; }
        return { ...GROUP_TILES[GROUPS.indexOf(game.group)]!, hold: false };
      }
      case 'filter': {
        if (game.stage === 'choose') return { ...FILTER_TILES[game.order.indexOf('right')]!, hold: false };
        const stuck = blocking(game);
        if (stuck >= 0) return { x: game.lumps[stuck]!.x, y: MESH_Y, hold: false };
        const a = (game.angle ?? -Math.PI / 2) + 0.4;
        return { x: WHEEL.x + Math.cos(a) * WHEEL.r, y: WHEEL.y + Math.sin(a) * WHEEL.r, hold: true };
      }
      case 'swim': {
        const held = game.swimmers[game.held];
        if (held) {
          const cup = cupFor(held, game.wanted);
          // Whoever may stay is let go; over the right cup as well.
          if (cup < 0 || (s.finger && cupAt(s.finger) === cup)) return null;
          return { ...CUPS[cup]!, hold: true };
        }
        const it = game.swimmers.find((e) => e.cup < 0 && cupFor(e, game.wanted) >= 0);
        return it ? { x: it.x, y: it.y, hold: true } : null;
      }
      case 'net': { const b = this.best(game.grid); return b ? { ...spotOf(b.at), hold: false } : null; }
    }
  }
}
