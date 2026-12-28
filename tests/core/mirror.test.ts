import { describe, expect, it } from 'vitest';
import { LOUPE, LOUPE_RADIUS } from '../../src/core/fine';
import { nextStep } from '../../src/core/game';
import { TOOTH_COUNT, toothBox } from '../../src/core/geometry';
import { DIFFICULTIES } from '../../src/core/level';
import { MIRROR_PAN, MIRROR_RISE, MIRROR_TABS, MIRROR_ZOOM, TAB_RADIUS, biteSpot, createMirror, frontAt, mirrorPoint, toothInMirror } from '../../src/core/mirror';
import { Driver } from '../support/play';

const open = (d: Driver): Driver => d.do({ type: 'takeTool', tool: 'mirror' }).wait(0.8);
const tap = (d: Driver, x: number, y: number): Driver => { const at = (down: boolean) => () => d.game.dispatch({ type: 'pointer', x: LOUPE.x + x, y: LOUPE.y + y, down }); return d.wait(0.05, at(false)).wait(0.1, at(true)).wait(0.05, at(false)); };
const teeth = Array.from({ length: TOOTH_COUNT }, (_, i) => i);

describe('what the mirror shows', () => {
  it('every tooth can be brought into the glass from the front and is found there', () => {
    for (const i of teeth) {
      const b = toothBox(i, 1);
      const m = { ...createMirror(false), pan: Math.max(-MIRROR_PAN, Math.min(MIRROR_PAN, b.x)), rise: Math.max(-MIRROR_RISE, Math.min(MIRROR_RISE, b.y - frontAt(1))) };
      const p = { x: (b.x - m.pan) * MIRROR_ZOOM, y: (b.y - frontAt(1) - m.rise) * MIRROR_ZOOM };
      expect(Math.hypot(p.x, p.y), `tooth ${i}`).toBeLessThan(LOUPE_RADIUS - 40);
      expect(toothInMirror(m, p, 1)).toBe(i);
    }
  });
  it('all chewing surfaces of a row lie in the glass, apart from each other and from the buttons', () => {
    for (const view of ['upper', 'lower'] as const) {
      const row = teeth.filter((i) => (view === 'upper') === i < 8);
      for (const i of row) {
        const s = biteSpot(i);
        expect(Math.hypot(s.x, s.y) + s.h, `tooth ${i}`).toBeLessThan(LOUPE_RADIUS);
        expect(toothInMirror({ ...createMirror(false), view }, s, 1)).toBe(i);
        for (const t of Object.values(MIRROR_TABS)) expect(Math.hypot(s.x - t.x, s.y - t.y)).toBeGreaterThan(TAB_RADIUS + s.h - 6);
        for (const k of row) if (k !== i) { const o = biteSpot(k); expect(Math.hypot(s.x - o.x, s.y - o.y)).toBeGreaterThan((s.w + o.w) * 0.85); }
      }
    }
  });
});

describe('using the mirror', () => {
  it.each(DIFFICULTIES)('is there at any time of a treatment and changes nothing (%s)', (level) => {
    const d = new Driver(3, ['cavity', 'plaque']).do({ type: 'start', level }).ready();
    const i = d.firstSick();
    d.hold('drill', () => d.tooth(i), 1.5);
    const { progress } = d.s.teeth[i]!;
    const work = d.s.teeth[i]!.fine!.dirt.join();
    open(d);
    expect([d.s.mirror?.view, d.s.closeup, d.s.tool.active]).toEqual(['front', null, 'drill']);
    d.do({ type: 'turnMirror', view: 'upper' }).wait(0.5);
    for (let k = -3; k <= 3; k++) tap(d, k * 70, -60);
    expect([d.s.teeth[i]!.progress, d.s.teeth[i]!.fine!.dirt.join(), d.has('reaction'), d.has('wrongTool')]).toEqual([progress, work, false, false]);
    d.do({ type: 'closeGame' });
    expect([d.s.mirror, d.s.tool.active, d.has('mirrorClosed')]).toEqual([null, 'drill', true]);
  });
  it('opens the mouth, holds the patient still, and the tongue comes back out', () => {
    const d = new Driver(3, ['coatedTongue']).ready().do({ type: 'order', order: 'tongueOut' }).wait(0.8);
    open(d);
    expect([d.s.patient.tongueWanted, d.s.patient.mouthOpen]).toEqual([false, 1]);
    d.wait(40);
    expect([d.s.patient.mouthWanted, d.s.mirror !== null]).toEqual([true, true]);
    d.do({ type: 'closeGame' });
    expect(d.s.patient.tongueWanted).toBe(true);
  });
  it('a tapped tooth tells what hurts, from the front and from the chewing side', () => {
    const d = open(new Driver(3, ['cavity']).ready());
    const i = d.firstSick();
    d.do({ type: 'turnMirror', view: i < 8 ? 'upper' : 'lower' }).wait(0.2);
    tap(d, biteSpot(i).x, biteSpot(i).y);
    expect(d.s.examined).toBe(i);
    expect(d.log.filter((e) => e.type === 'examined')).toEqual([{ type: 'examined', tooth: i }]);
    const healthy = biteSpot(i % 8 === 3 ? i + 1 : (i < 8 ? 3 : 11));
    tap(d, healthy.x, healthy.y);
    expect(d.log.at(-1)).toEqual({ type: 'examined', tooth: null });
  });
  it('the finger that opened it neither moves nor taps', () => {
    const d = new Driver(3, ['cavity']).ready();
    d.wait(0.1, () => d.game.dispatch({ type: 'pointer', x: -200, y: 500, down: true }));
    d.do({ type: 'takeTool', tool: 'mirror' });
    let x = -200;
    d.wait(0.5, () => d.game.dispatch({ type: 'pointer', x: x += 5, y: 500, down: true }));
    expect([d.s.mirror!.pan, d.has('examined')]).toEqual([0, false]);
  });
  it('waits while something is in the mouth, in the dark or during a surprise', () => {
    const d = new Driver(3, ['cavity'], 'lollipop').ready();
    open(d);
    expect([d.s.mirror, d.has('mirrorRefused')]).toEqual([null, true]);
    const e = new Driver(7).do({ type: 'practice', level: 'easy', surprise: 'germs' }).wait(0.5);
    open(e);
    expect([e.s.mirror, e.has('mirrorRefused')]).toEqual([null, true]);
  });
  it('looking around does not solve another exercise, and the question mark leads back to it', () => {
    for (const exercise of [{ problem: 'cavity' }, { problem: 'stuck', step: 0 }] as const) {
      const d = open(new Driver(7).do({ type: 'practice', level: 'easy', ...exercise }));
      if (!d.s.mirror) throw new Error('closed');
      for (const sight of ['left', 'right', 'upper', 'lower'] as const) d.look(sight);
      expect(d.s.partyAt).toBe(Infinity);
      expect(nextStep(d.s)).toEqual({ type: 'mirror', go: null });
      d.do({ type: 'help' });
      expect([d.s.mirror, nextStep(d.s).type === 'mirror']).toEqual([null, false]);
    }
  });
  it('the exercise with the mirror stays one after closing it, and goes on where it was', () => {
    const d = new Driver(7).do({ type: 'practice', level: 'easy', setup: 'mirror' }).wait(1);
    d.look('left').look('upper').do({ type: 'closeGame' });
    expect(nextStep(d.s)).toEqual({ type: 'mirror', go: 'open' });
    open(d);
    expect(nextStep(d.s)).toEqual({ type: 'mirror', go: 'right' });
    d.look('right').look('lower');
    expect(d.s.partyAt).toBeLessThan(Infinity);
  });
  it('a long and wobbly press is a tap, a swipe is not', () => {
    const d = open(new Driver(3, ['cavity']).ready());
    const press = (dx: number): number => {
      const before = d.log.filter((e) => e.type === 'examined').length;
      let k = 0;
      const p = mirrorPoint(d.s.mirror!, 3, 1);
      d.wait(0.05, () => d.game.dispatch({ type: 'pointer', x: 0, y: LOUPE.y, down: false }));
      d.wait(1, () => { k = Math.min(1, k + 1 / 60); d.game.dispatch({ type: 'pointer', x: LOUPE.x + p.x + dx * k, y: LOUPE.y + p.y, down: true }); });
      d.wait(0.05, () => d.game.dispatch({ type: 'pointer', x: 0, y: LOUPE.y, down: false }));
      return d.log.filter((e) => e.type === 'examined').length - before;
    };
    expect([press(25), press(120)]).toEqual([1, 0]);
  });
  it('no surprise begins while somebody looks, and the question mark leads back to work', () => {
    const d = open(new Driver(3, ['cavity', 'plaque'], undefined, undefined, 'germs').ready());
    Object.assign(d.s.surprise!, { steps: 0 });
    d.wait(8);
    expect(d.s.surprise!.stage).toBe('waiting');
    expect(nextStep(d.s)).toEqual({ type: 'mirror', go: null });
    d.do({ type: 'help' });
    expect([d.s.mirror, d.s.hint.step.type === 'mirror']).toEqual([null, false]);
  });
});
