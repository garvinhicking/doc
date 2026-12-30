import { describe, expect, it } from 'vitest';
import { BEAUTY } from '../../src/core/beauty';
import { Belly, TROUBLES } from '../../src/core/belly';
import { CHECKUP } from '../../src/core/checkup';
import { Clinic, type Plan } from '../../src/core/clinic';
import { ENT } from '../../src/core/ent';
import { Game } from '../../src/core/game';
import { type Doctor, Hospital } from '../../src/core/hospital';
import { LAB_GAMES } from '../../src/core/lab';
import { NEURO } from '../../src/core/neuro';
import { OPTICS } from '../../src/core/optics';
import { BEAUTY_GAMES } from '../../src/core/puzzles';
import { type Past, Recent, gameId, nextGame } from '../../src/core/recent';
import { Rng } from '../../src/core/rng';
import { Salon } from '../../src/core/salon';
import { type Wish, wishId } from '../../src/core/salon-wishes';
import { SKIN } from '../../src/core/skin';
import { TRAUMA } from '../../src/core/trauma';

const LETTERS = [...'abcdefghijkl'];
describe('what was played last', () => {
  it('what was never played comes first, then what has waited longest; the last ones are never in front', () => {
    for (let seed = 0; seed < 200; seed++) {
      const past = new Recent(['x/a', 'x/b', 'x/c', 'x/d', 'x/e', 'x/f', 'x/g', 'x/h', 'x/i']).of('x');
      const order = past.order(Rng.fromSeed(seed), LETTERS);
      expect([...order].sort()).toEqual(LETTERS);
      expect(new Set(order.slice(0, 3))).toEqual(new Set(['j', 'k', 'l']));
      expect(order.indexOf('i')).toBeGreaterThanOrEqual(8);
      expect(order.indexOf('a')).toBeLessThanOrEqual(6);
    }
  });
  it('is not to be foreseen', () => {
    const orders = new Set(Array.from({ length: 60 }, (_, seed) => new Recent(LETTERS.map((l) => `x/${l}`)).of('x').order(Rng.fromSeed(seed), LETTERS).slice(0, 4).join('')));
    expect(orders.size).toBeGreaterThan(15);
  });
  it('without a past it is drawn exactly as before', () => {
    const [a, b] = [Rng.fromSeed(5), Rng.fromSeed(5)];
    expect(new Recent().of('x').order(a, LETTERS)).toEqual(b.shuffle([...LETTERS]));
    expect(new Recent(['y/a']).of('x').pick(a, LETTERS)).toBe(b.pick(LETTERS));
    expect(a.next()).toBe(b.next());
  });
  it('what others have comes last, group by group, and luck does not carry the latest past the free ones', () => {
    for (let seed = 0; seed < 200; seed++) {
      const past = new Recent(LETTERS.map((l) => `x/${l}`)).of('x').behind(['a', 'b', 'c', 'd', 'e', 'f'], ['l'], ['g', 'a']);
      const order = past.order(Rng.fromSeed(seed), LETTERS);
      expect(new Set(order.slice(0, 4))).toEqual(new Set(['h', 'i', 'j', 'k']));
      expect(order[0]).not.toBe('k');
      expect(order[9]).toBe('l');
      expect(new Set(order.slice(10))).toEqual(new Set(['a', 'g']));
      expect(past.pick(Rng.fromSeed(seed), ['g', 'l', 'k'])).toBe('k');
    }
  });
  it('every doctor has a past of their own, and playing again moves to the end', () => {
    const saved: string[][] = [];
    const recent = new Recent(['a/one', 'b/one', 'a/two'], (list) => saved.push([...list]));
    recent.of('a').played('one');
    expect(recent.list).toEqual(['b/one', 'a/two', 'a/one']);
    expect(saved).toEqual([['b/one', 'a/two', 'a/one']]);
    expect([recent.of('b').knows(['one']), recent.of('b').knows(['two'])]).toEqual([true, false]);
  });
});

/** Visits one after the other, each time with a practice that has just been opened, as in the hospital. */
function visits(n: number, ids: (recent: Recent, seed: number) => string[], who: string): string[][] {
  const recent = new Recent();
  return Array.from({ length: n }, (_, i) => { const list = ids(recent, 1000 + i * 77); for (const id of list) recent.of(who).played(id); return list; });
}
describe('visit after visit', () => {
  it.each([['ent', ENT], ['trauma', TRAUMA], ['checkup', CHECKUP]] as [string, Plan][])('%s: nothing comes twice in a row, and everything has its turn soon', (who, plan) => {
    const list = visits(60, (recent, seed) => new Clinic(plan, seed, { past: recent.of(who) }).newcomer('tricky').ids, who);
    const all = Object.keys(plan.ailments).filter((id) => id !== plan.urgent);
    list.slice(1).forEach((ids, i) => { if (all.length > 12) expect(ids.filter((id) => list[i]!.includes(id))).toEqual([]); });
    const first = new Set<string>();
    let needed = 0;
    for (const ids of list) { if (first.size < all.length) needed++; for (const id of ids) first.add(id); }
    expect(first.size).toBe(all.length);
    // Close to as fast as it can be, although every visit wants different places.
    expect(needed).toBeLessThan(all.length * 0.8 + 4);
  });
  it('tummy, hair and teeth remember as well', () => {
    const tummy = visits(20, (recent, seed) => new Belly(seed, { past: recent.of('race') }).newcomer('easy').ids, 'race');
    tummy.slice(1).forEach((ids, i) => expect(ids.filter((id) => tummy[i]!.includes(id))).toEqual([]));
    expect(new Set(tummy.slice(0, 4).flat()).size).toBe(TROUBLES.length);
    const hair = visits(40, (recent, seed) => (new Salon(seed, { past: recent.of('salon') }).newcomer('easy') as { wishes: Wish[] }).wishes.map(wishId), 'salon');
    const cuts = ['short', 'undercut', 'bald', 'curl', 'rollers', 'braid', 'dread', 'knot'];
    const order = hair.map((w) => w.find((id) => cuts.includes(id))!);
    order.slice(2).forEach((cut, i) => { expect(cut).not.toBe(order[i + 1]); expect(cut).not.toBe(order[i]); });
    const teeth = visits(30, (recent, seed) => { const guest = new Game(1).meet(new Game(seed, { past: recent.of('dentist') }).newcomer())!; return guest.teeth.flatMap((t) => t.problem ?? []).filter((p, i, a) => a.indexOf(p) === i); }, 'dentist');
    const again = teeth.slice(1).flatMap((ids, i) => ids.filter((id) => teeth[i]!.includes(id)));
    expect(again.length).toBeLessThan(8);
  });
  it('the gentle first patient of the dentist only comes the very first time', () => {
    const problems = (past: string[]): string[] => new Game(3, { past: new Recent(past).of('dentist') }).state.teeth.flatMap((t) => t.problem ?? []);
    expect(problems([])).toEqual(expect.arrayContaining(['cavity', 'plaque']));
    expect(problems(['dentist/cavity', 'dentist/plaque'])).not.toEqual(expect.arrayContaining(['cavity', 'plaque']));
  });
  it('the hospital sends for doctors who have waited longest', () => {
    const recent = new Recent();
    const hospital = new Hospital(4, recent);
    const met: Doctor[] = [];
    for (let i = 0; i < 40; i++) { const cards = hospital.fill('easy'); const card = cards[i % 5]!; met.push(card.doctor); hospital.call(card); }
    for (let i = 3; i < met.length; i++) expect(met.slice(i - 3, i)).not.toContain(met[i]);
    expect(new Set(met.slice(0, 20)).size).toBe(10);
  });
  it.each([['beauty', BEAUTY_GAMES], ['trauma', LAB_GAMES]] as [string, readonly string[]][])('closing games of %s: the first one opens, then all take turns', (who, games) => {
    const recent = new Recent();
    const list = Array.from({ length: 40 }, (_, i) => { const past = recent.of(who); const game = nextGame(past, Rng.fromSeed(i), games); past.played(gameId(game)); return game; });
    expect(list[0]).toBe(games[0]);
    expect(new Set(list.slice(0, games.length)).size).toBe(games.length);
    // At least half of the others lie in between.
    for (let i = 0; i < list.length; i++) expect(list.slice(i + 1, i + 1 + Math.floor(games.length / 2))).not.toContain(list[i]);
  });
});

/** The real waiting rooms: three wait, a child picks anybody, the others stay. Returns how much of a visit was there in the one before. */
interface Room { fillSeats(): void; seats: { people: object[]; take(guest: object): void }; data?: Record<string, unknown>; s?: Record<string, unknown> }
function repeats(create: (past: Past | undefined, seed: number) => unknown, ids: (guest: never) => string[], sit: (room: Room, guest: never) => void): number {
  let [again, all] = [0, 0];
  for (let run = 0; run < 12; run++) {
    const past = new Recent().of('x');
    const room = create(past, run * 13 + 1) as Room;
    const luck = Rng.fromSeed(run);
    let before: string[] = [];
    for (let visit = 0; visit < 40; visit++) {
      room.fillSeats();
      const guest = luck.pick(room.seats.people) as never;
      room.seats.take(guest);
      sit(room, guest);
      const now = [...new Set(ids(guest))];
      for (const id of now) past.played(id);
      all += now.length;
      again += now.filter((id) => before.includes(id)).length;
      before = now;
    }
  }
  return again / all;
}
describe('in the waiting room', () => {
  const plans: [string, Plan, number][] = [['trauma', TRAUMA, 0.02], ['ent', ENT, 0.02], ['skin', SKIN, 0.02], ['optics', OPTICS, 0.04], ['beauty', BEAUTY, 0.04], ['neuro', NEURO, 0.1]];
  it.each(plans)('%s hardly ever repeats the visit before', (_, plan, most) => {
    for (const level of ['easy', 'tricky'] as const) {
      const share = repeats((past, seed) => { const c = new Clinic(plan, seed, { past }); Object.assign((c as unknown as Room).data!, { level, patient: 3 }); return c; }, (g: { ids: string[] }) => g.ids,
        (room, g: { head: unknown; ids: string[] }) => Object.assign(room.data!, { head: g.head, cases: g.ids.map((id) => ({ id })) }));
      expect(share, level).toBeLessThanOrEqual(level === 'easy' ? most : most * 2.5);
    }
  });
  it('teeth, hair and tummy repeat clearly less than by lot', () => {
    const teeth = repeats((past, seed) => new Game(seed, { past }), (g: { teeth: { problem: string | null }[] }) => g.teeth.flatMap((t) => t.problem ?? []), (room, g: { teeth: unknown; patient: unknown }) => Object.assign(room.s!, { teeth: g.teeth, patient: g.patient }));
    const hair = repeats((past, seed) => { const s = new Salon(seed, { past }); Object.assign((s as unknown as Room).data!, { customer: 3 }); return s; }, (g: { wishes: Wish[] }) => g.wishes.map(wishId),
      (room, g: { head: unknown; wishes: Wish[] }) => Object.assign(room.data!, { head: g.head, wishes: g.wishes.map((wish) => ({ wish })) }));
    const tummy = repeats((past, seed) => { const b = new Belly(seed, { past }); Object.assign((b as unknown as Room).data!, { patient: 3 }); return b; }, (g: { ids: string[] }) => g.ids,
      (room, g: { head: unknown; ids: string[] }) => Object.assign(room.data!, { head: g.head, troubles: g.ids.map((id) => ({ id })) }));
    expect(teeth).toBeLessThan(0.12);
    expect(hair).toBeLessThan(0.12);
    expect(tummy).toBeLessThan(0.25);
  });
});
