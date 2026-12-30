import type { Point } from './geometry';
import type { Past } from './recent';
import { Rng } from './rng';
import { STEADY_SECONDS, STEP } from './stepper';
import { BLUSHES, CHOICES, choiceOf, DYES, LIPS, SALON_TOOLS, SALON_TRAYS, SHADOWS, type SalonTool, trayOf } from './salon-content';
import {
  BEARD_SHAPES, type BeardShape, FACE_PARTS, type FacePart, type Hairdo, type Head, LEAST_FOR_HAIRDO, LOCK_REACH, type Lock, type Paint, SPOTS, type Spot, STUBBLE,
  type View, createHead, hang, inShape, lockAt, locksAt, partBox, spotPoint, tuftPoint,
} from './salon-head';
import { Seats, copyOf, isHead, readSeats } from './seats';
import { type Task, type Wish, createWishes, fulfilled, isWish, suits, guardLength, taskFor, wishId } from './salon-wishes';

export type SalonLevel = 'easy' | 'tricky';
export type SalonMood = 'pain' | 'calm' | 'happy' | 'shocked' | 'giggle' | 'wet';
/** Why a tool did nothing. */
export type Refusal = 'tooShort' | 'tooWet' | 'tooDry' | 'notHere' | 'taken' | 'shielded' | 'noBeard';

export type SalonCommand =
  /** Another level in the middle of a visit. */
  | { type: 'level'; level: SalonLevel }
  | { type: 'start'; level: SalonLevel; players?: readonly string[] }
  | { type: 'beginTurn' }
  | { type: 'takeTool'; tool: SalonTool }
  | { type: 'returnTool' }
  | { type: 'choose'; choice: number }
  | { type: 'turnTray'; direction: 1 | -1 }
  | { type: 'look'; view: View }
  /** Where the tip works; `finger` is where it is held, if that is somewhere else. `aside`: the tip is over the shelf and does nothing. */
  | { type: 'pointer'; x: number; y: number; down: boolean; finger?: Point; aside?: boolean }
  /** `steady` is the help that is always on. */
  | { type: 'help'; steady?: boolean }
  | { type: 'finish' }
  /** Three people for the waiting room; the choice comes with the next customer. */
  | { type: 'invite' }
  | { type: 'everybodyOut' }
  | { type: 'seat'; seats: unknown }
  | { type: 'nextCustomer'; guest?: number };

export type SalonEvent =
  | { type: 'started' }
  | { type: 'turnAnnounced' }
  | { type: 'customerArrived' }
  | { type: 'toolTaken'; tool: SalonTool }
  | { type: 'toolReturned' }
  | { type: 'chosen' }
  | { type: 'trayTurned'; direction: 1 | -1 }
  | { type: 'viewTurned'; view: View }
  | { type: 'cut'; x: number; y: number; color: number; amount: number; tool: SalonTool }
  | { type: 'styled'; hairdo: Hairdo; x: number; y: number }
  | { type: 'rolled' | 'pinned' | 'combed' | 'dyed'; x: number; y: number }
  | { type: 'jewelled'; spot: Spot; on: boolean }
  | { type: 'stencilled'; shape: BeardShape | null }
  | { type: 'refused'; reason: Refusal; tool: SalonTool }
  | { type: 'tickled'; where: 'eye' | 'ear' | 'face' }
  | { type: 'wishDone'; wish: number }
  | { type: 'allDone' }
  | { type: 'notYet' }
  | { type: 'helpShown' }
  | { type: 'partyStarted'; stars: number };

export interface SalonState {
  rngState: number;
  time: number;
  phase: 'title' | 'style' | 'party';
  level: SalonLevel;
  players: string[];
  player: number;
  announcing: boolean;
  announcedAt: number;
  customer: number;
  arrivedAt: number;
  head: Head;
  wishes: { wish: Wish; progress: number }[];
  view: View;
  tray: number;
  choices: Record<string, number>;
  stencil: BeardShape | null;
  tool: { active: SalonTool | null; x: number; y: number; down: boolean; working: boolean };
  mood: SalonMood;
  moodUntil: number;
  /** Until when help is shown. */
  helpUntil: number;
  /** Until when a second tap on "done" ends the visit although wishes are open. */
  warnedUntil: number;
  stars: number;
  partyAt: number;
  /** Who sits in the waiting room. */
  guests: { head: Head; wishes: Wish[] }[];
}

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export type ReadonlySalonState = DeepReadonly<SalonState>;

const CALL_SECONDS = 0.8;
export const HELP_SECONDS = 6;
const WARN_SECONDS = 6;
const REFUSE_SECONDS = 1.6;
const SNIP_SECONDS = 0.22;
/** Reach of the tools in scene units. */
const REACH = { spray: 92, shampoo: 70, blower: 100, scissors: 42, clipper: 58, comb: 56, tonic: 80, dye: 50, shaver: 44, beard: 60 } as const;
/** Seconds until a hairdo is finished. */
const HAIRDO_SECONDS: Partial<Record<SalonTool, { hairdo: Hairdo; seconds: number }>> = {
  iron: { hairdo: 'curl', seconds: 0.7 }, braider: { hairdo: 'braid', seconds: 0.8 }, dreader: { hairdo: 'dread', seconds: 0.8 }, knotter: { hairdo: 'knot', seconds: 0.7 },
};
const JEWEL_REACH = 74;
const WET = 0.35;

/** The hair salon without browser or graphics. */
/** So far the hand has to go on before tip and finger take turns. */
const MOVED = 40;
/** Whether this make-up belongs there. */
const paints = (tool: SalonTool, part: FacePart): boolean => (tool === 'lipstick' ? part === 'lips' : part.startsWith(tool === 'blush' ? 'cheek' : 'eye'));

interface SalonGuest { head: Head; wishes: Wish[] }
const readGuest = ({ head, wishes }: Record<string, unknown>): SalonGuest | null => (isHead(head) && Array.isArray(wishes) && wishes.length > 0 && wishes.every(isWish) ? { head, wishes } : null);

export class Salon {
  private readonly data: SalonState;
  private readonly rng: Rng;
  private events: SalonEvent[] = [];
  private snipAt = 0;
  /** The finger beside the tip. */
  private finger: Point | null = null;
  private byFinger = false;
  private aside = false;
  /** Where the tip was when a lock got finished. */
  private doneAt: Point | null = null;
  private refusedAt = -9;
  private tickledAt = -9;
  /** Lock under the finger that was finished in this stroke; it must be left before the tool works on it again. */
  private finished = -1;
  private readonly wanted: readonly Wish[] | undefined;
  private readonly past: Past | undefined;
  private readonly seats = new Seats<SalonGuest>();
  /** Wishes of somebody who was sent here. */
  private first: readonly Wish[] | undefined;

  constructor(seed: number, options: { wishes?: readonly Wish[]; fitting?: boolean; past?: Past } = {}) {
    this.wanted = options.wishes;
    this.past = options.past;
    const holder = { rngState: seed >>> 0 };
    const rng = new Rng(holder);
    let head = createHead(rng);
    // Somebody whose wish is not fulfilled yet, and can be.
    if (options.fitting && options.wishes) for (let i = 0; i < 300 && !options.wishes.every((wish) => suits(wish, head)); i++) head = createHead(rng);
    this.data = {
      rngState: holder.rngState, time: 0, phase: 'title', level: 'easy', players: [], player: 0, announcing: false, announcedAt: 0,
      customer: 1, arrivedAt: 0, head, wishes: [], view: 'front', tray: 0, choices: {}, stencil: null,
      tool: { active: null, x: 0, y: 0, down: false, working: false }, mood: 'calm', moodUntil: 0, helpUntil: -1, warnedUntil: -1, stars: 0, partyAt: 0, guests: [],
    };
    this.rng = new Rng(this.data);
  }

  get state(): ReadonlySalonState {
    return this.data;
  }

  drainEvents(): SalonEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** The waiting room, to be kept on the device. */
  get waiting(): unknown { return this.seats.list; }

  private fillSeats(): void {
    const s = this.data;
    s.guests = this.seats.fill((others) => this.createGuest((others.at(-1) ?? s).head.look, others));
  }

  private createGuest(previous: Head['look'], others: readonly SalonGuest[] = []): SalonGuest {
    const head = createHead(this.rng, previous);
    const past = this.past?.behind(others.flatMap((g) => g.wishes.map(wishId)), this.data.wishes.map((w) => wishId(w.wish as Wish)));
    return { head, wishes: this.wanted ? [...this.wanted] : createWishes(this.rng, head, this.count(this.data.customer + 1), past) };
  }

  /** Somebody for the hospital's waiting room. */
  newcomer(level: SalonState['level']): SalonGuest {
    this.data.level = level;
    return this.createGuest(this.data.head.look);
  }

  /** Before the start: this one is the first customer. Returns whether their wishes can be read. */
  admit(card: unknown): boolean {
    const [guest] = readSeats([copyOf(card)], readGuest);
    if (this.data.phase !== 'title' || !guest) return false;
    this.data.head = guest.head;
    this.first = guest.wishes;
    return true;
  }

  private emit(event: SalonEvent): void {
    this.events.push(event);
  }

  dispatch(command: SalonCommand): void {
    const s = this.data;
    if (command.type === 'level') {
      if (command.level === s.level) return;
      s.level = command.level;
      if (s.phase === 'style') this.autoTray();
      return;
    }
    if (command.type === 'seat') {
      this.seats.put(readSeats(command.seats, readGuest));
      return;
    }
    if (command.type === 'start') {
      if (s.phase !== 'title') return;
      s.level = command.level;
      s.players = (command.players ?? []).slice(0, 2).map((name, i) => name.trim().slice(0, 12) || ['Schnippel', 'Lockenkopf'][i]!);
      if (s.players.length === 2 && s.players[0] === s.players[1]) s.players[1] = `${s.players[1]!.slice(0, 10)} 2`;
      this.emit({ type: 'started' });
      return this.welcome(this.first);
    }
    if (s.announcing) {
      if (command.type !== 'beginTurn' || s.time - s.announcedAt < CALL_SECONDS) return;
      s.announcing = false;
      s.arrivedAt = s.time;
      return this.emit({ type: 'customerArrived' });
    }
    if (s.phase === 'party') {
      if (command.type === 'nextCustomer' && s.time - s.partyAt > 1) this.nextCustomer(command.guest);
      if (command.type === 'invite' && s.time - s.partyAt > 1 && !s.guests.length) this.fillSeats();
      if (command.type === 'everybodyOut' && s.guests.length) {
        this.seats.clear();
        this.fillSeats();
      }
      return;
    }
    if (s.phase !== 'style') return;
    switch (command.type) {
      case 'takeTool':
        if (!SALON_TOOLS.includes(command.tool) || s.tool.active === command.tool) return;
        s.tool = { ...s.tool, active: command.tool, down: false, working: false };
        // The stencil would only be in the way of the brushes.
        if (s.stencil && ['shadow', 'liner', 'mascara', 'blush', 'lipstick', 'pad'].includes(command.tool)) {
          s.stencil = null;
          this.emit({ type: 'stencilled', shape: null });
        }
        return this.emit({ type: 'toolTaken', tool: command.tool });
      case 'returnTool':
        if (!s.tool.active) return;
        s.tool = { ...s.tool, active: null, down: false, working: false };
        return this.emit({ type: 'toolReturned' });
      case 'choose': {
        const { active } = s.tool;
        if (!active || !Number.isInteger(command.choice) || command.choice < 0 || command.choice >= (CHOICES[active] ?? 0)) return;
        s.choices[active] = command.choice;
        return this.emit({ type: 'chosen' });
      }
      case 'turnTray':
        s.tray = (s.tray + command.direction + SALON_TRAYS.length) % SALON_TRAYS.length;
        return this.emit({ type: 'trayTurned', direction: command.direction });
      case 'look':
        if (s.view === command.view) return;
        s.view = command.view;
        s.tool.down = s.tool.working = false;
        return this.emit({ type: 'viewTurned', view: command.view });
      case 'pointer': return this.point(command.x, command.y, command.down, command.finger, command.aside);
      case 'help':
        if (command.steady) return void (s.helpUntil = Math.max(s.helpUntil, s.time + STEADY_SECONDS));
        s.helpUntil = s.time + HELP_SECONDS;
        return this.emit({ type: 'helpShown' });
      case 'finish': return this.finish();
    }
  }

  private count(customer: number): number { return this.data.level === 'easy' ? Math.min(3, 1 + customer) : Math.min(5, 3 + customer); }

  private welcome(chosen?: readonly Wish[]): void {
    const s = this.data;
    s.phase = 'style';
    s.arrivedAt = s.time;
    s.wishes = (this.wanted ?? chosen ?? createWishes(this.rng, s.head, this.count(s.customer), this.past)).map((wish) => ({ wish, progress: fulfilled(wish, s.head) }));
    this.autoTray();
    if (s.players.length === 2) {
      s.announcing = true;
      s.announcedAt = s.time;
      this.emit({ type: 'turnAnnounced' });
    } else this.emit({ type: 'customerArrived' });
  }

  private nextCustomer(guest = -1): void {
    const s = this.data;
    const chosen = s.guests[guest];
    if (chosen) this.seats.take(chosen);
    s.customer++;
    if (s.players.length === 2) s.player = 1 - s.player;
    Object.assign(s, { guests: [], head: chosen?.head ?? createHead(this.rng, s.head.look), view: 'front', stencil: null, mood: 'calm', moodUntil: 0, helpUntil: -1, warnedUntil: -1, choices: {} });
    this.welcome(chosen?.wishes);
  }

  private finish(): void {
    const s = this.data;
    const open = s.wishes.filter((w) => w.progress < 1).length;
    if (open && s.time > s.warnedUntil) {
      s.warnedUntil = s.time + WARN_SECONDS;
      return this.emit({ type: 'notYet' });
    }
    s.stars = open === 0 ? 3 : s.wishes.length - open >= s.wishes.length / 2 ? 2 : 1;
    s.phase = 'party';
    s.partyAt = s.time;
    s.view = 'front';
    s.stencil = null;
    s.mood = 'happy';
    s.moodUntil = Infinity;
    s.tool = { ...s.tool, active: null, down: false, working: false };
    // Nobody leaves with rollers in the hair.
    for (const lock of s.head.locks) if (lock.roller) Object.assign(lock, { roller: false, hairdo: 'curl', rolled: true });
    this.emit({ type: 'partyStarted', stars: s.stars });
  }

  private get choice(): number {
    const { active } = this.data.tool;
    return active ? choiceOf(this.data.choices, active) : 0;
  }

  private feel(mood: SalonMood, seconds: number): void {
    this.data.mood = mood;
    this.data.moodUntil = this.data.time + seconds;
  }

  private refuse(reason: Refusal): void {
    const s = this.data;
    if (s.time - this.refusedAt < REFUSE_SECONDS) return;
    this.refusedAt = s.time;
    this.emit({ type: 'refused', reason, tool: s.tool.active! });
  }

  private tickle(where: 'eye' | 'ear' | 'face'): void {
    const s = this.data;
    if (s.time - this.tickledAt < REFUSE_SECONDS) return;
    this.tickledAt = s.time;
    this.feel(where === 'face' ? 'giggle' : 'shocked', 1.2);
    this.emit({ type: 'tickled', where });
  }

  /**
   * The tip, or the finger if only that is where this tool has something to do on a single place.
   * Hair is only cut, coloured and combed by the tip. Null if the tip is over the shelf and the finger has nothing to do.
   */
  private pick(tool: SalonTool): Point | null {
    const { finger, doneAt } = this;
    const { x, y } = this.data.tool;
    if (!finger) this.byFinger = false;
    // Nobody finishes the next lock without moving on.
    else if (!doneAt || Math.hypot(x - doneAt.x, y - doneAt.y) > MOVED) {
      this.doneAt = null;
      this.byFinger = (this.aside || !this.hits(tool, { x, y })) && this.hits(tool, finger);
    }
    return this.byFinger ? finger : this.aside ? null : { x, y };
  }

  /** Whether the tool can do something right here. */
  private hits(tool: SalonTool, { x, y }: Point): boolean {
    const { head, view } = this.data;
    const hit = lockAt(head, view, x, y);
    const lock = hit && head.locks[hit.index]!;
    const free = lock !== null && hit!.index !== this.finished && !lock.roller && lock.hairdo === 'loose';
    switch (tool) {
      case 'ring': case 'stud': {
        const spot = this.spotAt(x, y);
        const old = spot && head.jewels[spot];
        return spot !== null && !(old?.kind === tool && old.style === this.choice);
      }
      case 'pin': return lock !== null && lock.length > STUBBLE && !lock.roller && lock.pin !== this.choice;
      case 'roller': return free && lock!.length >= LEAST_FOR_HAIRDO * 0.6 && lock!.wet >= WET;
      case 'iron': return free && lock!.length >= LEAST_FOR_HAIRDO * 0.6 && lock!.wet < 0.25;
      case 'braider': case 'dreader': case 'knotter': return free && lock!.length >= LEAST_FOR_HAIRDO;
      case 'shadow': case 'liner': case 'mascara': case 'blush': case 'lipstick': return FACE_PARTS.some((part) => paints(tool, part) && this.isOn(part, x, y, 1.25));
      default: return false;
    }
  }

  private spotAt(x: number, y: number): Spot | null {
    const { head, view } = this.data;
    const near = SPOTS.map((spot) => ({ spot, p: spotPoint(head.look, spot, view) })).filter(({ p }) => p)
      .map(({ spot, p }) => ({ spot, d: Math.hypot(p!.x - x, p!.y - y) })).sort((a, b) => a.d - b.d)[0];
    return near && near.d <= JEWEL_REACH ? near.spot : null;
  }

  private point(x: number, y: number, down: boolean, finger?: Point, aside = false): void {
    const { tool } = this.data;
    const pressed = down && !tool.down;
    this.aside = aside;
    Object.assign(tool, { x, y, down: down && tool.active !== null });
    this.finger = tool.down && finger && Number.isFinite(finger.x) && Number.isFinite(finger.y) ? { x: finger.x, y: finger.y } : null;
    if (!tool.down) {
      tool.working = false;
      this.finished = -1;
      this.doneAt = null;
    } else if (pressed) {
      this.snipAt = 0;
      this.finished = -1;
      const at = this.pick(tool.active!);
      if (at) this.tap(at.x, at.y);
      // Even the shortest touch snips once.
      if (tool.active === 'scissors' && !aside) this.work('scissors', x, y);
      this.checkWishes();
    }
  }

  /** Things that happen once per touch. */
  private tap(x: number, y: number): void {
    const s = this.data;
    const { head, view } = s;
    const { active } = s.tool;
    if (active === 'ring' || active === 'stud') {
      const spot = this.spotAt(x, y);
      if (!spot) return this.refuse('notHere');
      const old = head.jewels[spot];
      const same = old?.kind === active && old.style === this.choice;
      head.jewels[spot] = same ? null : { kind: active, style: this.choice };
      this.emit({ type: 'jewelled', spot, on: !same });
    } else if (active === 'pin') {
      const hit = lockAt(head, view, x, y);
      if (!hit) return this.refuse('notHere');
      const lock = head.locks[hit.index]!;
      if (lock.length <= STUBBLE) return this.refuse('tooShort');
      if (lock.roller) return this.refuse('taken');
      lock.pin = lock.pin === this.choice ? null : this.choice;
      this.emit({ type: 'pinned', x, y });
    } else if (active === 'stencil') {
      if (view === 'back' || y < 380 || y > 830 || Math.abs(x) > 340) return this.refuse('notHere');
      if (!s.stencil && !head.beard.some((t) => t.length > 0.1)) return this.refuse('noBeard');
      const shape = BEARD_SHAPES[this.choice]!;
      s.stencil = s.stencil === shape ? null : shape;
      this.emit({ type: 'stencilled', shape: s.stencil });
    }
  }

  tick(): void {
    const s = this.data;
    s.time += STEP;
    if (s.phase !== 'style' || s.announcing) return;
    if (s.mood !== 'calm' && s.time > s.moodUntil) s.mood = 'calm';
    if (!s.tool.down || !s.tool.active) return;
    const at = this.pick(s.tool.active);
    s.tool.working = at !== null && this.work(s.tool.active, at.x, at.y);
    this.checkWishes();
  }

  /** Lets the tool act for one step; returns whether it found something to do. */
  private work(tool: SalonTool, x: number, y: number): boolean {
    const s = this.data;
    const { head, view } = s;
    const near = (reach: number): Lock[] => locksAt(head, view, x, y, reach).map((h) => head.locks[h.index]!);
    const eye = (['eyeLeft', 'eyeRight'] as const).some((part) => this.isOn(part, x, y, 0.9));
    switch (tool) {
      case 'spray': case 'blower': {
        const locks = near(REACH[tool]);
        const spray = tool === 'spray';
        if (this.isOn('eyeLeft', x, y, 1.1) || this.isOn('eyeRight', x, y, 1.1) || this.isOn('lips', x, y, 1.1)) this.feel(spray ? 'wet' : 'shocked', 0.3);
        for (const lock of locks) {
          const wet = lock.wet;
          lock.wet = Math.min(1, Math.max(0, wet + (spray ? 2.4 : -1.5) * STEP));
          if (spray) {
            // Only shampoo loosens the dirt, the water takes both away.
            if (lock.foam > 0) lock.dirt = Math.max(0, lock.dirt - 2.4 * STEP);
            if (lock.dirt <= 0) lock.foam = Math.max(0, lock.foam - 2.4 * STEP);
          } else if (lock.roller && wet > 0 && lock.wet === 0) {
            Object.assign(lock, { roller: false, hairdo: 'curl', rolled: true, work: 0 });
            this.emit({ type: 'styled', hairdo: 'curl', x, y });
          }
        }
        return locks.length > 0;
      }
      case 'shampoo': {
        const locks = near(REACH.shampoo);
        const wet = locks.filter((l) => l.wet >= WET);
        if (locks.length && !wet.length) this.refuse('tooDry');
        for (const lock of wet) lock.foam = Math.min(1, lock.foam + 1.8 * STEP);
        return wet.length > 0;
      }
      case 'scissors': {
        if (s.time < this.snipAt) return true;
        const hits = locksAt(head, view, x, y, REACH.scissors).filter((h) => {
          const lock = head.locks[h.index]!;
          return lock.length > 0.08 && h.s < hang(lock) * LOCK_REACH - 8;
        });
        if (!hits.length) {
          if (['earLeft', 'earRight'].some((spot) => { const p = spotPoint(head.look, spot as Spot, view); return p && Math.hypot(p.x - x, p.y - y) < 50; })) this.tickle('ear');
          else if (eye) this.tickle('eye');
          return false;
        }
        this.snipAt = s.time + SNIP_SECONDS;
        for (const { index, s: at } of hits) {
          const lock = head.locks[index]!;
          // Curled or braided hair is shorter than it is; the cut takes the same share.
          const kept = Math.max(0.08, lock.length * (at / (hang(lock) * LOCK_REACH)));
          this.shorten(lock, kept, x, y, tool);
        }
        return true;
      }
      case 'clipper': {
        const guard = guardLength(this.choice);
        const hits = near(REACH.clipper).filter((l) => l.length > guard);
        if (!hits.length && eye) this.tickle('eye');
        for (const lock of hits) this.shorten(lock, guard, x, y, tool);
        return hits.length > 0;
      }
      case 'comb': {
        const hits = near(REACH.comb).filter((l) => l.hairdo !== 'loose' || l.roller || l.pin !== null || (!l.glossy && l.length > 0.13));
        for (const lock of hits) {
          lock.work += 2.5 * STEP;
          if (lock.work < 1) continue;
          Object.assign(lock, { hairdo: 'loose', roller: false, rolled: false, pin: null, work: 0, glossy: true });
          this.emit({ type: 'combed', x, y });
        }
        return hits.length > 0;
      }
      case 'tonic': {
        const hits = near(REACH.tonic).filter((l) => l.length < 1);
        for (const lock of hits) lock.length = Math.min(1, lock.length + 0.45 * STEP);
        const beard = this.tuftsAt(x, y, REACH.beard).filter((t) => t.length < 1);
        for (const tuft of beard) tuft.length = Math.min(1, tuft.length + 0.7 * STEP);
        return hits.length + beard.length > 0;
      }
      case 'dye': {
        const color = DYES[this.choice]!;
        const hits = near(REACH.dye).filter((l) => l.color !== color && l.length > 0.02);
        for (const lock of hits) {
          if (lock.paint !== color) Object.assign(lock, { paint: color, dye: 0 });
          lock.dye += 2.6 * STEP;
          if (lock.dye < 1) continue;
          Object.assign(lock, { color, dye: 0 });
          this.emit({ type: 'dyed', x, y });
        }
        if (!hits.length && head.beardColor !== color && this.tuftsAt(x, y, 34).some((t) => t.length > 0.1) && !near(REACH.dye).length) {
          head.beardColor = color;
          this.emit({ type: 'dyed', x, y });
          return true;
        }
        return hits.length > 0;
      }
      case 'roller': {
        const hit = lockAt(head, view, x, y);
        const lock = hit && head.locks[hit.index]!;
        if (!lock || lock.roller || hit.index === this.finished) return false;
        if (lock.length < LEAST_FOR_HAIRDO * 0.6) { this.refuse('tooShort'); return false; }
        if (lock.wet < WET) { this.refuse('tooDry'); return false; }
        if (lock.hairdo !== 'loose') { this.refuse('taken'); return false; }
        lock.work += STEP / 0.3;
        if (lock.work >= 1) {
          Object.assign(lock, { roller: true, work: 0 });
          this.finished = hit.index;
          this.doneAt = { x: s.tool.x, y: s.tool.y };
          this.emit({ type: 'rolled', x, y });
        }
        return true;
      }
      case 'iron': case 'braider': case 'dreader': case 'knotter': {
        const { hairdo, seconds } = HAIRDO_SECONDS[tool]!;
        const hit = lockAt(head, view, x, y);
        const lock = hit && head.locks[hit.index]!;
        if (!lock || hit.index === this.finished || lock.hairdo === hairdo) return false;
        if (lock.length < (tool === 'iron' ? LEAST_FOR_HAIRDO * 0.6 : LEAST_FOR_HAIRDO)) { this.refuse('tooShort'); return false; }
        if (tool === 'iron' && lock.wet >= 0.25) { this.refuse('tooWet'); return false; }
        if (lock.hairdo !== 'loose' || lock.roller) { this.refuse('taken'); return false; }
        for (const other of head.locks) if (other !== lock) other.work = 0;
        lock.work += STEP / seconds;
        if (lock.work >= 1) {
          Object.assign(lock, { hairdo, rolled: false, work: 0 });
          this.finished = hit.index;
          this.doneAt = { x: s.tool.x, y: s.tool.y };
          this.emit({ type: 'styled', hairdo, x, y });
        }
        return true;
      }
      case 'shaver': {
        const all = this.tuftsAt(x, y, REACH.shaver).filter((t) => t.length > 0);
        const hits = all.filter((t) => !(s.stencil && inShape(s.stencil, t)));
        if (all.length && !hits.length) this.refuse('shielded');
        for (const tuft of hits) {
          tuft.length = Math.max(0, tuft.length - 5 * STEP);
          if (tuft.length === 0) this.emit({ type: 'cut', x, y, color: head.beardColor, amount: 0.1, tool });
        }
        if (!hits.length && eye) this.tickle('eye');
        else if (!hits.length && !this.tuftsAt(x, y, 80).length && near(30).length) this.refuse('notHere');
        return hits.length > 0;
      }
      case 'shadow': case 'liner': case 'mascara': case 'blush': case 'lipstick': case 'pad': return this.makeUp(tool, x, y);
      default: return false;
    }
  }

  private makeUp(tool: 'shadow' | 'liner' | 'mascara' | 'blush' | 'lipstick' | 'pad', x: number, y: number): boolean {
    const { head } = this.data;
    const touched = FACE_PARTS.filter((part) => this.isOn(part, x, y, 1.25));
    const wanted = (part: FacePart): boolean => tool === 'pad' || paints(tool, part);
    const parts = touched.filter(wanted);
    if (!parts.length) {
      if (touched.length) this.tickle('face');
      return false;
    }
    const more = (v: number, by = 1.9): number => Math.min(1, Math.max(0, v + by * STEP));
    const lay = (paint: Paint, color: number): Paint => (paint.color === color ? { color, amount: more(paint.amount) } : { color, amount: 0.1 });
    let busy = false;
    for (const part of parts) {
      const i = part.endsWith('Right') ? 1 : 0;
      const eye = head.eyes[i];
      const before = part === 'lips' ? head.lips.amount : part.startsWith('cheek') ? head.cheeks[i].amount : eye.shadow.amount + eye.liner + eye.mascara;
      if (tool === 'pad') {
        const wipe = (p: Paint): Paint => ({ ...p, amount: more(p.amount, -2.6) });
        if (part === 'lips') head.lips = wipe(head.lips);
        else if (part.startsWith('cheek')) head.cheeks[i] = wipe(head.cheeks[i]);
        else head.eyes[i] = { shadow: wipe(eye.shadow), liner: more(eye.liner, -2.6), mascara: more(eye.mascara, -2.6) };
      } else if (tool === 'lipstick') head.lips = lay(head.lips, LIPS[this.choice]!);
      else if (tool === 'blush') head.cheeks[i] = lay(head.cheeks[i], BLUSHES[this.choice]!);
      else if (tool === 'shadow') eye.shadow = lay(eye.shadow, SHADOWS[this.choice]!);
      else eye[tool] = more(eye[tool]);
      const after = part === 'lips' ? head.lips.amount : part.startsWith('cheek') ? head.cheeks[i].amount : head.eyes[i].shadow.amount + head.eyes[i].liner + head.eyes[i].mascara;
      busy ||= after !== before;
    }
    return busy;
  }

  private isOn(part: FacePart, x: number, y: number, grow: number): boolean {
    const box = partBox(this.data.head.look, part, this.data.view);
    return box !== null && ((x - box.x) / (box.rx * grow)) ** 2 + ((y - box.y) / (box.ry * grow)) ** 2 <= 1;
  }

  private tuftsAt(x: number, y: number, reach: number): Head['beard'] {
    const { head, view } = this.data;
    return head.beard.filter((t) => {
      const p = tuftPoint(head.look, t, view);
      return p !== null && Math.hypot(p.x - x, p.y - y) <= reach;
    });
  }

  private shorten(lock: Lock, length: number, x: number, y: number, tool: SalonTool): void {
    const amount = lock.length - length;
    lock.length = length;
    lock.work = 0;
    lock.roller = false;
    if (length < LEAST_FOR_HAIRDO * 0.6) lock.hairdo = 'loose';
    if (length <= STUBBLE) lock.pin = null;
    this.emit({ type: 'cut', x, y, color: lock.color, amount, tool });
  }

  private checkWishes(): void {
    const s = this.data;
    const wasOpen = s.wishes.some((w) => w.progress < 1);
    s.wishes.forEach((entry, i) => {
      const progress = fulfilled(entry.wish, s.head);
      if (progress === entry.progress) return;
      const fresh = progress >= 1 && entry.progress < 1;
      entry.progress = progress;
      if (!fresh) return;
      if (entry.wish.type === 'wash') s.head.washed = true;
      this.feel('happy', 1.6);
      this.emit({ type: 'wishDone', wish: i });
      this.autoTray();
    });
    if (wasOpen && s.wishes.every((w) => w.progress >= 1)) this.emit({ type: 'allDone' });
  }

  /** With "easy" the tray for the next wish comes by itself. */
  private autoTray(): void {
    const s = this.data;
    const next = nextTask(s);
    if (s.level !== 'easy' || !next) return;
    const tray = trayOf(next.tool);
    if (tray === s.tray) return;
    s.tray = tray;
    this.emit({ type: 'trayTurned', direction: 1 });
  }
}

/** What to do next, or null when all wishes have come true. */
export function nextTask(state: ReadonlySalonState): (Task & { wish: number }) | null {
  const s = state as SalonState;
  const wish = s.wishes.findIndex((w) => w.progress < 1);
  if (wish < 0) return null;
  const task = taskFor(s.wishes[wish]!.wish, s.head, s.view, s.stencil);
  return task && { ...task, wish };
}
