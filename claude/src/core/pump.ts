import { Rng } from './rng';
import { STEP } from './stepper';

/** The body pump: every part on its own, from bare bones to a balloon. Once the hose is off, everything is as it was. */
export const PUMP_SECONDS = 75;
export const PARTS = ['head', 'armLeft', 'armRight', 'belly', 'bottom', 'legLeft', 'legRight'] as const;
export type Part = (typeof PARTS)[number];
export type Shape = 'full' | 'normal' | 'empty';
/** From here on something counts as full or empty, and up to here as normal. */
export const FULL = 0.7;
export const NORMAL = 0.22;
export const ORDERS = 3;
export const PUMP_GOALS = [2, 3] as const;
/** From empty to full in this many seconds. */
const STROKE = 2.4;
/** The way through the room at the end. */
export const FLY_SECONDS = 2.6;
/** Then everybody can see that nothing has changed. */
export const HOME_SECONDS = 1.3;
const CREAK_AGAIN = 0.5;

export type Order = Partial<Record<Part, Shape>>;
export type PumpCommand =
  | { type: 'start'; level: 'easy' | 'tricky' }
  | { type: 'hose'; part: Part }
  /** In, out, or nothing. */
  | { type: 'valve'; flow: 1 | 0 | -1 }
  | { type: 'off' };
export type PumpEvent =
  | { type: 'plugged'; part: Part }
  | { type: 'creaked'; part: Part; full: boolean }
  | { type: 'served'; count: number }
  | { type: 'floating' }
  | { type: 'skeleton' }
  | { type: 'released' }
  | { type: 'landed' }
  | { type: 'finished'; stars: number };
export interface PumpState {
  rngState: number;
  time: number;
  level: 'easy' | 'tricky';
  phase: 'ready' | 'play' | 'fly' | 'home' | 'done';
  since: number;
  /** -1 bare bones, 0 as born, 1 a balloon. */
  air: Record<Part, number>;
  hose: Part;
  flow: 1 | 0 | -1;
  order: Order | null;
  points: number;
  stars: number;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyPumpState = DeepReadonly<PumpState>;

export const suits = (air: number, shape: Shape): boolean => (shape === 'full' ? air >= FULL : shape === 'empty' ? air <= -FULL : Math.abs(air) <= NORMAL);
const flat = (): Record<Part, number> => Object.fromEntries(PARTS.map((p) => [p, 0])) as Record<Part, number>;

export class Pump {
  private readonly data: PumpState;
  private readonly rng: Rng;
  private events: PumpEvent[] = [];
  private creakedAt = -9;
  private whole: 1 | 0 | -1 = 0;
  /** What there was to let out. */
  private full = flat();

  constructor(seed: number) {
    this.data = { rngState: seed >>> 0, time: 0, level: 'easy', phase: 'ready', since: 0, air: flat(), hose: 'belly', flow: 0, order: null, points: 0, stars: 0 };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyPumpState { return this.data; }

  drainEvents(): PumpEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** Arms and legs are wanted in pairs when it is easy, so nobody counts to seven. */
  private newOrder(): Order {
    const { air, level } = this.data;
    const groups: Part[][] = level === 'easy' ? [['armLeft', 'armRight'], ['legLeft', 'legRight'], ['belly'], ['bottom'], ['head']] : PARTS.map((p) => [p]);
    const order: Order = {};
    for (const group of this.rng.shuffle(groups).slice(0, level === 'easy' ? 2 : 4)) {
      // Whatever it is not already.
      const shape = this.rng.pick((['full', 'empty', 'normal'] as const).filter((s) => !group.every((p) => suits(air[p], s))));
      for (const p of group) order[p] = shape;
    }
    return order;
  }

  dispatch(command: PumpCommand): void {
    const s = this.data;
    if (command.type === 'start') {
      if (s.phase !== 'ready') return;
      Object.assign(s, { level: command.level, phase: 'play', since: s.time });
      s.order = this.newOrder();
      return;
    }
    if (s.phase !== 'play') return;
    switch (command.type) {
      case 'hose':
        if (s.hose === command.part || !PARTS.includes(command.part)) return;
        s.hose = command.part;
        this.events.push({ type: 'plugged', part: command.part });
        return;
      case 'valve': s.flow = command.flow; return;
      case 'off': return this.release();
    }
  }

  private release(): void {
    const s = this.data;
    this.full = { ...s.air };
    Object.assign(s, { phase: 'fly', since: s.time, flow: 0 });
    this.events.push({ type: 'released' });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'fly') {
      const left = Math.max(0, 1 - (s.time - s.since) / FLY_SECONDS);
      for (const p of PARTS) s.air[p] = left > 0 ? this.full[p] * left : 0;
      if (left > 0) return;
      Object.assign(s, { phase: 'home', since: s.time });
      this.events.push({ type: 'landed' });
      return;
    }
    if (s.phase === 'home') {
      if (s.time - s.since < HOME_SECONDS) return;
      const [two, three] = PUMP_GOALS;
      s.phase = 'done';
      s.stars = s.points >= three ? 3 : s.points >= two ? 2 : 1;
      this.events.push({ type: 'finished', stars: s.stars });
      return;
    }
    if (s.phase !== 'play') return;
    if (s.flow) {
      const before = s.air[s.hose];
      const now = Math.max(-1, Math.min(1, before + (s.flow * STEP * 2) / STROKE));
      s.air[s.hose] = now;
      if (now === before && s.time - this.creakedAt > CREAK_AGAIN) { this.creakedAt = s.time; this.events.push({ type: 'creaked', part: s.hose, full: s.flow > 0 }); }
      const whole = PARTS.every((p) => s.air[p] >= FULL) ? 1 : PARTS.every((p) => s.air[p] <= -FULL) ? -1 : 0;
      if (whole !== this.whole) { this.whole = whole; if (whole) this.events.push({ type: whole > 0 ? 'floating' : 'skeleton' }); }
    }
    // Nobody is served while rushing past the right size.
    if (s.order && !s.flow && (Object.entries(s.order) as [Part, Shape][]).every(([p, shape]) => suits(s.air[p], shape))) {
      s.points++;
      this.events.push({ type: 'served', count: s.points });
      s.order = s.points < ORDERS ? this.newOrder() : null;
    }
    if (s.time - s.since >= PUMP_SECONDS) this.release();
  }
}
