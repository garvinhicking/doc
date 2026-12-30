import { type Look, isChild } from './look';
import type { Past } from './recent';
import { Rng } from './rng';
import { type Head, createHead } from './salon-head';
import { Seats, copyOf, isHead, isListOf, readSeats } from './seats';
import { STEADY_SECONDS, STEP } from './stepper';

/**
 * What all doctors with a body to look after have in common: an overview, a close-up of one place, and a handful of
 * movements. It knows no profession; what hurts and what helps comes as data.
 */
export interface Point {
  x: number;
  y: number;
}
export type Way =
  /** Stay on each place for `amount` seconds. */
  | 'hold'
  /** Rub `amount` pixels on each place. */
  | 'rub'
  /** Drag each thing from `at` to `to`; let go too early and it slips back. */
  | 'pull'
  /** Tap each place `amount` times; a tool may also be drawn over it or kept there. */
  | 'tap'
  /** Tap the places one after the other. */
  | 'sequence'
  /** Follow the line through all places. */
  | 'trace'
  /** Put each piece from `at` to `to`. */
  | 'fit'
  /** Press for up to `amount` seconds and let go in the green field. */
  | 'press'
  /** Tap `amount` times, best in time. */
  | 'beat'
  /** Go round the place `amount` times. */
  | 'turn'
  /** Move a slider from `at` to `to` until it is right. */
  | 'dial'
  /** Pick one of the places. */
  | 'choose'
  /** Find the right one of the places, `amount` rounds. */
  | 'guess'
  /** One of the places is right: find it, guided by how close the tip is, and stay there for `amount` seconds. */
  | 'seek'
  /** Somebody sways; the finger holds against it, left and right of the place, for `amount` seconds in balance. */
  | 'balance'
  /** Bring speed (left and right) and height (up and down) of a wave to the wanted ones and keep them for `amount` seconds; `to` is half the size of the field. */
  | 'surf'
  /** Like an excavator: scrape round each place for `amount` pixels until it comes loose and hangs at the finger, then carry it to `to`. */
  | 'dig';

export interface Move {
  /** `null` is the bare finger. */
  tool: string | null;
  way: Way;
  at: readonly Point[];
  to?: readonly Point[];
  amount: number;
  reach?: number;
  /** Pulling in any direction counts, `amount` is the length of the way. */
  free?: boolean;
  /** When guessing or seeking, the look of the case is the answer; when holding or rubbing, only that place counts. */
  look?: boolean;
  /** Everybody can see where it is, so staying beside it is a miss. */
  strict?: boolean;
  /** Pulling takes at least `amount` seconds, and what was let go stays where it is. */
  slow?: boolean;
  /** What was pressed out does not come back when somebody lets go too early. */
  keeps?: boolean;
  /** Good is what meets the ring, not what keeps an even pace; beside it counts a little. */
  onRing?: boolean;
  /** How near a piece has to come to its place, if the usual is too strict. */
  snap?: number;
}
/** Fingers may miss a place in the overview by this much. */
export const ZONE_SLACK = 34;
export interface Ailment {
  zone: string;
  moves: readonly Move[];
  /** How many looks it has. */
  variants?: number;
  /** Nothing for children. */
  grownUps?: boolean;
}
export interface Plan {
  tools: readonly string[];
  /** Places on the body in the overview. */
  zones: Readonly<Record<string, { at: Point; r: number }>>;
  ailments: Readonly<Record<string, Ailment>>;
  /** Comes first and interrupts everything. */
  urgent?: string;
  players: readonly [string, string];
  /** Always so many cases; otherwise it grows from one to three. */
  count?: Readonly<Record<'easy' | 'tricky', number>>;
  /** Only children come here. */
  children?: boolean;
}

export interface Case {
  id: string;
  zone: string;
  variant: number;
  step: number;
  /** How far each place of the current step is, 0 to 1. */
  parts: number[];
  /** Where the pieces lie. */
  pieces: Point[];
  /** Pressure, slider, where a slow thing is pulled to, or how near the tip is. */
  value: number;
  target: number;
  /** The right places when guessing, by round. */
  answers: number[];
  /** What lies on the shelf for it, the same every time. */
  tray: string[];
  /** What was picked on the way, by step. */
  picked: Record<number, number>;
  solved: boolean;
}

export type ClinicLevel = 'easy' | 'tricky';
export type ClinicCommand =
  /** Another level in the middle of a visit. */
  | { type: 'level'; level: ClinicLevel }
  | { type: 'start'; level: ClinicLevel; players?: readonly string[] }
  | { type: 'beginTurn' }
  | { type: 'enter'; zone: string }
  | { type: 'leave' }
  | { type: 'takeTool'; tool: string }
  | { type: 'returnTool' }
  /** Where the tip works; `finger` is where it is held, if that is somewhere else. */
  | { type: 'pointer'; x: number; y: number; down: boolean; finger?: Point }
  /** `steady` is the help that is always on: called again and again, it lasts as long as that. */
  | { type: 'help'; steady?: boolean }
  /** Three people for the waiting room, or nobody if somebody urgent comes first; the choice comes with the next patient. */
  | { type: 'invite' }
  | { type: 'everybodyOut' }
  | { type: 'seat'; seats: unknown }
  | { type: 'nextPatient'; guest?: number }
  /** Whoever was announced never got here, so somebody else comes in. */
  | { type: 'replace' };

/** Somebody in the waiting room and what they come for. */
export interface ClinicGuest {
  head: Head;
  ids: string[];
}

export type ClinicEvent =
  | { type: 'turnAnnounced' }
  | { type: 'patientArrived'; urgent: boolean }
  | { type: 'entered'; zone: string }
  | { type: 'left' }
  | { type: 'toolTaken'; tool: string }
  | { type: 'toolReturned' }
  /** One place of a step is finished. */
  | { type: 'partDone'; id: string; way: Way; tool: string | null; index: number; at: Point }
  /** Something is being sought; `near` is 1 on the spot. */
  | { type: 'sought'; id: string; near: number }
  | { type: 'touched'; id: string; way: Way; tool: string | null; at: Point }
  | { type: 'slipped'; id: string }
  /** Guessed wrong. */
  | { type: 'missed'; id: string; index: number }
  /** Too much pressure. */
  | { type: 'splashed'; id: string; at: Point }
  /** Something has come loose and hangs at the finger. */
  | { type: 'loaded'; id: string; index: number; at: Point }
  /** A quarter of the scraping is done. */
  | { type: 'scraped'; id: string; index: number; at: Point }
  | { type: 'beat'; good: boolean; count: number }
  | { type: 'picked'; id: string; index: number }
  | { type: 'stepDone'; id: string; step: number }
  | { type: 'solved'; id: string }
  | { type: 'funny'; tool: string; id: string }
  | { type: 'collapsed' }
  /** Up and dancing after an urgent case. */
  | { type: 'revived' }
  | { type: 'allSolved' }
  | { type: 'helpShown' };

export interface ClinicState {
  rngState: number;
  time: number;
  /** `alarm` shows what happened before an urgent case, `dance` how well it ended. */
  phase: 'title' | 'call' | 'over' | 'alarm' | 'near' | 'dance' | 'party';
  since: number;
  level: ClinicLevel;
  players: string[];
  player: number;
  patient: number;
  head: Head;
  cases: Case[];
  /** The place that is looked at closely. */
  zone: string | null;
  tray: string[];
  tool: { active: string | null; x: number; y: number; down: boolean; working: boolean };
  beat: { at: number; good: boolean; inTime: number };
  /** Patients since the last urgent case, and after how many steps somebody may faint today. */
  calm: number;
  faintAfter: number;
  /** Where to go back to after an urgent case. */
  interrupted: string | null;
  leaveAt: number;
  helpUntil: number;
  /** Somebody tapped the question mark; the help that is always on does not give riddles away. */
  asked: boolean;
  seen: Record<string, number>;
  guests: ClinicGuest[];
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlyClinicState = DeepReadonly<ClinicState>;
export type ReadonlyCase = DeepReadonly<Case>;

export const HELP_SECONDS = 6;
/** A tool that is kept on a place taps again and again. */
const TAP_AGAIN = 0.55;
export const TRAY_LIMIT = 8;
/** Let go between here and 1. */
export const GREEN_FROM = 0.55;
/** Seconds between two beats, 100 to 120 a minute with a little mercy. */
export const BEAT = { from: 0.47, to: 0.63, ideal: 0.545 } as const;
/** Seconds before or after the ring arrives. */
const RING_EXACT = 0.14;
/** Hands work here, whatever the width of the screen. */
export const DESK = { left: -345, right: 345, top: 50, bottom: 815 } as const;
const CALL_SECONDS = 0.8;
const LEAVE_SECONDS = 2;
const ALARM_SECONDS = 2;
const DANCE_SECONDS = 3;
export const PARTY_SECONDS = 1;
const REACH = 80;
const SNAP = 62;
/** So far the hand has to go on before tip and finger take turns. */
const MOVED = 40;
/** Close to the middle nothing can be turned. */
const HUB = 24;
const onSlider = (from: Point, to: Point, reach: number, x: number, y: number): boolean => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const len = Math.hypot(dx, dy);
  const far = ((x - from.x) * dx + (y - from.y) * dy) / len;
  return Math.abs((x - from.x) * dy - (y - from.y) * dx) / len <= reach && far >= -reach && far <= len + reach;
};
/** Scraped so far a thing comes loose; the rest is the way out. */
export const LOOSE = 0.6;
const DUMP = 105;
const DIAL_EXACT = 0.07;
export const SURF_EXACT = { easy: 0.14, tricky: 0.1 } as const;
/** How far speed and height are off, in halves of the field: right of the goal is too fast, below it is too low. */
export const surfOff = (pieces: readonly Readonly<Point>[], half: Point): Point => ({ x: (pieces[0]!.x - pieces[1]!.x) / half.x, y: (pieces[0]!.y - pieces[1]!.y) / half.y });
const SAMPLE = 14;
/** From here on it gets warmer. */
const EARSHOT = 260;
/** This upright is upright enough. */
export const STEADY = 0.3;
/** What makes people sway: slow, and never quite the same. */
export const windAt = (time: number): number => Math.sin(time * 1.25) * 0.78 + Math.sin(time * 0.53 + 1) * 0.32;
/** The finger is never stronger than this, so even far out it helps now and then. */
const PUSH = 0.9;
/** Where a thing is that is pulled slowly. */
export const handleOf = (c: { readonly parts: readonly number[] }, move: { readonly at: readonly Point[]; readonly to?: readonly Point[] }, i: number): Point => {
  const [a, b, k] = [move.at[i]!, move.to![i]!, c.parts[i] ?? 0];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
};

const dist = (a: Point, x: number, y: number): number => Math.hypot(a.x - x, a.y - y);

export type Hint = { kind: 'enter'; zone: string; at: Point } | { kind: 'move'; id: string; move: Move; index: number; at: Point };

export class Clinic {
  private readonly data: ClinicState;
  private readonly rng: Rng;
  private events: ClinicEvent[] = [];
  /** The thing under the finger, by place. */
  private held = -1;
  /** The finger beside the tip, and whether it does the work because the tip hits nothing. */
  private finger: Point | null = null;
  private byFinger = false;
  /** Where the last place was finished; nobody finishes the next one without moving. */
  private spot: Point = { x: 0, y: 0 };
  private doneAt: Point | null = null;
  private idle = 0;
  /** Seconds beside something everybody can see, and when the last hint was heard. */
  private astray = 0;
  private soughtAt = -9;
  /** Seconds of pressing since the finger came down. */
  private pressed = 0;
  /** The place a tapping tool is on, and since when. */
  private over = -1;
  private tapped = -1;
  private tappedAt = 0;
  /** The step the finger came down for; what comes after it is nobody's mistake. */
  private meant = '';
  private quietUntil = 0;
  private done = 0;
  private chosen: ClinicGuest | null = null;
  private readonly seats = new Seats<ClinicGuest>();
  /** The ambulance is here; nobody can be chosen now. */
  private rushed = false;
  private readonly wanted: readonly string[] | undefined;

  private readonly past: Past | undefined;

  constructor(readonly plan: Plan, seed: number, options: { ailments?: readonly string[]; past?: Past } = {}) {
    this.wanted = options.ailments;
    this.past = options.past;
    const holder = { rngState: seed >>> 0 };
    const rng = new Rng(holder);
    let head = createHead(rng);
    const adult = options.ailments?.some((id) => plan.ailments[id]?.grownUps);
    while ((adult && isChild(head.look.kind)) || (plan.children && !isChild(head.look.kind))) head = createHead(rng);
    this.data = {
      rngState: holder.rngState, time: 0, phase: 'title', since: 0, level: 'easy', players: [], player: 0, patient: 1, head, cases: [], zone: null, tray: [],
      tool: { active: null, x: 0, y: 0, down: false, working: false }, beat: { at: -9, good: false, inTime: 0 }, calm: 0, faintAfter: -1, interrupted: null, leaveAt: -1, helpUntil: -1, asked: false, seen: {}, guests: [],
    };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlyClinicState {
    return this.data;
  }

  drainEvents(): ClinicEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** The waiting room, to be kept on the device. */
  get waiting(): unknown { return this.seats.list; }

  private fillSeats(): void {
    const s = this.data;
    s.guests = this.seats.fill((others) => this.createGuest(others));
  }

  /** Somebody else, and a child where only children come. */
  private someone(last: Look): Head {
    let head = createHead(this.rng, last);
    while (this.plan.children && !isChild(head.look.kind)) head = createHead(this.rng, last);
    return head;
  }

  private createGuest(others: readonly ClinicGuest[]): ClinicGuest {
    const s = this.data;
    const head = this.someone((others.at(-1) ?? s).head.look as Look);
    return { head, ids: this.wanted ? [...this.wanted] : this.complaints(head, this.count(s.patient + 1), others.flatMap((g) => g.ids), others.map((g) => g.ids[0]!)) };
  }

  /** Somebody for the hospital's waiting room. */
  newcomer(level: ClinicState['level']): ClinicGuest {
    this.data.level = level;
    return this.createGuest([]);
  }

  /** Before the start: this one is the first patient. Returns whether they can be treated here. */
  admit(card: unknown): boolean {
    const [guest] = readSeats([copyOf(card)], (kept) => this.readGuest(kept));
    if (this.data.phase !== 'title' || !guest) return false;
    this.data.head = guest.head;
    this.chosen = guest;
    return true;
  }

  /** Whoever was kept on the device, if this profession still knows the complaints. */
  private readGuest({ head, ids }: Record<string, unknown>): ClinicGuest | null {
    const { ailments, urgent } = this.plan;
    if (!isHead(head) || (this.plan.children && !isChild(head.look.kind)) || !isListOf(Object.keys(ailments).filter((id) => id !== urgent && !(ailments[id]!.grownUps && isChild(head.look.kind))), ids)) return null;
    return new Set(ids.map((id) => ailments[id]!.zone)).size === ids.length ? { head, ids } : null;
  }

  private emit(event: ClinicEvent): void {
    this.events.push(event);
  }

  private enter(phase: ClinicState['phase']): void {
    this.data.phase = phase;
    this.data.since = this.data.time;
  }

  moveOf(c: ReadonlyCase): Move | null {
    const move = c.solved ? null : this.plan.ailments[c.id]!.moves[c.step] ?? null;
    return move?.look && (move.way === 'hold' || move.way === 'rub' || move.way === 'tap') ? { ...move, at: [move.at[c.variant % move.at.length]!] } : move;
  }

  /** The case that is being looked at. */
  get current(): Case | null {
    const { zone, cases } = this.data;
    return zone === null ? null : cases.find((c) => c.zone === zone) ?? null;
  }

  private get urgentOpen(): boolean {
    return this.data.cases.some((c) => c.id === this.plan.urgent && !c.solved);
  }

  dispatch(command: ClinicCommand): void {
    const s = this.data;
    switch (command.type) {
      case 'start': {
        if (s.phase !== 'title') return;
        s.level = command.level;
        s.players = (command.players ?? []).slice(0, 2).map((name, i) => name.trim().slice(0, 12) || this.plan.players[i]!);
        if (s.players.length === 2 && s.players[0] === s.players[1]) s.players[1] = `${s.players[1]!.slice(0, 10)} 2`;
        return this.call();
      }
      case 'level': {
        if (command.level === s.level) return;
        s.level = command.level;
        for (const c of s.cases) c.tray = this.trayFor(c.id);
        // What is in the hand stays there.
        if (s.phase === 'near') { const { active } = s.tool; s.tray = this.plan.tools.filter((t) => t === active || this.current!.tray.includes(t)); }
        return;
      }
      case 'beginTurn':
        if (s.phase === 'call' && s.time - s.since >= CALL_SECONDS) this.welcome();
        return;
      case 'nextPatient':
        if (s.phase !== 'party' || s.time - s.since < PARTY_SECONDS) return;
        s.patient++;
        if (s.players.length === 2) s.player = 1 - s.player;
        this.chosen = s.guests[command.guest ?? -1] ?? null;
        if (this.chosen) this.seats.take(this.chosen);
        s.guests = [];
        s.head = this.chosen?.head ?? this.someone(s.head.look as Look);
        return this.call();
      case 'replace':
        if (s.phase !== 'over' || s.cases.some((c) => c.step > 0 || c.solved)) return;
        this.chosen = null;
        s.head = this.someone(s.head.look as Look);
        return this.welcome();
      case 'invite':
        if (s.phase !== 'party' || s.time - s.since < PARTY_SECONDS || s.guests.length || this.rushed) return;
        this.rushed = !this.wanted && this.plan.urgent !== undefined && (s.calm >= 2 || this.rng.chance(0.3)) && this.rng.chance(0.5);
        if (this.rushed) return;
        return this.fillSeats();
      case 'everybodyOut':
        if (!s.guests.length) return;
        this.seats.clear();
        return this.fillSeats();
      case 'seat':
        this.seats.put(readSeats(command.seats, (kept) => this.readGuest(kept)));
        return;
      case 'enter':
        if (s.phase === 'over' && s.cases.some((c) => c.zone === command.zone && !c.solved)) this.approach(command.zone);
        return;
      case 'leave':
        if (s.phase === 'near' && !this.urgentOpen) this.withdraw();
        return;
      case 'takeTool':
        if (s.phase !== 'near' || !s.tray.includes(command.tool) || s.tool.active === command.tool) return;
        this.drop();
        s.tool.active = command.tool;
        return this.emit({ type: 'toolTaken', tool: command.tool });
      case 'returnTool':
        if (!s.tool.active) return;
        this.drop();
        s.tool.active = null;
        return this.emit({ type: 'toolReturned' });
      case 'pointer': return this.point(command.x, command.y, command.down, command.finger);
      case 'help':
        if (s.phase !== 'over' && s.phase !== 'near') return;
        if (command.steady) {
          if (s.helpUntil > s.time + STEADY_SECONDS * 0.9) return;
          s.helpUntil = s.time + STEADY_SECONDS;
          s.asked = false;
          return;
        }
        s.helpUntil = s.time + HELP_SECONDS;
        s.asked = true;
        return this.emit({ type: 'helpShown' });
    }
  }

  private call(): void {
    const s = this.data;
    if (s.players.length < 2) return this.welcome();
    s.cases = [];
    s.zone = null;
    this.enter('call');
    this.emit({ type: 'turnAnnounced' });
  }

  private createCase(id: string): Case {
    const { zone, variants = 1 } = this.plan.ailments[id]!;
    const c: Case = { id, zone, variant: this.rng.int(0, variants - 1), step: 0, parts: [], pieces: [], value: 0, target: 0, answers: [], tray: [], picked: {}, solved: false };
    this.begin(c);
    c.tray = this.trayFor(id);
    return c;
  }

  private trayFor(id: string): string[] {
    const { tools, ailments, urgent } = this.plan;
    const needed = [...new Set(ailments[id]!.moves.flatMap((m) => (m.tool ? [m.tool] : [])))];
    const others = this.data.level === 'easy' || id === urgent ? [] : this.rng.shuffle(tools.filter((t) => !needed.includes(t))).slice(0, Math.max(0, TRAY_LIMIT - needed.length));
    // The same tool is always in the same order.
    return tools.filter((t) => needed.includes(t) || others.includes(t));
  }

  private welcome(): void {
    const s = this.data;
    const { urgent } = this.plan;
    s.zone = null;
    s.interrupted = null;
    s.leaveAt = -1;
    s.helpUntil = -1;
    s.faintAfter = -1;
    this.done = 0;
    this.drop();
    s.tool.active = null;
    // Nobody waits longer than three patients for an urgent case, and it never comes first.
    // Whoever was chosen comes as promised and can only faint later; the ambulance does not stop at the waiting room.
    const { rushed, chosen: guest } = this;
    this.rushed = false;
    this.chosen = null;
    const rescue = !this.wanted && urgent !== undefined && s.patient > 1 && (rushed || s.calm >= 2 || this.rng.chance(guest ? 0.18 : 0.3));
    const delivered = rescue && !guest && (rushed || this.rng.chance(0.5));
    s.calm = delivered ? 0 : s.calm + 1;
    let count = guest?.ids.length ?? this.count(s.patient);
    if (delivered) count = Math.max(1, count - 1);
    const ids: string[] = [];
    if (this.wanted) ids.push(...this.wanted);
    else {
      if (delivered) ids.push(urgent);
      ids.push(...(guest?.ids.slice(0, count) ?? this.complaints(s.head, count)));
    }
    for (const id of ids) s.seen[id] = s.patient;
    s.cases = ids.map((id) => this.createCase(id));
    if (rescue && !delivered) s.faintAfter = this.rng.int(1, 2);
    this.enter('over');
    this.emit({ type: 'patientArrived', urgent: this.urgentOpen });
    if (this.urgentOpen) this.enter('alarm');
  }

  private count(patient: number): number {
    if (this.plan.count) return this.plan.count[this.data.level];
    return this.data.level === 'easy' ? Math.min(2, patient) : this.rng.int(2, 3);
  }

  /** Complaints at different places. What has not been here for the longest time comes first, `taken` ones last. */
  private complaints(head: Head, count: number, taken: readonly string[] = [], /** Main complaints of others, the very last choice. */ mains: readonly string[] = []): string[] {
    const { ailments, urgent } = this.plan;
    const { seen } = this.data;
    const age = (id: string): number => (mains.includes(id) ? 2e9 : taken.includes(id) ? 1e9 : seen[id] ?? 0);
    const all = Object.keys(ailments).filter((id) => id !== urgent && !(ailments[id]!.grownUps && isChild(head.look.kind)));
    // Whoever is here right now counts as just played.
    const order = this.past?.behind(taken, this.data.cases.map((c) => c.id), mains).order(this.rng, all) ?? this.rng.shuffle(all).sort((a, b) => age(a) - age(b));
    const zones = new Set<string>();
    return order.filter((id) => zones.size < count && !zones.has(ailments[id]!.zone) && zones.add(ailments[id]!.zone));
  }

  private approach(zone: string): void {
    const s = this.data;
    s.zone = zone;
    s.tray = [...this.current!.tray];
    this.drop();
    s.tool.active = null;
    s.leaveAt = -1;
    this.enter('near');
    this.emit({ type: 'entered', zone });
  }

  private withdraw(): void {
    const s = this.data;
    const wasUrgent = s.zone !== null && this.current?.id === this.plan.urgent;
    this.drop();
    s.tool.active = null;
    s.leaveAt = -1;
    s.zone = null;
    s.tray = [];
    if (wasUrgent) {
      this.enter('dance');
      return this.emit({ type: 'revived' });
    }
    if (s.cases.every((c) => c.solved)) {
      this.enter('party');
      return this.emit({ type: 'allSolved' });
    }
    const back = s.interrupted;
    s.interrupted = null;
    if (back !== null && s.cases.some((c) => c.zone === back && !c.solved)) return this.approach(back);
    this.enter('over');
    this.emit({ type: 'left' });
  }

  /** Prepares the current step of a case. */
  private begin(c: Case): void {
    const move = this.moveOf(c);
    if (!move) return;
    this.over = this.tapped = -1;
    c.parts = ['turn', 'beat', 'dial', 'choose', 'seek', 'balance'].includes(move.way) ? [0] : move.way === 'guess' ? Array.from({ length: move.amount }, () => 0) : move.at.map(() => 0);
    c.answers = move.way === 'guess' || move.way === 'seek' ? c.parts.map(() => (move.look ? c.variant : this.rng.int(0, move.at.length - 1))) : [];
    if (move.way === 'dig') c.target = -1;
    c.pieces = move.way === 'fit' || move.way === 'dig' ? move.at.map((p) => ({ x: p.x, y: p.y })) : move.way === 'surf' ? this.waves(move) : [];
    c.value = 0;
    if (move.way === 'beat') this.data.beat = { at: -9, good: false, inTime: 0 };
    if (move.way === 'dial') {
      c.target = this.rng.range(0.2, 0.9);
      c.value = c.target > 0.55 ? c.target - 0.5 : c.target + 0.45;
    }
  }

  /** The finger is gone, or something else begins. */
  private drop(): void {
    const { tool } = this.data;
    tool.down = false;
    tool.working = false;
    this.held = -1;
    this.over = -1;
    this.idle = 0;
    const c = this.current;
    const move = c && this.moveOf(c);
    if (!c || !move) return;
    if ((move.way === 'press' && !move.keeps) || move.way === 'seek') c.value = 0;
    if (move.way === 'pull' && !move.slow) c.parts = c.parts.map((p) => (p < 1 ? 0 : p));
  }

  private point(x: number, y: number, down: boolean, finger?: Point): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const under = finger && Number.isFinite(finger.x) && Number.isFinite(finger.y) ? { x: finger.x, y: finger.y } : null;
    const before = this.finger ?? under;
    this.finger = down ? under : null;
    if (!down || !this.data.tool.down) this.doneAt = null;
    const { tool, phase } = this.data;
    const from = { x: tool.x, y: tool.y };
    const fresh = down && !tool.down;
    if (!down) {
      if (tool.down && phase === 'near') this.letGo();
      const wrong = phase === 'near' && tool.down ? this.current : null;
      if (wrong && !wrong.solved && !this.ready(wrong)) this.laugh(wrong);
      this.drop();
      Object.assign(tool, { x, y });
      return;
    }
    Object.assign(tool, { x, y, down });
    if (phase !== 'near') return;
    const c = this.current;
    if (!c) return;
    if (fresh) {
      this.meant = `${c.id}${c.step}`;
      const at = this.pick(c, { x, y }, under);
      return this.touch(c, at.x, at.y);
    }
    // Quick fingers skip nothing.
    const way = under && before ? Math.hypot(under.x - before.x, under.y - before.y) : 0;
    const n = Math.max(1, Math.ceil(Math.max(way, Math.hypot(x - from.x, y - from.y)) / SAMPLE));
    const between = (a: Point, b: Point, k: number): Point => ({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    const { step } = c;
    for (let i = 1; i <= n && c.step === step && !c.solved && tool.down; i++) {
      const own = under && before ? between(before, under, i) : null;
      const to = this.pick(c, between(from, { x, y }, i), own);
      const last = this.byFinger ? between(before!, under!, i - 1) : between(from, { x, y }, i - 1);
      this.drag(c, last.x, last.y, to.x, to.y);
    }
  }

  /** The step, if the right thing is in the hand. */
  private ready(c: Case): Move | null {
    const move = this.moveOf(c);
    return move && (move.tool === null || move.tool === this.data.tool.active) ? move : null;
  }

  /** The tip, or the finger if only that is where something has to be done. What is held stays with the same one. */
  private pick(c: Case, tip: Point, finger: Point | null): Point {
    const move = this.ready(c);
    if (!finger || !move) this.byFinger = false;
    // Holding against something is done by the finger itself, wherever a tip would be.
    else if (move.way === 'balance' || move.way === 'surf' || move.way === 'dig') this.byFinger = true;
    else if (this.held < 0 && !(this.doneAt && dist(this.doneAt, (this.byFinger ? finger : tip).x, (this.byFinger ? finger : tip).y) < MOVED)) {
      this.doneAt = null;
      this.byFinger = !this.hits(c, move, tip) && this.hits(c, move, finger);
    }
    const { x, y } = this.byFinger ? finger! : tip;
    return (this.spot = { x, y });
  }

  private hits(c: Case, move: Move, { x, y }: Point): boolean {
    const reach = move.reach ?? REACH;
    const [first] = move.at;
    switch (move.way) {
      case 'tap': case 'rub': case 'hold': case 'pull': case 'fit': case 'press': return this.placeAt(c, move, x, y) >= 0;
      case 'sequence': case 'trace': {
        const next = move.at[c.parts.findIndex((p) => p < 1)];
        return next !== undefined && dist(next, x, y) <= reach;
      }
      case 'beat': return dist(first!, x, y) <= reach;
      case 'choose': case 'guess': return move.at.some((p) => dist(p, x, y) <= reach);
      case 'turn': { const far = dist(first!, x, y); return far >= HUB && far <= (move.reach ?? 300); }
      case 'dial': return onSlider(first!, move.to![0]!, reach, x, y);
      case 'seek': return dist(move.at[c.answers[0]!]!, x, y) <= reach;
      case 'balance': case 'surf': case 'dig': return true;
    }
  }

  /** The nearest unfinished place under the finger. */
  private placeAt(c: Case, move: Move, x: number, y: number): number {
    const reach = move.reach ?? REACH;
    let best = -1;
    let near = Infinity;
    (move.way === 'fit' ? c.pieces : move.slow ? move.at.map((_, i) => handleOf(c, move, i)) : move.at).forEach((p, i) => {
      const d = dist(p, x, y);
      if ((c.parts[i] ?? 0) < 1 && d <= reach && d < near) { best = i; near = d; }
    });
    return best;
  }

  private touch(c: Case, x: number, y: number): void {
    const s = this.data;
    const move = this.ready(c);
    if (!move) return;
    const { way, tool } = move;
    const reach = move.reach ?? REACH;
    const touched = (at: Point): void => this.emit({ type: 'touched', id: c.id, way, tool, at: { x: at.x, y: at.y } });
    switch (way) {
      case 'tap': {
        const i = this.placeAt(c, move, x, y);
        return i < 0 ? undefined : this.tap(c, move, i);
      }
      case 'dig': {
        const i = this.placeAt(c, move, x, y);
        if (i >= 0 && c.parts[i]! >= LOOSE) this.load(c, i, x, y);
        return;
      }
      case 'sequence': {
        const i = c.parts.findIndex((p) => p < 1);
        if (move.at[i] && dist(move.at[i]!, x, y) <= reach) { touched(move.at[i]!); this.grow(c, move, i, 1); }
        return;
      }
      case 'beat': {
        if (dist(move.at[0]!, x, y) > reach) return;
        const gap = s.time - s.beat.at;
        const phase = (s.time / BEAT.ideal) % 1;
        const good = move.onRing ? Math.min(phase, 1 - phase) * BEAT.ideal <= RING_EXACT : gap >= BEAT.from && gap <= BEAT.to;
        s.beat = { at: s.time, good, inTime: s.beat.inTime + (good ? 1 : 0) };
        this.emit({ type: 'beat', good, count: Math.round(c.parts[0]! * move.amount) + 1 });
        return this.grow(c, move, 0, (move.onRing && !good ? 0.35 : 1) / move.amount);
      }
      case 'choose': {
        const i = move.at.findIndex((p) => dist(p, x, y) <= reach);
        if (i < 0) return;
        c.picked[c.step] = i;
        this.emit({ type: 'picked', id: c.id, index: i });
        return this.grow(c, move, 0, 1);
      }
      case 'guess': {
        const i = move.at.findIndex((p) => dist(p, x, y) <= reach);
        if (i < 0) return;
        const round = c.parts.findIndex((p) => p < 1);
        if (c.answers[round] !== i) return this.emit({ type: 'missed', id: c.id, index: i });
        this.emit({ type: 'picked', id: c.id, index: i });
        return this.grow(c, move, round, 1);
      }
      case 'pull': case 'fit': case 'press':
        this.held = this.placeAt(c, move, x, y);
        this.pressed = 0;
        if (move.slow && this.held >= 0) c.value = c.parts[this.held]!;
        if (this.held >= 0) touched(move.way === 'fit' ? c.pieces[this.held]! : move.at[this.held]!);
        return;
      case 'dial': case 'trace': return this.drag(c, x, y, x, y);
      default: return;
    }
  }

  private tap(c: Case, move: Move, i: number): void {
    this.over = this.tapped = i;
    this.tappedAt = this.data.time;
    const { x, y } = move.at[i]!;
    this.emit({ type: 'touched', id: c.id, way: move.way, tool: move.tool, at: { x, y } });
    this.grow(c, move, i, 1 / move.amount);
  }

  private drag(c: Case, ax: number, ay: number, x: number, y: number): void {
    const move = this.ready(c);
    if (!move) return;
    const { tool } = this.data;
    const reach = move.reach ?? REACH;
    const { held } = this;
    switch (move.way) {
      case 'tap': {
        // Whoever brings a lamp or a bottle from the shelf does not lift the finger first.
        if (move.tool === null) return;
        const i = this.placeAt(c, move, x, y);
        if (i < 0) this.over = -1;
        else if (i !== this.over) {
          // Trembling at the edge is not tapping.
          if (i !== this.tapped || this.data.time - this.tappedAt > TAP_AGAIN) this.tap(c, move, i);
          else this.over = i;
        }
        return;
      }
      case 'rub': {
        const i = this.placeAt(c, move, (ax + x) / 2, (ay + y) / 2);
        if (i < 0) return;
        tool.working = true;
        this.idle = 0;
        return this.grow(c, move, i, Math.hypot(x - ax, y - ay) / move.amount);
      }
      case 'dig': {
        tool.working = true;
        this.idle = 0;
        if (held >= 0) {
          c.pieces[held] = { x, y };
          if (dist(move.to![held]!, x, y) > DUMP) return;
          c.target = -1;
          return this.grow(c, move, held, 1);
        }
        const i = this.placeAt(c, move, x, y);
        if (i < 0) return;
        const at = move.at[i]!;
        // Any scratching loosens it; how far one has gone round turns the finger.
        const change = Math.atan2(y - at.y, x - at.x) - Math.atan2(ay - at.y, ax - at.x);
        c.value += Math.atan2(Math.sin(change), Math.cos(change));
        const before = Math.floor((c.parts[i]! / LOOSE) * 4);
        c.parts[i] = Math.min(LOOSE, c.parts[i]! + (Math.hypot(x - ax, y - ay) / move.amount) * LOOSE);
        if (Math.floor((c.parts[i]! / LOOSE) * 4) > before) this.emit({ type: 'scraped', id: c.id, index: i, at: { x, y } });
        if (c.parts[i]! >= LOOSE) this.load(c, i, x, y);
        return;
      }
      case 'trace':
        for (let i = c.parts.findIndex((p) => p < 1); i >= 0 && i < c.parts.length && c.step >= 0 && dist(move.at[i]!, x, y) <= reach; i++) {
          tool.working = true;
          this.idle = 0;
          this.grow(c, move, i, 1);
          if (this.ready(c) !== move) return;
        }
        return;
      case 'turn': {
        const { x: cx, y: cy } = move.at[0]!;
        // Close to the middle every direction is a circle.
        if (Math.hypot(x - cx, y - cy) < HUB || Math.hypot(x - cx, y - cy) > (move.reach ?? 300)) return;
        const change = Math.atan2(y - cy, x - cx) - Math.atan2(ay - cy, ax - cx);
        const turn = Math.abs(((change + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / (Math.PI * 2);
        if (turn === 0) return;
        tool.working = true;
        this.idle = 0;
        return this.grow(c, move, 0, Math.min(turn, 0.2) / move.amount);
      }
      case 'pull': {
        // A slow thing is also taken by a finger that comes across it.
        if (held < 0 && move.slow) { this.held = this.placeAt(c, move, x, y); if (this.held >= 0) c.value = c.parts[this.held]!; return; }
        if (held < 0) return;
        if (move.free) {
          tool.working = true;
          this.idle = 0;
          return this.grow(c, move, held, Math.hypot(x - ax, y - ay) / move.amount);
        }
        const [from, to] = [move.at[held]!, move.to![held]!];
        const [dx, dy] = [to.x - from.x, to.y - from.y];
        const far = ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy);
        if (move.slow) { c.value = Math.max(0, Math.min(1, far)); return; }
        tool.working = true;
        this.idle = 0;
        c.parts[held] = Math.max(0, Math.min(0.999, far));
        if (far >= 0.97) this.grow(c, move, held, 1);
        return;
      }
      case 'fit': {
        if (held < 0) return;
        tool.working = true;
        this.idle = 0;
        c.pieces[held] = { x: Math.max(DESK.left, Math.min(DESK.right, x)), y: Math.max(DESK.top, Math.min(DESK.bottom, y)) };
        const goal = move.to![held]!;
        if (dist(goal, x, y) > (move.snap ?? SNAP)) return;
        c.pieces[held] = { x: goal.x, y: goal.y };
        return this.grow(c, move, held, 1);
      }
      case 'dial': {
        const [from, to] = [move.at[0]!, move.to![0]!];
        const [dx, dy] = [to.x - from.x, to.y - from.y];
        const len = Math.hypot(dx, dy);
        const far = ((x - from.x) * dx + (y - from.y) * dy) / len;
        // Wandering off the slider a little is fine once it is held.
        if (this.held < 0 && !onSlider(from, to, reach, x, y)) return;
        this.held = 0;
        tool.working = true;
        this.idle = 0;
        c.value = Math.max(0, Math.min(1, far / len));
        return;
      }
      default: return;
    }
  }

  /** Now it sticks to the finger. */
  private load(c: Case, i: number, x: number, y: number): void {
    this.held = i;
    c.target = i;
    c.pieces[i] = { x, y };
    this.emit({ type: 'loaded', id: c.id, index: i, at: { x, y } });
  }
  private letGo(): void {
    const c = this.current;
    const move = c && this.ready(c);
    if (!c || !move || this.held < 0) return;
    if (move.way === 'press') {
      if (c.value >= GREEN_FROM) this.grow(c, move, this.held, 1);
      // A short tap was not meant to press anything.
      else if (this.pressed > 0.25) this.emit({ type: 'slipped', id: c.id });
    } else if (move.way === 'dial') {
      if (Math.abs(c.value - c.target) <= DIAL_EXACT) this.grow(c, move, 0, 1);
      else this.emit({ type: 'slipped', id: c.id });
    } else if (((move.way === 'pull' && !move.slow) || move.way === 'dig') && c.parts[this.held]! < 1) this.emit({ type: 'slipped', id: c.id });
  }

  private grow(c: Case, move: Move, i: number, by: number): void {
    const s = this.data;
    c.parts[i] = Math.min(1, c.parts[i]! + by);
    if (c.parts[i]! < 1 - 1e-6) return;
    c.parts[i] = 1;
    this.held = -1;
    this.doneAt = this.spot;
    c.value = move.way === 'dial' ? c.target : 0;
    const at = move.to?.[i] ?? move.at[move.way === 'seek' ? c.answers[0]! : Math.min(i, move.at.length - 1)]!;
    this.emit({ type: 'partDone', id: c.id, way: move.way, tool: move.tool, index: i, at: { x: at.x, y: at.y } });
    if (c.parts.some((p) => p < 1)) return;
    this.emit({ type: 'stepDone', id: c.id, step: c.step });
    s.tool.working = false;
    c.step++;
    this.done++;
    if (this.moveOf(c)) {
      this.begin(c);
      // The bare finger comes next, so the hand puts its tool down.
      if (this.moveOf(c)!.tool === null) s.tool.active = null;
      if (s.faintAfter > 0 && this.done >= s.faintAfter) this.faint();
      return;
    }
    c.solved = true;
    s.tool.active = null;
    s.leaveAt = s.time + LEAVE_SECONDS;
    this.emit({ type: 'solved', id: c.id });
  }

  private faint(): void {
    const s = this.data;
    const id = this.plan.urgent!;
    s.faintAfter = -1;
    s.calm = 0;
    s.interrupted = s.zone;
    s.cases.push(this.createCase(id));
    this.drop();
    s.tool.active = null;
    s.zone = null;
    s.tray = [];
    this.enter('alarm');
    this.emit({ type: 'collapsed' });
  }

  /** Something funny about the wrong tool, but not all the time. */
  private laugh(c: Case): void {
    const s = this.data;
    if (!s.tool.active || s.time < this.quietUntil || this.meant !== `${c.id}${c.step}`) return;
    this.quietUntil = s.time + 2.4;
    this.emit({ type: 'funny', tool: s.tool.active, id: c.id });
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    this.sway();
    this.surf();
    this.settle();
    if (s.phase === 'alarm' && s.time - s.since > ALARM_SECONDS) return this.approach(this.plan.ailments[this.plan.urgent!]!.zone);
    if (s.phase === 'dance' && s.time - s.since > DANCE_SECONDS) return this.withdraw();
    if (s.phase !== 'near') return;
    if (s.leaveAt >= 0) {
      if (s.time >= s.leaveAt) this.withdraw();
      return;
    }
    const { tool } = s;
    const c = this.current;
    if (!c || !tool.down) return;
    const move = this.ready(c);
    const at = this.pick(c, tool, this.finger);
    if (move?.way === 'hold') {
      const i = this.placeAt(c, move, at.x, at.y);
      tool.working = i >= 0;
      if (i >= 0) { this.idle = 0; return this.grow(c, move, i, STEP / move.amount); }
    } else if (move?.way === 'tap' && move.tool !== null && this.over >= 0) {
      if (s.time - this.tappedAt > TAP_AGAIN && this.placeAt(c, move, at.x, at.y) === this.over) this.tap(c, move, this.over);
    } else if (move?.way === 'seek') {
      this.seek(c, move, dist(move.at[c.answers[0]!]!, at.x, at.y));
    } else if (move?.slow && this.held >= 0) {
      const part = c.parts[this.held]!;
      tool.working = c.value > part;
      if (!tool.working) return;
      this.idle = 0;
      c.parts[this.held] = Math.min(c.value, part + STEP / move.amount, 0.999);
      if (c.parts[this.held]! >= 0.97) this.grow(c, move, this.held, 1);
    } else if (move?.way === 'press' && this.held >= 0) {
      tool.working = true;
      this.pressed += STEP;
      c.value += STEP / move.amount;
      if (c.value < 1) return;
      const spot = move.at[this.held]!;
      this.emit({ type: 'splashed', id: c.id, at: { x: spot.x, y: spot.y } });
      return this.grow(c, move, this.held, 1);
    } else if (!move && tool.active) {
      // The wrong tool: nothing breaks, but there is something to laugh about.
      this.idle += STEP;
      if (this.idle > 0.6) this.laugh(c);
    } else if ((this.idle += STEP) > 0.12) tool.working = false;
  }

  /** Whoever stands on one leg sways all the time, with a finger or without, and never falls. */
  private sway(): void {
    const c = this.current;
    const move = c && this.moveOf(c);
    if (!c || move?.way !== 'balance' || this.data.phase !== 'near') return;
    const { tool, time } = this.data;
    const push = tool.down ? Math.max(-PUSH, Math.min(PUSH, (this.spot.x - move.at[0]!.x) / (move.reach ?? REACH))) : 0;
    c.value += (Math.max(-1, Math.min(1, windAt(time) + push)) - c.value) * Math.min(1, STEP * 5);
    if (!tool.down) return;
    tool.working = true;
    this.idle = 0;
    if (Math.abs(c.value) < STEADY) this.grow(c, move, 0, STEP / move.amount);
  }

  /** Where the wave is and where it has to go, never close together at the beginning. */
  private waves(move: Move): Point[] {
    const [{ x, y }, half] = [move.at[0]!, move.to![0]!];
    const side = (): number => (this.rng.chance(0.5) ? 1 : -1) * this.rng.range(0.35, 0.8);
    const [a, b] = [side(), side()];
    return [{ x: x - Math.sign(a) * half.x * 0.55, y: y - Math.sign(b) * half.y * 0.55 }, { x: x + a * half.x, y: y + b * half.y }];
  }
  private surf(): void {
    const c = this.current;
    const move = c && this.moveOf(c);
    if (!c || move?.way !== 'surf' || this.data.phase !== 'near') return;
    const { tool, level } = this.data;
    const now = c.pieces[0]!;
    const [mid, half] = [move.at[0]!, move.to![0]!];
    if (tool.down) for (const k of ['x', 'y'] as const) now[k] += (Math.max(mid[k] - half[k], Math.min(mid[k] + half[k], this.spot[k])) - now[k]) * Math.min(1, STEP * 7);
    const off = surfOff(c.pieces, half);
    // 0 only as long as nobody has touched it.
    c.value = tool.down || c.value > 0 ? Math.max(0.01, 1 - Math.hypot(off.x, off.y) / 1.2) : 0;
    // Once caught the wave carries a little.
    const near = SURF_EXACT[level] * (c.parts[0]! > 0 ? 1.3 : 1);
    if (tool.down) { tool.working = true; this.idle = 0; }
    if (tool.down && Math.abs(off.x) < near && Math.abs(off.y) < near) return this.grow(c, move, 0, STEP / move.amount);
    c.parts[0] = Math.max(0, c.parts[0]! - (STEP / move.amount) * 0.8);
  }

  /** What was let go on the way slips back to where it was, still loose. */
  private settle(): void {
    const c = this.current;
    const move = c && this.moveOf(c);
    if (!c || move?.way !== 'dig' || this.held >= 0) return;
    c.target = -1;
    c.pieces = move.at.map((p) => ({ x: p.x, y: p.y }));
  }

  /** One moment of looking for the right spot, `far` away from it. */
  private seek(c: Case, move: Move, far: number): void {
    const s = this.data;
    s.tool.working = true;
    this.idle = 0;
    c.value = Math.max(0, 1 - far / EARSHOT);
    if (far <= (move.reach ?? REACH)) {
      this.astray = 0;
      return this.grow(c, move, 0, STEP / move.amount);
    }
    // A short slip does not cost everything.
    c.parts[0] = Math.max(0, c.parts[0]! - STEP / move.amount / 2);
    if (move.strict) {
      this.astray += STEP;
      if (this.astray < 1.1 || far > EARSHOT) return;
      this.astray = -2;
      return this.emit({ type: 'missed', id: c.id, index: -1 });
    }
    if (s.time < this.soughtAt + 0.62 - c.value * 0.5) return;
    this.soughtAt = s.time;
    this.emit({ type: 'sought', id: c.id, near: c.value });
  }

  /** What to do next. The help, the note and the test player all follow it. */
  next(): Hint | null {
    const s = this.data;
    if (s.phase === 'over') {
      const c = s.cases.find((entry) => !entry.solved && entry.step > 0) ?? s.cases.find((entry) => !entry.solved);
      return c ? { kind: 'enter', zone: c.zone, at: this.plan.zones[c.zone]!.at } : null;
    }
    const c = s.phase === 'near' ? this.current : null;
    const move = c && this.moveOf(c);
    if (!c || !move) return null;
    const index = move.way === 'dig' && this.held >= 0 ? this.held : Math.max(0, c.parts.findIndex((p) => p < 1));
    const [from, to] = [move.at[0]!, move.to?.[0]];
    const at = move.way === 'dig' ? (this.held >= 0 ? move.to! : move.at)[index]! : move.way === 'surf' ? c.pieces[1]! : move.way === 'balance' ? { x: from.x - windAt(s.time) * (move.reach ?? REACH), y: from.y } : move.way === 'fit' ? c.pieces[index]! : move.way === 'dial' ? { x: from.x + (to!.x - from.x) * c.value, y: from.y + (to!.y - from.y) * c.value } : move.way === 'guess' || move.way === 'seek' ? move.at[c.answers[index]!]! : move.slow ? handleOf(c, move, index) : move.at[index]!;
    return { kind: 'move', id: c.id, move, index, at };
  }
}
