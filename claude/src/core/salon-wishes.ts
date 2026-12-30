import { BLUSHES, CHOICES, DYES, GUARDS, LIPS, PINS, SHADOWS, STUDS, type SalonTool } from './salon-content';
import {
  BEARD_SHAPES, type BeardShape, type Head, LEAST_FOR_HAIRDO, LOCK_REACH, type Lock, type Point, SPOTS, type Spot, STUBBLE, VIEWS, type View,
  facing, hang, inShape, lockAt, lockPoint, partBox, spotPoint, tuftPoint,
} from './salon-head';
import { MIN_CONTRAST, colorDistance } from './look';
import type { Past } from './recent';
import type { Rng } from './rng';

export type Wish =
  | { type: 'wash' }
  | { type: 'short' }
  | { type: 'undercut' }
  | { type: 'bald' }
  | { type: 'dye'; color: number }
  | { type: 'streaks'; color: number; count: number }
  | { type: 'hairdo'; hairdo: 'curl' | 'braid' | 'dread' | 'knot'; count: number }
  | { type: 'rollers'; count: number }
  | { type: 'pins'; pin: number; count: number }
  | { type: 'beard'; shape: BeardShape | null }
  | { type: 'shadow'; color: number }
  | { type: 'mascara' }
  | { type: 'liner' }
  | { type: 'blush'; color: number }
  | { type: 'lipstick'; color: number }
  | { type: 'jewel'; spot: Spot; kind: 'ring' | 'stud'; style: number };

/** Whether something a device has kept is a wish that can be fulfilled. */
export function isWish(value: unknown): value is Wish {
  if (typeof value !== 'object' || value === null) return false;
  const wish = value as Record<string, unknown>;
  const below = (v: unknown, n: number): boolean => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
  const some = below(wish.count, 9) && wish.count !== 0;
  switch (wish.type) {
    case 'wash': case 'short': case 'undercut': case 'bald': case 'mascara': case 'liner': return true;
    case 'dye': return below(wish.color, DYES.length);
    case 'streaks': return below(wish.color, DYES.length) && some;
    case 'hairdo': return ['curl', 'braid', 'dread', 'knot'].includes(wish.hairdo as string) && some;
    case 'rollers': return some;
    case 'pins': return below(wish.pin, PINS.length) && some;
    case 'beard': return wish.shape === null || BEARD_SHAPES.includes(wish.shape as BeardShape);
    case 'shadow': return below(wish.color, SHADOWS.length);
    case 'blush': return below(wish.color, BLUSHES.length);
    case 'lipstick': return below(wish.color, LIPS.length);
    case 'jewel': return SPOTS.includes(wish.spot as Spot) && (wish.kind === 'ring' || wish.kind === 'stud') && below(wish.style, CHOICES[wish.kind] ?? STUDS.length);
    default: return false;
  }
}

/** Locks that count for colours; stubble does not show them. */
const HAIR = 0.1;
export const SHORT = 0.32;
const DRY = 0.25;
const DAMP = 0.35;
/** Nobody has to hunt for the very last lock. */
const NEARLY = 0.92;
const nearly = (share: number): number => Math.min(1, share / NEARLY);
/** Left or right does not matter for clips. */
const twins = (spot: Spot): readonly Spot[] => (spot.startsWith('brow') ? ['browLeft', 'browRight'] : spot.startsWith('ear') ? ['earLeft', 'earRight'] : [spot]);
const PAINTED = 0.85;
const has = (n: { amount: number; color: number }, color: number): boolean => n.color === color && n.amount >= PAINTED;

/** How far a wish has come true, 1 is done. */
export function fulfilled(wish: Wish, head: Head): number {
  const { locks } = head;
  const part = (list: readonly Lock[], ok: (l: Lock) => boolean): number => (list.length ? list.filter(ok).length / list.length : 0);
  const counted = (ok: (l: Lock) => boolean, count: number): number => Math.min(1, locks.filter(ok).length / count);
  switch (wish.type) {
    case 'wash': return nearly(part(locks, (l) => l.dirt <= 0 && l.foam <= 0 && (head.washed || l.wet < DRY)));
    case 'short': return nearly(part(locks, (l) => l.length <= SHORT));
    case 'undercut': return nearly(part(locks.filter((l) => l.row !== 'top'), (l) => l.length <= 0.13));
    case 'bald': return part(locks, (l) => l.length <= 0.01);
    case 'dye': return Math.min(1, part(locks.filter((l) => l.length > HAIR), (l) => l.color === DYES[wish.color]) / 0.95);
    case 'streaks': return counted((l) => l.length > HAIR && l.color === DYES[wish.color], wish.count);
    case 'hairdo': return counted((l) => l.hairdo === wish.hairdo, wish.count);
    case 'rollers': return counted((l) => l.hairdo === 'curl' && l.rolled, wish.count);
    case 'pins': return counted((l) => l.pin === wish.pin, wish.count);
    case 'beard': return nearly(head.beard.filter((t) => (wish.shape && inShape(wish.shape, t) ? t.length >= 0.4 : t.length <= 0.1)).length / head.beard.length);
    case 'shadow': return head.eyes.filter((e) => has(e.shadow, SHADOWS[wish.color]!)).length / 2;
    case 'mascara': return head.eyes.filter((e) => e.mascara >= PAINTED).length / 2;
    case 'liner': return head.eyes.filter((e) => e.liner >= PAINTED).length / 2;
    case 'blush': return head.cheeks.filter((c) => has(c, BLUSHES[wish.color]!)).length / 2;
    case 'lipstick': return has(head.lips, LIPS[wish.color]!) ? 1 : 0;
    case 'jewel': {
      return twins(wish.spot).some((spot) => { const jewel = head.jewels[spot]; return jewel?.kind === wish.kind && jewel.style === wish.style; }) ? 1 : 0;
    }
  }
}

/** Whether there is anything to do about a wish on this head. */
export function suits(wish: Wish, head: Head): boolean {
  if (wish.type === 'beard') return head.beard.some((t) => t.length > 0.1) && fulfilled(wish, head) < 0.8;
  if (wish.type === 'wash') return head.locks.some((l) => l.dirt > 0);
  return !(fulfilled(wish, head) > 0.5);
}

export interface Task {
  tool: SalonTool;
  /** What to choose for the tool; null if any will do. */
  choice: number | null;
  view: View;
  at: Point;
}

/** Best side to look at something, staying where we are if it can be reached from here. */
function viewFor(view: View, reach: (view: View) => number): View {
  if (reach(view) > 0.45) return view;
  return VIEWS.reduce((best, v) => (reach(v) > reach(best) ? v : best), view);
}

const onLock = (head: Head, lock: Lock, view: View, tool: SalonTool, choice: number | null, s = 0): Task => {
  const seen = viewFor(view, (v) => facing(lock.angle, v));
  return { tool, choice, view: seen, at: lockPoint(head.look, lock, seen, s) };
};

/** A place where the finger surely means this lock and no other. */
function grip(head: Head, lock: Lock, view: View): { view: View; at: Point } | null {
  const index = head.locks.indexOf(lock);
  for (const v of [view, ...VIEWS.filter((o) => o !== view)]) {
    if (facing(lock.angle, v) < 0.15) continue;
    for (const s of [40, 90, 150, 220, 300, 20, 0].filter((d) => d <= Math.max(30, hang(lock) * LOCK_REACH))) {
      const at = lockPoint(head.look, lock, v, s);
      if (lockAt(head, v, at.x, at.y)?.index === index) return { view: v, at };
    }
  }
  return null;
}

/** The next free lock for something that is done lock by lock. */
function pickLock(head: Head, view: View, ok: (l: Lock) => boolean): { lock: Lock; view: View; at: Point } | null {
  // Whatever is begun comes first, then what faces the player.
  const free = head.locks.filter(ok).sort((a, b) => b.work - a.work || facing(b.angle, view) - facing(a.angle, view));
  for (const lock of free) {
    const found = grip(head, lock, view);
    if (found) return { lock, ...found };
  }
  return null;
}

/** The next step towards a wish. Help, trays and the test player all rely on it. */
export function taskFor(wish: Wish, head: Head, view: View, stencil: BeardShape | null): Task | null {
  const { locks, look } = head;
  /** The first lock that still needs it, the current view first. */
  const next = (ok: (l: Lock) => boolean): Lock | undefined => locks.filter(ok).sort((a, b) => facing(b.angle, view) - facing(a.angle, view))[0];
  const all = (lock: Lock | undefined, tool: SalonTool, choice: number | null = null, s = 0): Task | null => (lock ? onLock(head, lock, view, tool, choice, s) : null);
  const grow = (fits: (l: Lock) => boolean = () => true): Task | null => all(next((l) => fits(l) && l.length < LEAST_FOR_HAIRDO + 0.05), 'tonic');
  switch (wish.type) {
    case 'wash': return all(next((l) => l.dirt > 0 && l.wet < DAMP), 'spray') ?? all(next((l) => l.dirt > 0 && l.foam <= 0), 'shampoo') ?? all(next((l) => l.dirt > 0 || l.foam > 0), 'spray') ?? all(next((l) => l.wet >= DRY), 'blower');
    case 'short': {
      const lock = next((l) => l.length > SHORT);
      // Knots and braids hang shorter, the cut goes to the same share of them.
      return all(lock, 'scissors', null, lock && (0.25 / lock.length) * hang(lock) * LOCK_REACH);
    }
    case 'undercut': return all(next((l) => l.row !== 'top' && l.length > 0.13), 'clipper', 2);
    case 'bald': return all(next((l) => l.length > 0.01), 'clipper', 0);
    case 'dye': return all(next((l) => l.length > HAIR && l.color !== DYES[wish.color]), 'dye', wish.color, 20) ?? all(next(() => true), 'tonic');
    case 'streaks': return all(next((l) => l.length > HAIR && l.color !== DYES[wish.color]), 'dye', wish.color, 60) ?? all(next(() => true), 'tonic');
    case 'hairdo': {
      const free = pickLock(head, view, (l) => l.hairdo === 'loose' && !l.roller && l.length >= LEAST_FOR_HAIRDO);
      if (!free) return grow((l) => l.hairdo === 'loose') ?? all(next((l) => l.hairdo !== wish.hairdo), 'comb');
      if (wish.hairdo === 'curl' && free.lock.wet >= DRY) return { tool: 'blower', choice: null, view: free.view, at: free.at };
      const tool = ({ curl: 'iron', braid: 'braider', dread: 'dreader', knot: 'knotter' } as const)[wish.hairdo];
      return { tool, choice: null, view: free.view, at: free.at };
    }
    case 'rollers': {
      const inHair = locks.filter((l) => l.roller);
      const done = locks.filter((l) => l.hairdo === 'curl' && l.rolled).length;
      if (inHair.length + done >= wish.count) return all(next((l) => l.roller), 'blower', null, 20);
      const free = pickLock(head, view, (l) => l.hairdo === 'loose' && !l.roller && l.length >= LEAST_FOR_HAIRDO);
      if (!free) return grow((l) => l.hairdo === 'loose') ?? all(next((l) => !l.roller), 'comb');
      return { tool: free.lock.wet < DAMP ? 'spray' : 'roller', choice: null, view: free.view, at: free.at };
    }
    case 'pins': {
      const free = pickLock(head, view, (l) => l.length > STUBBLE && l.pin !== wish.pin && !l.roller);
      return free ? { tool: 'pin', choice: wish.pin, view: free.view, at: free.at } : all(next(() => true), 'tonic');
    }
    case 'beard': {
      const inside = head.beard.filter((t) => wish.shape && inShape(wish.shape, t) && t.length < 0.4);
      const outside = head.beard.filter((t) => !(wish.shape && inShape(wish.shape, t)) && t.length > 0.1);
      const tuft = inside[0] ?? outside.find((t) => tuftPoint(look, t, view)) ?? outside[0];
      if (!tuft) return null;
      const seen = viewFor(view, (v) => (v === 'back' ? -1 : facing(tuft.angle, v)));
      // A stencil of another shape gives way, and tapping the same one again takes it off.
      const tool = inside.length ? 'tonic' : stencil !== wish.shape ? 'stencil' : 'shaver';
      return { tool, choice: tool === 'stencil' ? BEARD_SHAPES.indexOf(wish.shape ?? stencil!) : null, view: seen, at: tuftPoint(look, tuft, seen)! };
    }
    case 'shadow': case 'mascara': case 'liner': {
      const open = head.eyes.findIndex((e) => (wish.type !== 'shadow' ? e[wish.type] < PAINTED : !has(e.shadow, SHADOWS[wish.color]!)));
      if (open < 0) return null;
      const name = open ? 'eyeRight' : 'eyeLeft';
      const seen = viewFor(view, (v) => (partBox(look, name, v) ? 1 : 0));
      return { tool: wish.type, choice: wish.type === 'shadow' ? wish.color : null, view: seen, at: partBox(look, name, seen)! };
    }
    case 'blush': {
      const name = has(head.cheeks[0], BLUSHES[wish.color]!) ? 'cheekRight' : 'cheekLeft';
      const seen = viewFor(view, (v) => (partBox(look, name, v) ? 1 : 0));
      return { tool: 'blush', choice: wish.color, view: seen, at: partBox(look, name, seen)! };
    }
    case 'lipstick': {
      const seen = view === 'back' ? 'front' : view;
      return { tool: 'lipstick', choice: wish.color, view: seen, at: partBox(look, 'lips', seen)! };
    }
    case 'jewel': {
      const seen = viewFor(view, (v) => (spotPoint(look, wish.spot, v) ? 1 : 0));
      return { tool: wish.kind, choice: wish.style, view: seen, at: spotPoint(look, wish.spot, seen)! };
    }
  }
}

/** What counts as the same wish when it comes back; colours and places do not matter. */
export const wishId = (wish: Wish): string => (wish.type === 'hairdo' ? wish.hairdo : wish.type);

/** Wishes that fit together, in the order in which they are best done. */
export function createWishes(rng: Rng, head: Head, count: number, past?: Past): Wish[] {
  const pick = (all: readonly Wish[]): Wish => past?.pick(rng, all, wishId) ?? rng.pick(all);
  const other = (colors: readonly number[], not: number): number => rng.pick(colors.map((_, i) => i).filter((i) => colorDistance(colors[i]!, not) >= MIN_CONTRAST));
  const cut = pick([
    { type: 'short' }, { type: 'undercut' }, ...(rng.chance(0.4) ? [{ type: 'bald' } as const] : []),
    { type: 'hairdo', hairdo: 'curl', count: 5 }, { type: 'rollers', count: 4 }, { type: 'hairdo', hairdo: 'braid', count: 4 }, { type: 'hairdo', hairdo: 'dread', count: 5 }, { type: 'hairdo', hairdo: 'knot', count: 3 },
  ]);
  const color: Wish = rng.chance(0.5) ? { type: 'dye', color: other(DYES, head.look.hairColor) } : { type: 'streaks', color: other(DYES, head.look.hairColor), count: 4 };
  const face: Wish[] = [
    { type: 'shadow', color: rng.int(0, SHADOWS.length - 1) }, { type: 'mascara' }, { type: 'liner' }, { type: 'blush', color: rng.int(0, BLUSHES.length - 1) }, { type: 'lipstick', color: rng.int(0, LIPS.length - 1) },
  ];
  const kind = rng.pick(['ring', 'stud'] as const);
  const jewel: Wish = { type: 'jewel', spot: rng.pick(SPOTS), kind, style: rng.int(0, (CHOICES[kind] ?? STUDS.length) - 1) };
  const others: Wish[] = [
    ...(cut.type === 'bald' ? [] : [color, { type: 'pins', pin: rng.int(0, PINS.length - 1), count: 3 } as const]),
    ...(head.beard.some((t) => t.length > 0.1) ? [{ type: 'beard', shape: rng.chance(0.25) ? null : rng.pick(BEARD_SHAPES) } as const] : []),
    ...(head.locks.some((l) => l.dirt > 0) && cut.type !== 'bald' ? [{ type: 'wash' } as const] : []),
    pick(face), jewel,
  ];
  const extras = past?.order(rng, others, wishId) ?? rng.shuffle(others);
  const order: Wish['type'][] = ['wash', 'short', 'undercut', 'bald', 'dye', 'streaks', 'hairdo', 'rollers', 'pins', 'beard', 'shadow', 'liner', 'mascara', 'blush', 'lipstick', 'jewel'];
  return [cut, ...extras.slice(0, count - 1)].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
}

export const guardLength = (choice: number): number => GUARDS[choice] ?? 0;
