import { describe, expect, it } from 'vitest';
import { AT_HOME, EXITS, exitPose, pickExit } from '../../src/render/waiting-exits';

/** Height and half the width of a figure. */
const [TALL, HALF] = [640, 160];

describe.each(EXITS)('leaving the waiting room: %s', (exit) => {
  it('begins in place and ends out of the picture, on both sides', () => {
    for (const side of [-1, 1] as const) {
      expect(exitPose(exit, 0, side, 1500, 1600)).toEqual(AT_HOME);
      const end = exitPose(exit, 1, side, 1500, 1600);
      expect(Math.abs(end.x) >= 1500 || end.y <= -1600 * 0.99).toBe(true);
      expect(exitPose(exit, 3, side, 1500, 1600)).toEqual(end);
    }
  });
  it('never jumps, and nobody sinks into the floor', () => {
    let before = exitPose(exit, 0, 1, 1500, 1600);
    for (let i = 1; i <= 130; i++) {
      const now = exitPose(exit, i / 130, 1, 1500, 1600);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(60);
      expect(Math.abs(now.turn - before.turn)).toBeLessThan(0.2);
      expect(now.y).toBeLessThanOrEqual(1e-9);
      before = now;
    }
  });
});
it('crawling goes head first', () => {
  for (const side of [-1, 1] as const) {
    const { x, turn } = exitPose('crawl', 0.7, side, 1500, 1600);
    // The head is where the feet are not: turned by 90 degrees towards the side it moves to.
    expect(Math.sign(Math.sin(turn) * TALL)).toBe(Math.sign(x));
    expect(Math.abs(Math.cos(turn) * TALL)).toBeLessThan(HALF);
  }
});
it('all ways out are used, the simple one most of all', () => {
  const count = Object.fromEntries(EXITS.map((e) => [e, 0]));
  for (let i = 0; i < 1000; i++) count[pickExit(() => i / 1000)]!++;
  for (const exit of EXITS) expect(count[exit]).toBeGreaterThan(150);
  expect(Math.max(...Object.values(count))).toBe(count.hop);
});
