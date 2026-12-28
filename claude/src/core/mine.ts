import { Rng } from './rng';
import { STEP } from './stepper';

/** The booger mine: a little miner digs through a nose. All places are cells of a grid. */
export const COLS = 11;
export const ROWS = 7;
/** Where the mine cart stands. */
export const CART = { col: 5, row: ROWS - 1 } as const;
export const POCKETS = 4;
export const MINE_SECONDS = 62;
/** From the first "Ha…" to the storm. */
export const WARN_SECONDS = 2.8;
export const BLOW_SECONDS = 1.1;
export const FINALE_SECONDS = 2.6;
export type Cell = 'air' | 'snot' | 'crust' | 'hair';
/** Points for a green, a golden and a glittering one. */
export const VALUES = [1, 2, 3] as const;
const DIG: Record<Cell, number> = { air: 0, hair: 0, snot: 0.24, crust: 0.6 };
const WALK = 0.17;
/** Holding on is worth more than anything one could grab in that time. */
export const BONUS = 3;
/** Points for two and three stars. */
export const GOALS = { easy: [9, 30], tricky: [15, 38] } as const;

export interface Spot {
  col: number;
  row: number;
}
export type MineCommand = { type: 'start'; level: 'easy' | 'tricky' } | { type: 'go'; col: number; row: number } | { type: 'stop' };
export type MineEvent =
  | { type: 'dug'; at: Spot; cell: Cell }
  | { type: 'picked'; at: Spot; value: number }
  | { type: 'full' }
  | { type: 'unloaded'; count: number; points: number }
  | { type: 'warned' }
  | { type: 'sneezed'; safe: boolean; lost: number; bonus: number }
  | { type: 'grown'; at: Spot }
  | { type: 'finale' }
  | { type: 'finished'; stars: number };

export interface MineState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'dig' | 'finale' | 'done';
  since: number;
  cells: Cell[];
  /** Value of the booger in each cell, 0 for none. */
  boogers: number[];
  miner: { col: number; row: number; x: number; y: number; facing: 1 | -1; digging: number; bag: number[] };
  path: Spot[];
  points: number;
  sneeze: { at: number; state: 'calm' | 'warn' | 'blow' };
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyMineState = DeepReadonly<MineState>;

export const cellAt = (col: number, row: number): number => row * COLS + col;
const inside = (col: number, row: number): boolean => col >= 0 && row >= 0 && col < COLS && row < ROWS;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Quickest way, digging included; without the start. */
export function route(cells: readonly Cell[], from: Spot, to: Spot): Spot[] {
  const cost = new Array<number>(COLS * ROWS).fill(Infinity);
  const before = new Array<number>(COLS * ROWS).fill(-1);
  const open = new Set([cellAt(from.col, from.row)]);
  cost[cellAt(from.col, from.row)] = 0;
  while (open.size) {
    const here = [...open].reduce((a, b) => (cost[b]! < cost[a]! ? b : a));
    open.delete(here);
    const [col, row] = [here % COLS, Math.floor(here / COLS)];
    for (const [dx, dy] of AROUND) {
      if (!inside(col + dx, row + dy)) continue;
      const next = cellAt(col + dx, row + dy);
      const price = cost[here]! + WALK + DIG[cells[next]!];
      if (price >= cost[next]! - 1e-9) continue;
      cost[next] = price;
      before[next] = here;
      open.add(next);
    }
  }
  const way: Spot[] = [];
  for (let i = cellAt(to.col, to.row); i !== cellAt(from.col, from.row) && i >= 0; i = before[i]!) way.unshift({ col: i % COLS, row: Math.floor(i / COLS) });
  return way;
}

export class Mine {
  private readonly data: MineState;
  private readonly rng: Rng;
  private events: MineEvent[] = [];
  private toldFull = -9;

  constructor(seed: number) {
    this.data = {
      rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, cells: [], boogers: [], path: [], points: 0, stars: 0,
      miner: { col: CART.col, row: CART.row, x: CART.col, y: CART.row, facing: 1, digging: 0, bag: [] }, sneeze: { at: 0, state: 'calm' },
    };
    this.rng = new Rng(this.data);
    this.fill();
  }

  get state(): ReadonlyMineState {
    return this.data;
  }

  drainEvents(): MineEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(event: MineEvent): void {
    this.events.push(event);
  }

  private fill(): void {
    const s = this.data;
    s.cells = Array.from({ length: COLS * ROWS }, () => (this.rng.chance(0.22) ? 'crust' : 'snot') as Cell);
    s.boogers = s.cells.map(() => 0);
    // Hairs to hold on to, one in every third of the nose, never far from anywhere
    for (const [from, to] of [[0, 2], [4, 6], [8, 10]] as const) for (const [top, bottom] of [[0, 2], [3, 5]] as const) s.cells[cellAt(this.rng.int(from, to), this.rng.int(top, bottom))] = 'hair';
    for (let dx = -1; dx <= 1; dx++) s.cells[cellAt(CART.col + dx, CART.row)] = 'air';
    for (let i = 0; i < 13; i++) this.grow(false);
  }

  /** A new booger somewhere away from the cart. */
  private grow(tell = true): void {
    const s = this.data;
    const free = s.cells.flatMap((cell, i) => (cell !== 'hair' && !s.boogers[i] && Math.abs((i % COLS) - CART.col) + CART.row - Math.floor(i / COLS) > 1 && i !== cellAt(s.miner.col, s.miner.row) ? [i] : []));
    if (!free.length) return;
    const i = this.rng.pick(free);
    const roll = this.rng.next();
    s.boogers[i] = roll < 0.56 ? 1 : roll < 0.87 ? 2 : 3;
    if (tell) this.emit({ type: 'grown', at: { col: i % COLS, row: Math.floor(i / COLS) } });
  }

  private enter(phase: MineState['phase']): void {
    this.data.phase = phase;
    this.data.since = this.data.time;
  }

  dispatch(command: MineCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      s.level = command.level;
      s.sneeze = { at: s.time + 13, state: 'calm' };
      return this.enter('dig');
    }
    if (s.phase !== 'dig' || s.sneeze.state === 'blow') return;
    if (command.type === 'stop') { s.path = s.path.slice(0, 1); return; }
    const { col, row } = command;
    if (!Number.isInteger(col) || !Number.isInteger(row) || !inside(col, row)) return;
    const last = s.path.at(-1);
    if (last?.col === col && last.row === row) return;
    // Between two cells the current step is finished first.
    const begun = s.path[0];
    const from = begun ?? { col: s.miner.col, row: s.miner.row };
    s.path = [...(begun ? [begun] : []), ...route(s.cells, from, { col, row })];
  }

  get sheltered(): boolean {
    const { miner, cells } = this.data;
    return cells[cellAt(miner.col, miner.row)] === 'hair' || (miner.col === CART.col && miner.row === CART.row);
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'finale' && s.time - s.since >= FINALE_SECONDS) {
      this.enter('done');
      const [two, three] = GOALS[s.level];
      s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
      return this.emit({ type: 'finished', stars: s.stars });
    }
    if (s.phase !== 'dig') return;
    if (s.sneeze.state !== 'blow') this.walk();
    this.tickle();
    const age = s.time - s.since;
    if (Math.floor(age / 3.2) !== Math.floor((age - STEP) / 3.2)) this.grow();
    if (age < MINE_SECONDS || s.sneeze.state !== 'calm') return;
    // Whatever is in the pockets counts as well when everything flies out.
    if (s.miner.bag.length) this.unload();
    s.path = [];
    this.enter('finale');
    this.emit({ type: 'finale' });
  }

  private walk(): void {
    const s = this.data;
    const { miner } = s;
    const next = s.path[0];
    if (!next) { miner.digging = 0; return; }
    const i = cellAt(next.col, next.row);
    if (next.col !== miner.col) miner.facing = next.col > miner.col ? 1 : -1;
    const cell = s.cells[i]!;
    if (DIG[cell] > 0) {
      miner.digging += STEP / DIG[cell];
      if (miner.digging < 1) return;
      miner.digging = 0;
      s.cells[i] = 'air';
      this.emit({ type: 'dug', at: { ...next }, cell });
    }
    const [dx, dy] = [next.col - miner.x, next.row - miner.y];
    const far = Math.hypot(dx, dy);
    const go = STEP / WALK;
    if (far > go) {
      miner.x += (dx / far) * go;
      miner.y += (dy / far) * go;
      return;
    }
    Object.assign(miner, { x: next.col, y: next.row, col: next.col, row: next.row });
    s.path.shift();
    this.reach(i, next);
  }

  private reach(i: number, at: Spot): void {
    const s = this.data;
    const { bag } = s.miner;
    if (s.boogers[i]) {
      if (bag.length < POCKETS) {
        bag.push(s.boogers[i]!);
        this.emit({ type: 'picked', at: { ...at }, value: s.boogers[i]! });
        s.boogers[i] = 0;
      } else if (s.time - this.toldFull > 2) {
        this.toldFull = s.time;
        this.emit({ type: 'full' });
      }
    }
    if (at.col === CART.col && at.row === CART.row && bag.length) this.unload();
  }

  private unload(): void {
    const s = this.data;
    const { bag } = s.miner;
    const points = bag.reduce((a, b) => a + b, 0);
    s.points += points;
    this.emit({ type: 'unloaded', count: bag.length, points });
    s.miner.bag = [];
  }

  private tickle(): void {
    const s = this.data;
    const { sneeze, miner } = s;
    if (s.time < sneeze.at) return;
    if (sneeze.state === 'calm') {
      // No new storm shortly before the big one
      if (s.time - s.since > MINE_SECONDS - WARN_SECONDS - BLOW_SECONDS - 2) return;
      s.sneeze = { at: s.time + WARN_SECONDS, state: 'warn' };
      return this.emit({ type: 'warned' });
    }
    if (sneeze.state === 'warn') {
      const safe = this.sheltered;
      const lost = safe ? 0 : Math.ceil(miner.bag.length * 0.75);
      // The cart is safe as well, but only holding on is brave.
      const bonus = s.cells[cellAt(miner.col, miner.row)] === 'hair' ? BONUS : 0;
      s.points += bonus;
      if (!safe) {
        miner.bag.splice(0, lost);
        Object.assign(miner, { col: CART.col, row: CART.row, x: CART.col, y: CART.row, digging: 0 });
        if (miner.bag.length) this.unload();
      }
      s.path = [];
      s.sneeze = { at: s.time + BLOW_SECONDS, state: 'blow' };
      return this.emit({ type: 'sneezed', safe, lost, bonus });
    }
    s.sneeze = { at: s.time + this.rng.range(11, 15) * (s.level === 'easy' ? 1 : 0.75), state: 'calm' };
  }
}

/** Where a clever miner would go now; the help shows it, the test player follows it. */
export function nextDig(s: ReadonlyMineState): Spot | null {
  if (s.phase !== 'dig') return null;
  const here = { col: s.miner.col, row: s.miner.row };
  const far = (to: Spot): number => route(s.cells, here, to).reduce((sum, p) => sum + WALK + DIG[s.cells[cellAt(p.col, p.row)]!], 0);
  const nearest = (of: Spot[]): Spot | null => of.map((at) => ({ at, d: far(at) })).sort((a, b) => a.d - b.d)[0]?.at ?? null;
  const all = s.cells.map((_, i) => ({ col: i % COLS, row: Math.floor(i / COLS) }));
  if (s.sneeze.state === 'warn') return nearest([...all.filter((_, i) => s.cells[i] === 'hair'), { ...CART }]);
  if (s.miner.bag.length >= POCKETS) return { ...CART };
  return nearest(all.filter((_, i) => s.boogers[i]! > 0));
}
