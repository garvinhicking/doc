import { describe, expect, it } from 'vitest';
import { Salon, type SalonEvent, type SalonState, nextTask } from '../../src/core/salon';
import { DYES, SALON_TOOLS, type SalonTool } from '../../src/core/salon-content';
import {
  BEARD_SHAPES, FACE_PARTS, type Lock, LOCK_REACH, SPOTS, VIEWS, type View, facing, hang, inShape, isSeen, lockAt, lockPoint, partBox, spotPoint, tuftPoint,
} from '../../src/core/salon-head';
import { type Wish, fulfilled } from '../../src/core/salon-wishes';
import { followHelp, hold } from '../support/salon-play';

const begin = (seed = 1, wishes?: Wish[], level: 'easy' | 'tricky' = 'tricky'): Salon => {
  const salon = new Salon(seed, wishes && { wishes });
  salon.dispatch({ type: 'start', level });
  return salon;
};
/** Tests may arrange the head as they need it. */
const head = (salon: Salon): SalonState['head'] => (salon.state as SalonState).head;
const reset = (salon: Salon, lock: Partial<Lock>): void => head(salon).locks.forEach((l) => Object.assign(l, { length: 0.8, wet: 0, dirt: 0, hairdo: 'loose', ...lock }));
/** A lock and a place where the finger means it. */
function target(salon: Salon, view: View): { lock: Lock; x: number; y: number } {
  salon.dispatch({ type: 'look', view });
  for (const [index, lock] of head(salon).locks.entries()) for (let s = 30; s < hang(lock) * LOCK_REACH; s += 30) {
    const p = lockPoint(head(salon).look, lock, view, s);
    if (facing(lock.angle, view) > 0.5 && lockAt(head(salon), view, p.x, p.y)?.index === index) return { lock, ...p };
  }
  throw new Error('no lock');
}
const use = (salon: Salon, tool: SalonTool, choice?: number): void => {
  salon.dispatch({ type: 'takeTool', tool });
  if (choice !== undefined) salon.dispatch({ type: 'choose', choice });
};
const types = (events: SalonEvent[]): string[] => events.map((e) => (e.type === 'refused' ? `refused:${e.reason}` : e.type));
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe('head', () => {
  it.each(seeds.slice(0, 10))('every place can be reached from some side (seed %i)', (seed) => {
    const h = head(begin(seed));
    for (const lock of h.locks) expect(VIEWS.some((v) => facing(lock.angle, v) > 0.7)).toBe(true);
    for (const tuft of h.beard) expect(VIEWS.some((v) => tuftPoint(h.look, tuft, v))).toBe(true);
    for (const spot of SPOTS) expect(VIEWS.some((v) => spotPoint(h.look, spot, v))).toBe(true);
    for (const part of FACE_PARTS) expect(VIEWS.some((v) => partBox(h.look, part, v))).toBe(true);
  });
  it('shows a lock at mirrored places from the front and from behind', () => {
    const h = head(begin());
    const lock = h.locks.find((l) => l.angle === 90 || l.angle === 80)!;
    expect(isSeen(lock, 'front') && isSeen(lock, 'back')).toBe(true);
    expect(Math.sign(lockPoint(h.look, lock, 'front', 200).x)).toBe(1);
    expect(Math.sign(lockPoint(h.look, lock, 'back', 200).x)).toBe(-1);
  });
  it('keeps the tool when the view turns', () => {
    const salon = begin();
    use(salon, 'comb');
    salon.dispatch({ type: 'look', view: 'back' });
    expect(salon.state.tool.active).toBe('comb');
    expect(salon.state.view).toBe('back');
  });
});

describe('hair', () => {
  it('is wet, clean and dry again', () => {
    const salon = begin();
    reset(salon, { dirt: 1 });
    const { lock, x, y } = target(salon, 'left');
    use(salon, 'shampoo');
    hold(salon, x, y, 0.5);
    expect(types(salon.drainEvents())).toContain('refused:tooDry');
    use(salon, 'spray');
    hold(salon, x, y, 1);
    expect(lock).toMatchObject({ wet: 1, dirt: 1 });
    use(salon, 'shampoo');
    hold(salon, x, y, 1);
    expect(lock.foam).toBe(1);
    use(salon, 'spray');
    hold(salon, x, y, 1.5);
    expect(lock).toMatchObject({ wet: 1, dirt: 0, foam: 0 });
    use(salon, 'blower');
    hold(salon, x, y, 1);
    expect(lock.wet).toBe(0);
  });
  it('is cut where the scissors are', () => {
    const salon = begin();
    reset(salon, { length: 0.8 });
    const lock = head(salon).locks.find((l) => l.row === 'nape' && Math.abs(l.angle) > 170 || l.row === 'nape' && l.angle === 170)!;
    salon.dispatch({ type: 'look', view: 'back' });
    const at = lockPoint(head(salon).look, lock, 'back', 0.4 * LOCK_REACH);
    use(salon, 'scissors');
    hold(salon, at.x, at.y, 0.05);
    expect(lock.length).toBeGreaterThan(0.34);
    expect(lock.length).toBeLessThan(0.46);
  });
  it('is never made longer by the clipper', () => {
    const salon = begin();
    reset(salon, { length: 0.8 });
    const { lock, x, y } = target(salon, 'back');
    lock.length = 0.15;
    use(salon, 'clipper', 3);
    hold(salon, x, y, 0.2);
    expect(lock.length).toBe(0.15);
    lock.length = 0.8;
    hold(salon, x, y, 0.2);
    expect(lock.length).toBe(0.22);
  });
  it('grows back from nothing', () => {
    const salon = begin();
    reset(salon, { length: 0 });
    const { lock, x, y } = ((): { lock: Lock; x: number; y: number } => { const lock = head(salon).locks.find((l) => l.row === 'top' && l.angle === 0)!; return { lock, ...lockPoint(head(salon).look, lock, 'front', 10) }; })();
    use(salon, 'tonic');
    hold(salon, x, y, 1);
    expect(lock.length).toBeGreaterThan(0.4);
  });
  it('takes colour lock by lock', () => {
    const salon = begin();
    reset(salon, { color: 0x111111 });
    const { lock, x, y } = target(salon, 'back');
    use(salon, 'dye', 1);
    hold(salon, x, y, 0.6);
    expect(lock.color).toBe(DYES[1]);
    expect(head(salon).locks.some((l) => l.color === 0x111111)).toBe(true);
  });
  it('gets curls from rollers: wet, rolled, dried', () => {
    const salon = begin();
    reset(salon, {});
    const { lock, x, y } = target(salon, 'left');
    use(salon, 'roller');
    hold(salon, x, y, 0.6);
    expect(lock.roller).toBe(false);
    expect(types(salon.drainEvents())).toContain('refused:tooDry');
    lock.wet = 1;
    hold(salon, x, y, 0.6);
    expect(lock.roller).toBe(true);
    const root = lockPoint(head(salon).look, lock, 'left', 20);
    use(salon, 'blower');
    hold(salon, root.x, root.y, 1);
    expect(lock).toMatchObject({ roller: false, hairdo: 'curl' });
  });
  it('hisses when the curling iron meets wet hair', () => {
    const salon = begin();
    reset(salon, { wet: 1 });
    const { lock, x, y } = target(salon, 'back');
    use(salon, 'iron');
    hold(salon, x, y, 1);
    expect(lock.hairdo).toBe('loose');
    expect(types(salon.drainEvents())).toContain('refused:tooWet');
  });
  it.each([['braider', 'braid'], ['dreader', 'dread'], ['knotter', 'knot'], ['iron', 'curl']] as const)('%s makes one %s per touch, the comb loosens it', (tool, hairdo) => {
    const salon = begin();
    reset(salon, {});
    const { lock, x, y } = target(salon, 'back');
    use(salon, tool);
    hold(salon, x, y, 1);
    expect(lock.hairdo).toBe(hairdo);
    const root = lockPoint(head(salon).look, lock, 'back', 20);
    use(salon, 'comb');
    hold(salon, root.x, root.y, 0.6);
    expect(lock.hairdo).toBe('loose');
  });
  it('is too short to be braided', () => {
    const salon = begin();
    reset(salon, { length: 0.1 });
    const lock = head(salon).locks[0]!;
    const p = lockPoint(head(salon).look, lock, 'back', 10);
    salon.dispatch({ type: 'look', view: 'back' });
    use(salon, 'braider');
    hold(salon, p.x, p.y, 1);
    expect(types(salon.drainEvents())).toContain('refused:tooShort');
    expect(head(salon).locks.every((l) => l.hairdo === 'loose')).toBe(true);
  });
});

describe('beard, make-up and jewellery', () => {
  it.each(BEARD_SHAPES)('shaving everything leaves the shape %s', (shape) => {
    const salon = begin();
    head(salon).beard.forEach((t) => { t.length = 1; });
    use(salon, 'stencil', BEARD_SHAPES.indexOf(shape));
    hold(salon, 0, 640, 0.05);
    expect(salon.state.stencil).toBe(shape);
    use(salon, 'shaver');
    for (const view of ['front', 'left', 'right'] as const) {
      salon.dispatch({ type: 'look', view });
      for (const tuft of head(salon).beard) {
        const p = tuftPoint(head(salon).look, tuft, view);
        if (p) hold(salon, p.x, p.y, 0.25);
      }
    }
    for (const tuft of head(salon).beard) expect(tuft.length).toBe(inShape(shape, tuft) ? 1 : 0);
  });
  it('puts lipstick on lips only and wipes it off', () => {
    const salon = begin();
    const { look } = head(salon);
    const [eye, lips] = [partBox(look, 'eyeLeft', 'front')!, partBox(look, 'lips', 'front')!];
    use(salon, 'lipstick', 2);
    hold(salon, eye.x, eye.y, 0.5);
    expect(head(salon).lips.amount).toBe(0);
    expect(types(salon.drainEvents())).toContain('tickled');
    hold(salon, lips.x, lips.y, 1);
    expect(head(salon).lips.amount).toBe(1);
    use(salon, 'pad');
    hold(salon, lips.x, lips.y, 1);
    expect(head(salon).lips.amount).toBe(0);
  });
  it.each(SPOTS)('clips on and takes off at %s', (spot) => {
    const salon = begin();
    const p = spotPoint(head(salon).look, spot, 'front')!;
    use(salon, 'ring', 1);
    hold(salon, p.x, p.y, 0.05);
    expect(head(salon).jewels[spot]).toEqual({ kind: 'ring', style: 1 });
    hold(salon, p.x, p.y, 0.05);
    expect(head(salon).jewels[spot]).toBeNull();
  });
});

describe('round', () => {
  it.each(seeds)('following the help makes all wishes come true (seed %i)', (seed) => {
    const salon = begin(seed, undefined, seed % 2 ? 'easy' : 'tricky');
    for (let customer = 0; customer < 4; customer++) {
      const { wishes } = salon.state;
      expect(wishes.length).toBeGreaterThanOrEqual(2);
      expect(wishes.length).toBeLessThanOrEqual(5);
      for (const { wish, progress } of wishes) expect(progress, wish.type).toBeLessThan(1);
      const before = salon.state.head.look;
      followHelp(salon);
      expect(salon.state.wishes.filter((w) => w.progress < 1).map((w) => w.wish)).toEqual([]);
      salon.dispatch({ type: 'finish' });
      expect(salon.state).toMatchObject({ phase: 'party', stars: 3 });
      for (let i = 0; i < 130; i++) salon.tick();
      salon.dispatch({ type: 'nextCustomer' });
      expect(salon.state.phase).toBe('style');
      expect(salon.state.head.look.kind).not.toBe(before.kind);
      expect(salon.state.head.look.background).not.toBe(before.background);
    }
  });
  it.each<Wish>([
    { type: 'wash' }, { type: 'short' }, { type: 'undercut' }, { type: 'bald' }, { type: 'dye', color: 2 }, { type: 'streaks', color: 1, count: 4 }, { type: 'rollers', count: 4 },
    { type: 'pins', pin: 4, count: 3 }, { type: 'shadow', color: 0 }, { type: 'mascara' }, { type: 'liner' }, { type: 'blush', color: 1 }, { type: 'lipstick', color: 3 },
    { type: 'beard', shape: null }, ...BEARD_SHAPES.map((shape) => ({ type: 'beard' as const, shape })),
    ...(['curl', 'braid', 'dread', 'knot'] as const).map((hairdo) => ({ type: 'hairdo' as const, hairdo, count: 5 })),
    ...SPOTS.map((spot) => ({ type: 'jewel' as const, spot, kind: 'stud' as const, style: 2 })),
  ])('help leads out of any mess: $type $shape$hairdo$spot', (wish) => {
    for (const seed of [2, 7, 12]) {
      const salon = begin(seed, [wish]);
      // A child has tried everything before.
      head(salon).locks.forEach((l, i) => Object.assign(l, { length: [0, 0.1, 0.5, 0.9][i % 4], wet: i % 2, dirt: (i + 1) % 2, hairdo: i % 4 > 1 ? (['braid', 'knot', 'curl', 'loose'] as const)[i % 3] : 'loose', roller: i % 8 === 3 }));
      head(salon).beard.forEach((t, i) => { t.length = i % 2; });
      use(salon, 'stencil', 1);
      hold(salon, 0, 640, 0.05);
      expect(salon.state.stencil).toBe('goatee');
      followHelp(salon);
      expect(salon.state.wishes[0]!.progress).toBe(1);
    }
  });
  it('accepts jewellery on either side', () => {
    const salon = begin(1, [{ type: 'jewel', spot: 'browLeft', kind: 'ring', style: 0 }]);
    const p = spotPoint(head(salon).look, 'browRight', 'front')!;
    use(salon, 'ring');
    hold(salon, p.x, p.y, 0.05);
    expect(salon.state.wishes[0]!.progress).toBe(1);
  });
  it('does not make anybody bald by accident', () => {
    const salon = begin();
    reset(salon, {});
    const { lock, x, y } = target(salon, 'back');
    use(salon, 'clipper');
    hold(salon, x, y, 0.2);
    expect(lock.length).toBe(0.22);
  });
  it('holds a stencil only on a beard and takes it off for make-up', () => {
    const salon = begin();
    head(salon).beard.forEach((t) => { t.length = 0; });
    use(salon, 'stencil');
    hold(salon, 0, 640, 0.05);
    expect(salon.state.stencil).toBeNull();
    head(salon).beard.forEach((t) => { t.length = 1; });
    hold(salon, 0, 640, 0.05);
    expect(salon.state.stencil).toBe('mustache');
    use(salon, 'lipstick');
    expect(salon.state.stencil).toBeNull();
  });
  it('unticks a wish that no longer fits', () => {
    const salon = begin(3, [{ type: 'bald' }]);
    head(salon).locks.forEach((l) => { l.length = 0; });
    expect(fulfilled({ type: 'bald' }, head(salon))).toBe(1);
    use(salon, 'tonic');
    hold(salon, 0, 170, 0.3);
    expect(salon.state.wishes[0]!.progress).toBeLessThan(1);
  });
  it('reminds once, then lets everybody finish with at least one star', () => {
    const salon = begin();
    salon.dispatch({ type: 'finish' });
    expect(salon.state.phase).toBe('style');
    salon.dispatch({ type: 'finish' });
    expect(salon.state.phase).toBe('party');
    expect(salon.state.stars).toBeGreaterThanOrEqual(1);
  });
  it('brings the tray for the next wish with easy, not with tricky', () => {
    const wish: Wish[] = [{ type: 'mascara' }];
    expect(begin(1, wish, 'easy').state.tray).toBe(3);
    expect(begin(1, wish, 'tricky').state.tray).toBe(0);
  });
  it('sends the player to the back when the work is there', () => {
    const salon = begin(1, [{ type: 'bald' }]);
    head(salon).locks.forEach((l) => { if (l.angle !== -180) l.length = 0; });
    expect(nextTask(salon.state)!.view).toBe('back');
  });
  it('takes turns with two players', () => {
    const salon = new Salon(5);
    salon.dispatch({ type: 'start', level: 'easy', players: ['Mia', ''] });
    expect(salon.state).toMatchObject({ announcing: true, player: 0, players: ['Mia', 'Lockenkopf'] });
    const ready = (): void => { for (let i = 0; i < 130; i++) salon.tick(); salon.dispatch({ type: 'beginTurn' }); };
    ready();
    salon.dispatch({ type: 'finish' });
    salon.dispatch({ type: 'finish' });
    for (let i = 0; i < 130; i++) salon.tick();
    salon.dispatch({ type: 'nextCustomer' });
    expect(salon.state).toMatchObject({ announcing: true, player: 1 });
  });
  it('is the same for the same seed and inputs', () => {
    const run = (): string => { const s = begin(9); followHelp(s); return JSON.stringify([s.state, s.drainEvents()]); };
    expect(run()).toBe(run());
  });
  it('ignores tools, choices and views that do not fit', () => {
    const salon = begin();
    const before = JSON.stringify(salon.state);
    salon.dispatch({ type: 'choose', choice: 2 });
    salon.dispatch({ type: 'nextCustomer' });
    salon.dispatch({ type: 'takeTool', tool: 'drill' as SalonTool });
    expect(JSON.stringify(salon.state)).toBe(before);
    for (const tool of SALON_TOOLS) { use(salon, tool, 99); expect(salon.state.choices[tool] ?? 0).toBe(0); }
  });
});
