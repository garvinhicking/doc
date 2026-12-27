import { describe, expect, it } from 'vitest';
import { type SwitchDrag, dimLevel, togglesOnRelease } from '../../src/app/switches';
import { Game } from '../../src/core/game';
import { MOUTH_TARGET } from '../../src/core/geometry';
import { BIB_HOME, BIB_STYLES, LAMP_MODELS } from '../../src/core/practice';
import { Driver } from '../support/play';

describe('equipment', () => {
  it('uses every lamp model and bib', () => {
    const states = Array.from({ length: 200 }, (_, seed) => new Game(seed).state);
    expect(new Set(states.map((s) => s.lampModel))).toEqual(new Set(LAMP_MODELS));
    expect(new Set(states.map((s) => s.bib.style))).toEqual(new Set(BIB_STYLES));
  });

  it('changes with every patient', () => {
    for (let seed = 0; seed < 25; seed++) {
      const d = new Driver(seed);
      d.autoplay();
      const { lampModel, bib } = d.s;
      d.wait(3.1).do({ type: 'nextPatient' });
      expect(d.s.lampModel).not.toBe(lampModel);
      expect([d.s.bib.worn, d.s.bib.style === bib.style]).toEqual([false, false]);
    }
  });
});

describe('dimmer', () => {
  it('follows the level and is on from one half', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'dimLamp', lamp: 0, level: 0.4 });
    expect([d.s.lamps[0]!.level, d.s.lamps[0]!.on]).toEqual([0.4, false]);
    d.do({ type: 'dimLamp', lamp: 0, level: 0.6 }, { type: 'dimLamp', lamp: 0, level: 0.9 });
    expect(d.log.filter((e) => e.type === 'lampSwitched')).toEqual([{ type: 'lampSwitched', lamp: 0, on: true }]);
  });
});

describe('switch gestures', () => {
  const drag = (dx: number, dy: number): SwitchDrag => ({ dx, dy });
  it.each(LAMP_MODELS)('%s accepts a tap', (model) => expect(togglesOnRelease(model, drag(3, 4))).toBe(true));
  it('needs the right movement', () => {
    expect([togglesOnRelease('cord', drag(0, 50)), togglesOnRelease('cord', drag(0, -50))]).toEqual([true, false]);
    expect([togglesOnRelease('knob', drag(30, 30)), togglesOnRelease('knob', drag(15, 5))]).toEqual([true, false]);
    expect(togglesOnRelease('dimmer', drag(40, 0))).toBe(false);
    expect([dimLevel(0, drag(200, 0)), dimLevel(1, drag(-200, 0)), dimLevel(0, drag(39, 0))]).toEqual([1, 0, 0.5]);
  });
});

describe('bib', () => {
  it('is fastened at the neck and slides back otherwise', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'moveBib', x: 500, y: 300 }, { type: 'dropBib' });
    expect([d.s.bib.worn, d.s.bib.pos, d.has('bibMissed')]).toEqual([false, BIB_HOME, true]);
    d.do({ type: 'moveBib', x: -60, y: 780 }, { type: 'dropBib' });
    expect(d.s.bib.worn).toBe(true);
  });

  it('is required, in any order', () => {
    const lamps = [0, 1, 2].flatMap((lamp) => [{ type: 'toggleLamp', lamp } as const, { type: 'aimLamp', lamp, ...MOUTH_TARGET } as const]);
    const d = new Driver().do({ type: 'start' }, ...lamps, { type: 'help' });
    expect([d.s.phase, d.s.hint.step]).toEqual(['lights', { type: 'bib' }]);
    expect(d.do({ type: 'wearBib' }).s.phase).toBe('treat');
    expect(new Driver().do({ type: 'start' }, { type: 'wearBib' }, ...lamps).s.phase).toBe('treat');
  });
});
