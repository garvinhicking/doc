import { describe, expect, it } from 'vitest';
import { Game } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import { type ScriptEntry, replay } from '../support/play';
import { FixedStepper, MAX_CATCH_UP, STEP } from '../../src/core/stepper';

describe('Rng', () => {
  it('is reproducible and differs between seeds', () => {
    const seq = (seed: number) => { const r = Rng.fromSeed(seed); return Array.from({ length: 20 }, () => r.next()).join(); };
    expect(seq(7)).toBe(seq(7));
    expect(new Set(Array.from({ length: 200 }, (_, i) => seq(i))).size).toBe(200);
  });

  it('keeps int in range and shuffle complete', () => {
    const r = Rng.fromSeed(1);
    for (let i = 0; i < 2000; i++) { const n = r.int(2, 5); expect(n >= 2 && n <= 5).toBe(true); }
    expect(r.shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('FixedStepper', () => {
  it.each([30, 60, 90, 120, 144])('runs 120 steps per second at %i fps', (fps) => {
    const s = new FixedStepper();
    let steps = 0;
    for (let i = 0; i < fps * 10; i++) steps += s.advance(1 / fps);
    expect(Math.abs(steps - 1200)).toBeLessThanOrEqual(1);
  });

  it('limits catching up after a long pause', () => {
    expect(new FixedStepper().advance(60)).toBe(Math.round(MAX_CATCH_UP / STEP));
  });
});

describe('Game', () => {
  it('reports a valid command once and ignores an invalid one', () => {
    const g = new Game(1);
    g.dispatch({ type: 'start' });
    expect(g.drainEvents().filter((e) => e.type === 'gameStarted')).toHaveLength(1);
    const before = JSON.stringify(g.state);
    g.dispatch({ type: 'start' });
    expect(g.drainEvents()).toEqual([]);
    expect(JSON.stringify(g.state)).toBe(before);
  });
});

describe('replay', () => {
  const script: ScriptEntry[] = [
    { step: 40, command: { type: 'start' } },
    ...[0, 1, 2].flatMap((lamp): ScriptEntry[] => [
      { step: 50 + lamp, command: { type: 'toggleLamp', lamp } },
      { step: 60 + lamp, command: { type: 'aimLamp', lamp, x: 10, y: 620 } },
      { step: 70 + lamp, command: { type: 'releaseLamp', lamp } },
    ]),
    { step: 80, command: { type: 'wearBib' } },
    { step: 90, command: { type: 'order', order: 'aah' } },
    { step: 200, command: { type: 'takeTool', tool: 'drill' } },
    { step: 210, command: { type: 'pointer', x: 94, y: 322, down: true } },
  ];

  it('gives identical state and events for the same seed and inputs', () => {
    expect(replay(5, script, 120, 20)).toEqual(replay(5, script, 120, 20));
    expect(replay(5, script, 120, 20).state).not.toEqual(replay(6, script, 120, 20).state);
  });

  it('is identical at 60 and 120 fps', () => {
    expect(replay(5, script, 60, 20)).toEqual(replay(5, script, 120, 20));
  });
});
