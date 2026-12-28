import { describe, expect, it } from 'vitest';
import { finaleAfter } from '../../src/core/finales';
import { FULL, PARTS, PUMP_SECONDS, type Part, Pump, type PumpEvent, type Shape, suits } from '../../src/core/pump';

const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const begin = (seed = 1, level: 'easy' | 'tricky' = 'easy'): Pump => { const p = new Pump(seed); p.dispatch({ type: 'start', level }); return p; };
const wait = (p: Pump, seconds: number): void => { for (let i = 0; i < seconds * 120; i++) p.tick(); };
const work = (p: Pump, part: Part, flow: 1 | -1, seconds: number): void => { p.dispatch({ type: 'hose', part }); p.dispatch({ type: 'valve', flow }); wait(p, seconds); p.dispatch({ type: 'valve', flow: 0 }); wait(p, 0.05); };
/** Fills orders like a child: looks, plugs, pumps in short strokes. */
function play(p: Pump, think: number): number {
  for (let n = 0; n < 400 && p.state.phase === 'play' && p.state.order; n++) {
    const next = (Object.entries(p.state.order) as [Part, Shape][]).find(([part, shape]) => !suits(p.state.air[part], shape));
    if (!next) { wait(p, 0.1); continue; }
    const [part, shape] = next;
    if (part !== p.state.hose) wait(p, think);
    const goal = { full: 0.85, normal: 0, empty: -0.85 }[shape];
    work(p, part, goal > p.state.air[part] ? 1 : -1, 0.2);
  }
  p.dispatch({ type: 'off' });
  wait(p, 4.2);
  return p.state.stars;
}

describe('body pump', () => {
  it.each(PARTS)('%s is pumped up and emptied without the rest', (part) => {
    const p = begin();
    work(p, part, 1, 0.8);
    expect(p.state.air[part]).toBeGreaterThan(0.5);
    for (const other of PARTS) if (other !== part) expect(p.state.air[other]).toBe(0);
    work(p, part, -1, 3);
    expect(p.state.air[part]).toBe(-1);
  });
  it('what has been pumped stays when the hose moves on', () => {
    const p = begin();
    work(p, 'armLeft', 1, 0.6);
    const { armLeft } = p.state.air;
    work(p, 'legRight', -1, 0.6);
    expect(p.state.air.armLeft).toBe(armLeft);
  });
  it('nothing bursts, it only creaks', () => {
    const p = begin();
    work(p, 'belly', 1, 5);
    expect(p.state.air.belly).toBe(1);
    expect(p.drainEvents().filter((e) => e.type === 'creaked').length).toBeGreaterThan(2);
  });
  it('all full floats, all empty is a skeleton', () => {
    for (const [flow, type] of [[1, 'floating'], [-1, 'skeleton']] as const) {
      const p = begin();
      for (const part of PARTS) work(p, part, flow, 1.4);
      expect(p.drainEvents().filter((e) => e.type === type)).toHaveLength(1);
    }
  });
  it('an order counts once it fits and the pump rests, then the next one comes', () => {
    const p = begin(3);
    const first = JSON.stringify(p.state.order);
    for (const [part, shape] of Object.entries(p.state.order!) as [Part, Shape][]) work(p, part, shape === 'full' ? 1 : -1, 1.1);
    expect(p.state.points).toBe(1);
    expect(p.drainEvents()).toContainEqual({ type: 'served', count: 1 });
    expect(JSON.stringify(p.state.order)).not.toBe(first);
  });
  it.each(seeds)('orders are never done already and can always be done (seed %i)', (seed) => {
    for (const level of ['easy', 'tricky'] as const) {
      const p = begin(seed, level);
      expect(Object.entries(p.state.order!).some(([part, shape]) => !suits(p.state.air[part as Part], shape))).toBe(true);
      expect(play(p, 0.7)).toBe(3);
      expect(p.state.air).toEqual(Object.fromEntries(PARTS.map((part) => [part, 0])));
    }
  });
  it('taking off the hose gives everything back, at any time', () => {
    const p = begin();
    work(p, 'head', 1, 1.3); work(p, 'legLeft', -1, 1.3);
    p.dispatch({ type: 'off' });
    wait(p, 4.2);
    expect(p.state.phase).toBe('done');
    expect(Object.values(p.state.air).every((v) => v === 0)).toBe(true);
    expect(p.state.stars).toBe(1);
  });
  it('ends by itself with a star, whatever anybody does', () => {
    const p = begin();
    const events: PumpEvent[] = [];
    for (let i = 0; i < (PUMP_SECONDS + 5) * 120; i++) { p.tick(); events.push(...p.drainEvents()); }
    expect(events).toEqual([{ type: 'released' }, { type: 'landed' }, { type: 'finished', stars: 1 }]);
    expect(FULL).toBeLessThan(1);
  });
  it('is the same for the same seed', () => { const run = (): string => { const p = begin(9, 'tricky'); play(p, 0.4); return JSON.stringify(p.state); }; expect(run()).toBe(run()); });
});

describe('several games after a visit', () => {
  it('the first one opens, all have their turn, none comes twice in a row', () => {
    for (const count of [1, 2, 3, 6]) for (const seed of seeds) {
      const list = Array.from({ length: count * 4 }, (_, i) => finaleAfter(i, count, seed));
      expect(list[0]).toBe(0);
      for (let r = 0; r < 4; r++) expect([...list.slice(r * count, (r + 1) * count)].sort()).toEqual(Array.from({ length: count }, (_, i) => i));
      if (count > 1) list.forEach((v, i) => { if (i) expect(v).not.toBe(list[i - 1]); });
    }
  });
});
