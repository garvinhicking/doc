import { BALL, type Obstacle, PIECE, PLANS, type Piece, type Track, createTrack } from './race-track';
import { Rng } from './rng';
import { STEP } from './stepper';

export type RaceLevel = keyof typeof PLANS;
export type RaceCommand =
  /** Counts from the next track on. */
  | { type: 'level'; level: RaceLevel }
  | { type: 'start'; level: RaceLevel; players?: readonly string[] }
  /** The next player is ready. */
  | { type: 'beginTurn' }
  /** Direction and strength of the finger, both from -1 to 1. */
  | { type: 'steer'; x: number; y: number }
  /** Where the finger wants the light to be, only with `simple`; null when it lets go. */
  | { type: 'aim'; to: { x: number; y: number } | null }
  | { type: 'pedal'; pedal: 'gas' | 'brake'; down: boolean }
  | { type: 'snare' }
  | { type: 'again' };

export type RaceEvent =
  | { type: 'started' }
  | { type: 'turnAnnounced' }
  | { type: 'count'; left: number }
  | { type: 'go' }
  | { type: 'crashed'; into: 'polyp' | 'wall' }
  | { type: 'snared'; obstacle: number }
  /** Nothing caught: too early, beside the ball, or no polyp around. */
  | { type: 'snapped'; miss: 'far' | 'side' | 'none' }
  | { type: 'slipped' | 'smeared' | 'boosted' }
  | { type: 'section'; piece: number }
  | { type: 'finished'; seconds: number; stars: number };

export interface Run {
  /** Seconds since the start. */
  time: number;
  z: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  /** Times on this clock until which something lasts. */
  blinkUntil: number;
  slipUntil: number;
  smearUntil: number;
  boostUntil: number;
  snareAt: number;
  /** Until when the snare is wound up again. */
  snareReadyAt: number;
  crashes: number;
  /** Numbers of the polyps that were caught. */
  caught: number[];
  /** Obstacles that lie behind. */
  passed: number;
}
export interface Result {
  seconds: number;
  crashes: number;
  caught: number;
  stars: number;
}

export interface RaceState {
  rngState: number;
  time: number;
  phase: 'title' | 'call' | 'ready' | 'drive' | 'party';
  level: RaceLevel;
  players: string[];
  player: number;
  /** Since when the current phase lasts. */
  since: number;
  round: number;
  track: Track;
  run: Run;
  steer: { x: number; y: number };
  aim: { x: number; y: number } | null;
  gas: boolean;
  brake: boolean;
  results: Result[];
  /** Where the first player was, ten times a second. */
  ghost: { z: number; x: number; y: number }[];
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyRaceState = DeepReadonly<RaceState>;

const CALL_SECONDS = 0.8;
export const COUNT_SECONDS = 3;
/** Units per second in the middle of the pedals. */
export const CRUISE: Record<RaceLevel, number> = { simple: 20.5, easy: 20.5, tricky: 25.5 };
const GAS = 1.24;
const BRAKE = 0.68;
const BOOST = 1.35;
/** After a crash it goes on with this share of the speed. */
const LIMP = 0.3;
/** Speed gained and lost per second, as a share of the cruise. */
const PICK_UP = 0.5;
const STEERING = 5.4;
const SPRING = 2.6;
const DAMPING = 3.4;
const OUTWARDS = 4;
const WALL = 1 - BALL * 0.6;
/** With `simple` the light goes where the finger wants it: this share of the way per second, never quite to the wall. */
const FOLLOW = 22;
export const AIM_FAR = WALL - 0.04;
/** What is left of the swing when the finger lets go. */
const LET_GO = 0.5;
export const BLINK_SECONDS = 1.6;
const SLIP_SECONDS = 1.4;
const SMEAR_SECONDS = 2.6;
const BOOST_SECONDS = 1.7;
const SNARE_COOLDOWN = 1.1;
/** Whoever only hammers the button catches little. */
const MISS_COOLDOWN = 1.9;
/** The snare reaches as far as one drives in this time. */
const SNARE_REACH = 0.62;
const SNARE_WIDE = 0.26;
const GHOST_STEP = 0.1;
const GHOST_MAX = 6000;

const newRun = (): Run => ({ time: 0, z: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 0, blinkUntil: -1, slipUntil: -1, smearUntil: -1, boostUntil: -1, snareAt: -9, snareReadyAt: -1, crashes: 0, caught: [], passed: 0 });

/** "Ass Zero", the race through the bowels, without browser or graphics. */
export class Race {
  private readonly data: RaceState;
  private readonly rng: Rng;
  private events: RaceEvent[] = [];
  private wanted: RaceLevel = 'easy';
  private counted = 0;

  constructor(seed: number) {
    const holder = { rngState: seed >>> 0 };
    const track = createTrack(new Rng(holder), PLANS.easy);
    this.data = {
      rngState: holder.rngState, time: 0, phase: 'title', level: 'easy', players: [], player: 0, since: 0, round: 1, track, run: newRun(),
      steer: { x: 0, y: 0 }, aim: null, gas: false, brake: false, results: [], ghost: [],
    };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyRaceState {
    return this.data;
  }

  drainEvents(): RaceEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(event: RaceEvent): void {
    this.events.push(event);
  }

  private enter(phase: RaceState['phase']): void {
    this.data.phase = phase;
    this.data.since = this.data.time;
  }

  dispatch(command: RaceCommand): void {
    const s = this.data;
    const age = s.time - s.since;
    switch (command.type) {
      case 'start':
        if (s.phase !== 'title') return;
        this.wanted = command.level;
        s.players = (command.players ?? []).slice(0, 2).map((name, i) => name.trim().slice(0, 12) || ['Turbo-Po', 'Flitzedarm'][i]!);
        if (s.players.length === 2 && s.players[0] === s.players[1]) s.players[1] = `${s.players[1]!.slice(0, 10)} 2`;
        this.emit({ type: 'started' });
        return this.newTrack();
      case 'level': this.wanted = command.level; return;
      case 'beginTurn':
        if (s.phase === 'call' && age >= CALL_SECONDS) this.lineUp();
        return;
      case 'steer': {
        if (!Number.isFinite(command.x) || !Number.isFinite(command.y)) return;
        const strength = Math.max(1, Math.hypot(command.x, command.y));
        s.steer = { x: command.x / strength, y: command.y / strength };
        return;
      }
      case 'aim': {
        if (s.level !== 'simple') return;
        if (!command.to) {
          const swing = Math.hypot(s.run.vx, s.run.vy);
          if (s.aim && swing > LET_GO) { s.run.vx *= LET_GO / swing; s.run.vy *= LET_GO / swing; }
          s.aim = null;
          return;
        }
        const { x, y } = command.to;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const far = Math.max(1, Math.hypot(x, y) / AIM_FAR);
        s.aim = { x: x / far, y: y / far };
        return;
      }
      case 'pedal':
        s[command.pedal] = command.down;
        return;
      case 'snare': return this.snare();
      case 'again':
        if (s.phase !== 'party' || age < 1) return;
        s.round++;
        s.player = 0;
        return this.newTrack();
    }
  }

  private newTrack(): void {
    const s = this.data;
    s.level = this.wanted;
    s.track = createTrack(this.rng, PLANS[s.level]);
    s.results = [];
    s.ghost = [];
    this.nextRun();
  }

  private nextRun(): void {
    const s = this.data;
    s.run = newRun();
    if (s.players.length < 2) return this.lineUp();
    this.enter('call');
    this.emit({ type: 'turnAnnounced' });
  }

  private lineUp(): void {
    this.counted = COUNT_SECONDS + 1;
    this.data.steer = { x: 0, y: 0 };
    this.data.aim = null;
    this.data.gas = this.data.brake = false;
    this.enter('ready');
  }

  private snare(): void {
    const { phase, run, track } = this.data;
    if (phase !== 'drive' || run.time < run.snareReadyAt) return;
    run.snareAt = run.time;
    const reach = Math.max(9, run.speed * SNARE_REACH);
    const ahead = track.obstacles.map((o, i) => ({ o, i })).filter(({ o, i }) => i >= run.passed && o.kind === 'polyp' && !run.caught.includes(i) && o.z > run.z && o.z - run.z <= reach * 3);
    const near = ahead.filter(({ o }) => o.z - run.z <= reach);
    const hit = near.find(({ o }) => Math.hypot(o.x - run.x, o.y - run.y) < SNARE_WIDE + o.size)?.i ?? -1;
    run.snareReadyAt = run.time + (hit < 0 ? MISS_COOLDOWN : SNARE_COOLDOWN);
    if (hit < 0) return this.emit({ type: 'snapped', miss: near.length ? 'side' : ahead.length ? 'far' : 'none' });
    run.caught.push(hit);
    this.emit({ type: 'snared', obstacle: hit });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase === 'ready') {
      const left = Math.ceil(COUNT_SECONDS - (s.time - s.since) - 1e-9);
      if (left < this.counted) {
        this.counted = left;
        if (left > 0) this.emit({ type: 'count', left });
        else {
          this.enter('drive');
          this.emit({ type: 'go' });
        }
      }
    } else if (s.phase === 'drive') this.drive();
  }

  private drive(): void {
    const s = this.data;
    const { run, track } = s;
    run.time += STEP;
    const cruise = CRUISE[s.level];
    const blinking = run.time < run.blinkUntil;
    const wish = cruise * (s.gas === s.brake ? 1 : s.gas ? GAS : BRAKE) * (run.time < run.boostUntil ? BOOST : 1);
    const change = cruise * PICK_UP * STEP * (run.time < run.boostUntil ? 3 : 1);
    run.speed += Math.min(change, Math.max(-change * 1.6, wish - run.speed));
    const before = run.z;
    run.z += run.speed * STEP;

    const { bendX, bendY } = pieceAt(track, run.z);
    const pace = (run.speed / cruise) ** 2;
    // On beetroot juice the wheels turn, but little happens.
    const grip = run.time < run.slipUntil ? 0.28 : 1;
    const axis = (steer: number, bend: number, at: number, v: number): number => steer * STEERING * grip - bend * OUTWARDS * pace - at * SPRING * (grip < 1 ? 0.3 : 1) - v * DAMPING * (grip < 1 ? 0.35 : 1);
    if (s.aim) {
      const follow = FOLLOW * grip;
      run.vx = (s.aim.x - run.x) * follow;
      run.vy = (s.aim.y - run.y) * follow;
    } else {
      run.vx += axis(s.steer.x, bendX, run.x, run.vx) * STEP;
      run.vy += axis(s.steer.y, bendY, run.y, run.vy) * STEP;
    }
    run.x += run.vx * STEP;
    run.y += run.vy * STEP;
    const far = Math.hypot(run.x, run.y);
    if (far > WALL) {
      // Back from the wall, never through it.
      const [nx, ny] = [run.x / far, run.y / far];
      run.x = nx * WALL;
      run.y = ny * WALL;
      const outwards = Math.max(0, run.vx * nx + run.vy * ny);
      run.vx -= nx * outwards * 1.5;
      run.vy -= ny * outwards * 1.5;
      if (!blinking) this.crash('wall');
    }
    for (; run.passed < track.obstacles.length && track.obstacles[run.passed]!.z <= run.z; run.passed++) {
      if (track.obstacles[run.passed]!.z > before - 1e-9) this.meet(track.obstacles[run.passed]!, run.passed);
    }
    if (s.player === 0 && s.players.length === 2 && s.ghost.length < GHOST_MAX && run.time >= s.ghost.length * GHOST_STEP) s.ghost.push({ z: run.z, x: run.x, y: run.y });
    const [was, now] = [Math.floor(before / PIECE), Math.floor(run.z / PIECE)];
    if (now !== was && track.pieces[now] && track.pieces[was]!.section !== track.pieces[now]!.section) this.emit({ type: 'section', piece: now });
    if (run.z >= track.length) this.arrive();
  }

  private meet(o: Obstacle, index: number): void {
    const { run } = this.data;
    if (run.caught.includes(index) || Math.hypot(o.x - run.x, o.y - run.y) > o.size + BALL) return;
    switch (o.kind) {
      case 'polyp':
        if (run.time >= run.blinkUntil) this.crash('polyp');
        return;
      case 'puddle':
        run.slipUntil = run.time + SLIP_SECONDS;
        return this.emit({ type: 'slipped' });
      case 'lump':
        run.smearUntil = run.time + SMEAR_SECONDS;
        return this.emit({ type: 'smeared' });
      case 'cloud':
        run.boostUntil = run.time + BOOST_SECONDS;
        return this.emit({ type: 'boosted' });
    }
  }

  private crash(into: 'polyp' | 'wall'): void {
    const { run, level } = this.data;
    run.crashes++;
    run.blinkUntil = run.time + BLINK_SECONDS;
    run.boostUntil = -1;
    run.speed = Math.min(run.speed, CRUISE[level] * LIMP);
    this.emit({ type: 'crashed', into });
  }

  private arrive(): void {
    const s = this.data;
    const { run, track } = s;
    const stars = starsFor(run, track.length / CRUISE[s.level]);
    s.results.push({ seconds: run.time, crashes: run.crashes, caught: run.caught.length, stars });
    this.emit({ type: 'finished', seconds: run.time, stars });
    if (s.players.length === 2 && s.player === 0) {
      s.player = 1;
      this.nextRun();
    } else this.enter('party');
  }
}

/** Everybody gets one; the others are for driving clean, catching a lot and being quick. `par` is the time at an even pace. */
export const starsFor = (run: Pick<Run, 'crashes' | 'caught' | 'time'>, par: number): number => {
  const points = 6 - run.crashes + run.caught.length * 0.4 + (run.time < par ? 1 : 0);
  return points >= 6 ? 3 : points >= 1 ? 2 : 1;
};

export const pieceAt = (track: DeepReadonly<Track>, z: number): DeepReadonly<Piece> => track.pieces[Math.min(track.pieces.length - 1, Math.max(0, Math.floor(z / PIECE)))]!;
/** How far one has come, from 0 to 1. */
export const progress = (s: ReadonlyRaceState): number => Math.min(1, s.run.z / s.track.length);
/** Where the first player was at the same time. */
export function ghostAt(s: ReadonlyRaceState): { z: number; x: number; y: number } | null {
  if (s.player !== 1 || !s.ghost.length || s.phase === 'party') return null;
  const at = s.run.time / GHOST_STEP;
  const [a, b] = [s.ghost[Math.floor(at)], s.ghost[Math.floor(at) + 1]];
  if (!a || !b) return null;
  const t = at % 1;
  return { z: a.z + (b.z - a.z) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
