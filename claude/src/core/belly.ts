import type { Look } from './look';
import type { Past } from './recent';
import { Rng } from './rng';
import { type Head, createHead } from './salon-head';
import { Seats, copyOf, isHead, isListOf, readSeats } from './seats';
import { STEADY_SECONDS, STEP } from './stepper';

/** The practice for tummy troubles. Coordinates are those of the scene, the belly is round `BELLY`. */
export const BELLY = { x: 0, y: 560, rx: 330, ry: 262 } as const;
/** Where food goes in. */
export const MOUTH = { x: 0, y: 236 } as const;
export const BELLY_TOOLS = ['stethoscope', 'xray', 'massage', 'meter', 'rod', 'foam', 'plum', 'tea', 'bottle', 'juice', 'balloon'] as const;
export type BellyTool = (typeof BELLY_TOOLS)[number];
export const TROUBLES = ['bloat', 'swallowed', 'heartburn', 'blocked', 'rumble', 'breath'] as const;
export type TroubleId = (typeof TROUBLES)[number];
export const ITEMS = ['duck', 'key', 'spoon', 'marble', 'robot'] as const;

export interface Point {
  x: number;
  y: number;
}
export interface TroubleStep {
  tool: BellyTool;
  /** Hold still, rub in circles, lift to the mouth, wipe out several spots, or feed. */
  way: 'hold' | 'circle' | 'lift' | 'spots' | 'feed';
  /** Seconds, turns or helpings. */
  amount: number;
}
const STOMACH = { x: 80, y: 470 };
/** Where each trouble sits, and what helps, in order. */
export const CURES: Record<TroubleId, { at: Point; steps: readonly TroubleStep[] }> = {
  bloat: { at: { x: -150, y: 540 }, steps: [{ tool: 'stethoscope', way: 'hold', amount: 2 }, { tool: 'massage', way: 'circle', amount: 2.5 }, { tool: 'meter', way: 'hold', amount: 1.4 }] },
  swallowed: { at: STOMACH, steps: [{ tool: 'xray', way: 'hold', amount: 1.2 }, { tool: 'rod', way: 'lift', amount: 1 }] },
  heartburn: { at: STOMACH, steps: [{ tool: 'stethoscope', way: 'hold', amount: 2 }, { tool: 'foam', way: 'spots', amount: 0.45 }] },
  blocked: { at: { x: 160, y: 650 }, steps: [{ tool: 'stethoscope', way: 'hold', amount: 2 }, { tool: 'plum', way: 'feed', amount: 3 }, { tool: 'massage', way: 'circle', amount: 2 }] },
  rumble: { at: { x: -30, y: 680 }, steps: [{ tool: 'stethoscope', way: 'hold', amount: 2 }, { tool: 'tea', way: 'feed', amount: 1 }, { tool: 'bottle', way: 'hold', amount: 2.4 }] },
  // Nothing to be heard: a sip, and then what is breathed out tells it.
  breath: { at: MOUTH, steps: [{ tool: 'juice', way: 'feed', amount: 2 }, { tool: 'balloon', way: 'hold', amount: 2.2 }] },
};
/** The wind comes out below. */
export const EXIT: Point = { x: 0, y: 790 };
/** Fires in the stomach, seen from its middle. */
const FIRES: readonly Point[] = [{ x: -62, y: -24 }, { x: 4, y: 34 }, { x: 52, y: -34 }, { x: 74, y: 44 }];

export interface Trouble {
  id: TroubleId;
  step: number;
  /** How far the current step is, 0 to 1. */
  progress: number;
  /** What is left of each spot, 0 to 1. */
  spots: number[];
  solved: boolean;
}

export type PrepStep = 'cheeks' | 'gel' | 'light';
export const PREP: readonly PrepStep[] = ['cheeks', 'gel', 'light'];
/** Middle of the behind during the preparation, and the switch of the camera. */
export const RIM: Point = { x: 0, y: 470 };
export const SWITCH: Point = { x: 0, y: 760 };

export type BellyCommand =
  | { type: 'start'; level: 'easy' | 'tricky' }
  /** Another level in the middle of a visit. */
  | { type: 'level'; level: 'easy' | 'tricky' }
  | { type: 'takeTool'; tool: BellyTool }
  | { type: 'returnTool' }
  /** Where the tip works; `finger` is where it is held, if that is somewhere else. */
  | { type: 'pointer'; x: number; y: number; down: boolean; finger?: Point }
  /** `steady` is the help that is always on. */
  | { type: 'help'; steady?: boolean }
  /** Three people for the waiting room; the choice comes with the next patient. */
  | { type: 'invite' }
  | { type: 'everybodyOut' }
  | { type: 'seat'; seats: unknown }
  | { type: 'nextPatient'; guest?: number };

export type BellyEvent =
  | { type: 'patientArrived' }
  | { type: 'toolTaken'; tool: BellyTool }
  | { type: 'toolReturned' }
  /** The stethoscope hears something; `near` rises to 1 at the source. */
  | { type: 'heard'; trouble: TroubleId | null; near: number }
  | { type: 'found'; trouble: TroubleId }
  | { type: 'stepDone'; trouble: TroubleId; tool: BellyTool }
  | { type: 'solved'; trouble: TroubleId }
  | { type: 'farted'; strength: number }
  | { type: 'fed'; tool: BellyTool }
  | { type: 'doused' }
  /** The way round matters. */
  | { type: 'wrongWay' }
  | { type: 'funny'; tool: BellyTool }
  | { type: 'allSolved' }
  | { type: 'prepared'; step: PrepStep }
  | { type: 'raceReady' }
  | { type: 'helpShown' };

export interface Hearing {
  /** Only within earshot. */
  trouble: TroubleId | null;
  /** Rises to 1 at the source. */
  near: number;
  /** Staying here finds it; otherwise it is known already or needs another tool. */
  findable: boolean;
  /** How long it has been listened to, 0 to 1; runs empty beside the source. */
  heard: number;
  /** Where the listening is done: the tip, or the finger that goes on for it. */
  x: number;
  y: number;
}
export interface BellyState {
  rngState: number;
  time: number;
  phase: 'title' | 'treat' | 'relief' | 'prep' | 'done';
  since: number;
  level: 'easy' | 'tricky';
  patient: number;
  head: Head;
  item: number;
  troubles: Trouble[];
  tool: { active: BellyTool | null; x: number; y: number; down: boolean; working: boolean };
  /** What the stethoscope hears right now, for eyes. */
  hears: Hearing | null;
  /** Getting ready for the race. */
  prep: { step: number; progress: number };
  helpUntil: number;
  /** A single complaint for practice; no race follows. */
  alone: boolean;
  /** Who sits in the waiting room. */
  guests: { head: Head; ids: TroubleId[] }[];
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyBellyState = DeepReadonly<BellyState>;

export const HELP_SECONDS = 6;
/** Time to be glad before the preparation. */
const RELIEF_SECONDS = 2.6;
const HOLD_REACH = 92;
/** Listening wants to be exact. */
export const LISTEN_REACH = { easy: 56, tricky: 42 } as const;
/** Seconds until everything heard is lost again beside the source; hands tremble. */
const FORGET_SECONDS = 1.5;
const EARSHOT = 340;
const AUDIBLE = 0.3;
const SPOT_REACH = 52;
const MOUTH_REACH = 95;
const FUNNY_SECONDS = 2;
const PULL = 170;

export const onBelly = (x: number, y: number, grow = 1): boolean => ((x - BELLY.x) / (BELLY.rx * grow)) ** 2 + ((y - BELLY.y) / (BELLY.ry * grow)) ** 2 <= 1;
/** Where rubbing in circles works. */
const onRing = (x: number, y: number): boolean => { const far = Math.hypot((x - BELLY.x) / BELLY.rx, (y - BELLY.y) / BELLY.ry); return far >= 0.2 && far <= 1.15; };
export const stepOf = (t: DeepReadonly<Trouble>): TroubleStep | null => (t.solved ? null : CURES[t.id].steps[t.step] ?? null);
export const fireAt = (i: number): Point => ({ x: STOMACH.x + FIRES[i]!.x, y: STOMACH.y + FIRES[i]!.y });
/** Where a step is done. */
export function placeOf(t: DeepReadonly<Trouble>): Point {
  const step = stepOf(t);
  const { at } = CURES[t.id];
  if (step?.way === 'feed') return MOUTH;
  if (step?.way === 'circle') return { x: BELLY.x, y: BELLY.y - 150 };
  if (step?.tool === 'meter') return EXIT;
  if (step?.way === 'spots') return fireAt(Math.max(0, t.spots.findIndex((s) => s > 0)));
  return at;
}

export interface BellyGuest { head: Head; ids: TroubleId[] }
const readGuest = ({ head, ids }: Record<string, unknown>): BellyGuest | null => (isHead(head) && isListOf(TROUBLES, ids) ? { head, ids: ids as TroubleId[] } : null);

export class Belly {
  private readonly data: BellyState;
  private readonly rng: Rng;
  private events: BellyEvent[] = [];
  private angle: number | null = null;
  /** Turned since the finger came down, to notice the wrong way. */
  private turned = 0;
  private wind = 0;
  private idle = 0;
  private quietUntil = 0;
  private heardAt = -9;
  private pressed: Point | null = null;
  private carrying = false;
  /** The finger beside the tip, and whether it does the work because the tip hits nothing. */
  private finger: Point | null = null;
  private byFinger = false;
  private readonly wanted: readonly TroubleId[] | undefined;
  private readonly past: Past | undefined;
  private readonly seats = new Seats<BellyGuest>();
  /** Complaints of somebody who was sent here. */
  private first: readonly TroubleId[] | undefined;

  private readonly ready: boolean;

  constructor(seed: number, options: { troubles?: readonly TroubleId[]; alone?: boolean; past?: Past; /** Nothing hurts: it begins with getting ready for the race. */ ready?: boolean } = {}) {
    this.ready = options.ready ?? false;
    this.wanted = options.troubles;
    this.past = options.past;
    const holder = { rngState: seed >>> 0 };
    const head = createHead(new Rng(holder));
    this.data = {
      rngState: holder.rngState, time: 0, phase: 'title', since: 0, level: 'easy', patient: 1, head, item: 0, troubles: [],
      tool: { active: null, x: 0, y: 0, down: false, working: false }, hears: null, prep: { step: 0, progress: 0 }, helpUntil: -1, alone: options.alone ?? false, guests: [],
    };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyBellyState {
    return this.data;
  }

  drainEvents(): BellyEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  private emit(event: BellyEvent): void {
    this.events.push(event);
  }

  /** The waiting room, to be kept on the device. */
  get waiting(): unknown { return this.seats.list; }

  private fillSeats(): void {
    const s = this.data;
    s.guests = this.seats.fill((others) => this.createGuest(others));
  }

  private createGuest(others: readonly BellyGuest[]): BellyGuest {
    const s = this.data;
    const ids = this.complaints(s.troubles.map((t) => t.id), s.patient + 1, others);
    // Everybody has another main complaint.
    const fresh = TROUBLES.find((id) => !others.some((g) => g.ids[0] === id) && !ids.includes(id));
    if (fresh && others.some((g) => g.ids[0] === ids[0])) ids[0] = fresh;
    return { head: createHead(this.rng, (others.at(-1) ?? s).head.look as Look), ids };
  }

  /** Somebody for the hospital's waiting room. */
  newcomer(level: BellyState['level']): BellyGuest {
    this.data.level = level;
    return this.createGuest([]);
  }

  /** Before the start: this one is the first patient. Returns whether they can be treated here. */
  admit(card: unknown): boolean {
    const [guest] = readSeats([copyOf(card)], readGuest);
    if (this.data.phase !== 'title' || !guest) return false;
    this.data.head = guest.head;
    this.first = guest.ids;
    return true;
  }

  private enter(phase: BellyState['phase']): void {
    this.data.phase = phase;
    this.data.since = this.data.time;
  }

  dispatch(command: BellyCommand): void {
    const s = this.data;
    switch (command.type) {
      case 'start':
        if (s.phase !== 'title') return;
        s.level = command.level;
        this.welcome([], this.ready ? [] : this.first);
        if (this.ready) this.enter('prep');
        return;
      case 'level': s.level = command.level; return;
      case 'nextPatient': {
        if (s.phase !== 'done') return;
        s.patient++;
        const before = s.troubles.map((t) => t.id);
        const guest = s.guests[command.guest ?? -1];
        if (guest) this.seats.take(guest);
        s.guests = [];
        s.head = guest?.head ?? createHead(this.rng, s.head.look as Look);
        return this.welcome(before, guest?.ids);
      }
      case 'invite':
        if (s.phase !== 'done' || s.guests.length) return;
        return this.fillSeats();
      case 'everybodyOut':
        if (!s.guests.length) return;
        this.seats.clear();
        return this.fillSeats();
      case 'seat':
        this.seats.put(readSeats(command.seats, readGuest));
        return;
      case 'takeTool':
        if (s.phase !== 'treat' || !BELLY_TOOLS.includes(command.tool) || s.tool.active === command.tool) return;
        s.tool = { ...s.tool, active: command.tool, down: false, working: false };
        this.lift();
        return this.emit({ type: 'toolTaken', tool: command.tool });
      case 'returnTool':
        if (!s.tool.active) return;
        s.tool = { ...s.tool, active: null, down: false, working: false };
        this.lift();
        return this.emit({ type: 'toolReturned' });
      case 'pointer': return this.point(command.x, command.y, command.down, command.finger);
      case 'help':
        if (s.phase !== 'treat' && s.phase !== 'prep') return;
        if (command.steady) return void (s.helpUntil = Math.max(s.helpUntil, s.time + STEADY_SECONDS));
        s.helpUntil = s.time + HELP_SECONDS;
        return this.emit({ type: 'helpShown' });
    }
  }

  private complaints(before: readonly TroubleId[], patient: number, others: readonly BellyGuest[] = []): TroubleId[] {
    const count = this.data.level === 'easy' ? Math.min(2, patient) : this.rng.int(2, 3);
    let ids = [...(this.wanted ?? (this.past?.behind(others.flatMap((g) => g.ids), before, others.map((g) => g.ids[0]!)).order(this.rng, TROUBLES) ?? this.rng.shuffle(TROUBLES)).slice(0, count))];
    // Not the same complaints twice in a row.
    if (!this.wanted && ids.length === before.length && ids.every((id) => before.includes(id))) ids = [TROUBLES.find((id) => !before.includes(id))!, ...ids.slice(1)];
    return ids;
  }

  private welcome(before: readonly TroubleId[], chosen?: readonly TroubleId[]): void {
    const s = this.data;
    const ids = chosen ?? this.complaints(before, s.patient);
    s.troubles = ids.map((id) => ({ id, step: 0, progress: 0, spots: id === 'heartburn' ? FIRES.map(() => 1) : [], solved: false }));
    s.item = this.rng.int(0, ITEMS.length - 1);
    s.tool = { active: null, x: 0, y: 0, down: false, working: false };
    s.prep = { step: 0, progress: 0 };
    s.helpUntil = -1;
    this.lift();
    this.enter('treat');
    this.emit({ type: 'patientArrived' });
  }

  /** The finger is gone, or something else begins. */
  private lift(): void {
    this.angle = null;
    this.turned = 0;
    this.idle = 0;
    this.pressed = null;
    this.carrying = false;
  }

  private point(x: number, y: number, down: boolean, finger?: Point): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const s = this.data;
    const { tool } = s;
    const fresh = down && !tool.down;
    Object.assign(tool, { x, y, down });
    this.finger = down && finger && Number.isFinite(finger.x) && Number.isFinite(finger.y) ? { x: finger.x, y: finger.y } : null;
    if (!down) {
      tool.working = false;
      // What was let go on the way to the mouth sinks back.
      for (const t of s.troubles) if (stepOf(t)?.way === 'lift') t.progress = 0;
      if (s.phase === 'prep' && PREP[s.prep.step] === 'cheeks') s.prep.progress = 0;
      return this.lift();
    }
    if (fresh) {
      this.pressed = { x, y };
      if (s.phase === 'treat') { const at = this.pick(); this.touch(at.x, at.y); }
      else if (s.phase === 'prep' && PREP[s.prep.step] === 'light' && Math.hypot(x - SWITCH.x, y - SWITCH.y) < 130) this.prepared();
    }
    if (s.phase === 'prep' && PREP[s.prep.step] === 'cheeks' && this.pressed) {
      s.prep.progress = Math.min(1, Math.abs(x - this.pressed.x) / PULL);
      if (s.prep.progress === 1) this.prepared();
    }
  }

  private current(): { trouble: Trouble; step: TroubleStep }[] {
    const { troubles, tool } = this.data;
    return troubles.flatMap((trouble) => { const step = stepOf(trouble); return step && step.tool === tool.active ? [{ trouble, step }] : []; });
  }

  /** The tip, or the finger if only that is where something has to be done. What is under way stays with the same one. */
  private pick(): Point {
    const { tool } = this.data;
    if (!this.finger) this.byFinger = false;
    else if (!this.carrying && this.angle === null) this.byFinger = !this.hits(tool) && this.hits(this.finger, true);
    return this.byFinger ? this.finger! : tool;
  }

  private reachOf(tool: BellyTool): number {
    return tool === 'stethoscope' ? LISTEN_REACH[this.data.level] : HOLD_REACH;
  }

  private hits({ x, y }: Point, finger = false): boolean {
    return this.current().some(({ trouble, step }) => {
      const near = (p: Point, reach: number): boolean => Math.hypot(x - p.x, y - p.y) < reach;
      // Searching is up to the stethoscope; the finger only goes on with what it has heard.
      if (finger && step.tool === 'stethoscope' && trouble.progress === 0) return false;
      if (step.way === 'circle') return onRing(x, y);
      if (step.way === 'spots') return trouble.spots.some((left, k) => left > 0 && near(fireAt(k), SPOT_REACH));
      if (step.way === 'feed') return near(MOUTH, MOUTH_REACH);
      return near(step.way === 'lift' ? CURES[trouble.id].at : placeOf(trouble), this.reachOf(step.tool));
    });
  }

  /** Things that happen once per touch. */
  private touch(x: number, y: number): void {
    for (const { trouble, step } of this.current()) {
      if (step.way === 'feed' && Math.hypot(x - MOUTH.x, y - MOUTH.y) < MOUTH_REACH) {
        this.emit({ type: 'fed', tool: step.tool });
        this.advance(trouble, 1 / step.amount);
        return;
      }
      if (step.way === 'lift') this.carrying = Math.hypot(x - CURES[trouble.id].at.x, y - CURES[trouble.id].at.y) < HOLD_REACH;
    }
  }

  private advance(trouble: Trouble, by: number): void {
    const s = this.data;
    trouble.progress = Math.min(1, trouble.progress + by);
    if (trouble.progress < 1 - 1e-9) return;
    const { steps } = CURES[trouble.id];
    const { tool } = steps[trouble.step]!;
    if (trouble.step === 0) this.emit({ type: 'found', trouble: trouble.id });
    trouble.step++;
    trouble.progress = 0;
    this.lift();
    if (trouble.step < steps.length) return this.emit({ type: 'stepDone', trouble: trouble.id, tool });
    trouble.solved = true;
    this.emit({ type: 'solved', trouble: trouble.id });
    if (s.troubles.some((t) => !t.solved)) return;
    s.tool = { ...s.tool, active: null, down: false, working: false };
    this.enter('relief');
    this.emit({ type: 'allSolved' });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    s.hears = null;
    const heard = s.troubles.map((t) => t.progress);
    if (s.phase === 'relief' && !s.alone && s.time - s.since > RELIEF_SECONDS) this.enter('prep');
    else if (s.phase === 'prep') this.prepare();
    else if (s.phase === 'treat' && s.tool.down && s.tool.active) {
      const at = this.pick();
      s.tool.working = this.work(s.tool.active, at.x, at.y);
      if (s.tool.working) this.idle = 0;
      else if (s.tool.active && (this.idle += STEP) > 0.7 && s.time > this.quietUntil && (onBelly(s.tool.x, s.tool.y) || Math.hypot(s.tool.x - MOUTH.x, s.tool.y - MOUTH.y) < MOUTH_REACH)) {
        this.quietUntil = s.time + FUNNY_SECONDS;
        // Listening somewhere else is never wrong.
        if (s.tool.active !== 'stethoscope') this.emit({ type: 'funny', tool: s.tool.active });
      }
    }
    s.troubles.forEach((t, i) => { if (t.progress > 0 && t.progress === heard[i] && stepOf(t)?.tool === 'stethoscope') t.progress = Math.max(0, t.progress - STEP / FORGET_SECONDS); });
    const hears = s.hears as Hearing | null;
    if (hears) hears.heard = Math.max(0, ...s.troubles.filter((t) => stepOf(t)?.tool === 'stethoscope').map((t) => t.progress));
  }

  private work(tool: BellyTool, x: number, y: number): boolean {
    if (tool === 'stethoscope') this.listen(x, y);
    if (tool === 'massage') return this.rub(x, y);
    for (const { trouble, step } of this.current()) {
      const at = placeOf(trouble);
      if (step.way === 'hold' && Math.hypot(x - at.x, y - at.y) < this.reachOf(tool)) {
        if (tool === 'meter' && Math.floor(trouble.progress * 3) !== Math.floor((trouble.progress + STEP / step.amount) * 3)) this.emit({ type: 'farted', strength: 1 });
        this.advance(trouble, STEP / step.amount);
        return true;
      }
      if (step.way === 'spots') {
        const i = trouble.spots.findIndex((left, k) => left > 0 && Math.hypot(x - fireAt(k).x, y - fireAt(k).y) < SPOT_REACH);
        if (i < 0) continue;
        trouble.spots[i] = Math.max(0, trouble.spots[i]! - STEP / step.amount);
        if (trouble.spots[i] === 0) this.emit({ type: 'doused' });
        const burnt = 1 - trouble.spots.reduce((a, b) => a + b, 0) / trouble.spots.length;
        this.advance(trouble, burnt - trouble.progress);
        return true;
      }
      if (step.way === 'lift' && this.carrying) {
        const from = CURES[trouble.id].at.y;
        this.advance(trouble, Math.max(trouble.progress, Math.min(1, (from - y) / (from - MOUTH.y - 40))) - trouble.progress);
        return true;
      }
    }
    return false;
  }

  /** Clockwise, as the bowel goes. */
  private rub(x: number, y: number): boolean {
    const [dx, dy] = [(x - BELLY.x) / BELLY.rx, (y - BELLY.y) / BELLY.ry];
    const before = this.angle;
    this.angle = Math.atan2(dy, dx);
    // Too close to the navel every direction is a circle.
    if (!onRing(x, y)) this.angle = null;
    if (before === null || this.angle === null) return false;
    const change = (((this.angle - before + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / (Math.PI * 2);
    if (change === 0) return false;
    const [job] = this.current();
    this.turned += change;
    if (this.turned < -0.4) {
      this.turned = 0;
      if (job) this.emit({ type: 'wrongWay' });
      return false;
    }
    if (!job || change < 0) return false;
    // One fingertip cannot jump round the belly.
    const turns = Math.min(change, 0.12);
    this.wind += turns;
    if (this.wind > 0.3) {
      this.wind = 0;
      this.emit({ type: 'farted', strength: job.trouble.progress });
    }
    this.advance(job.trouble, turns / job.step.amount);
    return true;
  }

  private listen(x: number, y: number): void {
    const s = this.data;
    if (!onBelly(x, y, 1.05)) return;
    // Breath is not to be heard in the belly.
    const all = s.troubles.filter((t) => !t.solved && t.id !== 'breath').map((t) => ({ t, near: Math.max(0, 1 - Math.hypot(CURES[t.id].at.x - x, CURES[t.id].at.y - y) / EARSHOT) }));
    // What has been found already keeps quiet as long as there is something new.
    const fresh = all.filter(({ t }) => t.step === 0);
    // Two in the same place: the one that can be found by listening.
    const [first] = (fresh.length ? fresh : all).sort((a, b) => b.near - a.near || Number(stepOf(b.t)?.tool === 'stethoscope') - Number(stepOf(a.t)?.tool === 'stethoscope'));
    const near = first?.near ?? 0;
    const trouble = first && near > AUDIBLE ? first.t.id : null;
    s.hears = { trouble, near, findable: Boolean(first && stepOf(first.t)?.tool === 'stethoscope'), heard: 0, x, y };
    if (s.time - this.heardAt < 0.55) return;
    this.heardAt = s.time;
    this.emit({ type: 'heard', trouble, near });
  }

  private prepare(): void {
    const s = this.data;
    const { x, y, down } = s.tool;
    if (PREP[s.prep.step] !== 'gel' || !down || Math.hypot(x - RIM.x, y - RIM.y) > 170) return;
    s.prep.progress = Math.min(1, s.prep.progress + STEP / 1.2);
    if (s.prep.progress === 1) this.prepared();
  }

  private prepared(): void {
    const s = this.data;
    this.emit({ type: 'prepared', step: PREP[s.prep.step]! });
    s.prep = { step: s.prep.step + 1, progress: 0 };
    // Each step wants a touch of its own.
    this.pressed = null;
    s.tool.down = false;
    if (s.prep.step < PREP.length) return;
    this.enter('done');
    this.emit({ type: 'raceReady' });
  }
}

/** What to do next in the practice; the same trouble until it is solved. */
export function nextCure(s: ReadonlyBellyState): { trouble: number; step: TroubleStep; at: Point } | null {
  if (s.phase !== 'treat') return null;
  const begun = s.troubles.findIndex((t) => !t.solved && (t.step > 0 || t.progress > 0));
  const trouble = begun >= 0 ? begun : s.troubles.findIndex((t) => !t.solved);
  const t = s.troubles[trouble];
  const step = t && stepOf(t);
  return t && step ? { trouble, step, at: placeOf(t) } : null;
}
