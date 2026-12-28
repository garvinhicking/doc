import { describe, expect, it } from 'vitest';
import { BEAUTY_TOOLS } from '../../src/core/beauty';
import { BELLY_TOOLS } from '../../src/core/belly';
import { TOOLS } from '../../src/core/content';
import { ENT_TOOLS } from '../../src/core/ent';
import { OPTICS_TOOLS } from '../../src/core/optics';
import { SALON_TOOLS } from '../../src/core/salon-content';
import { SKIN_TOOLS } from '../../src/core/skin';
import { TRAUMA_TOOLS } from '../../src/core/trauma';
import { armFor, gestureOf, isKnown, poseOf, verbOf } from '../../src/render/gestures';

const tools = [...new Set<string>([...Object.keys(TOOLS), ...SALON_TOOLS, ...BELLY_TOOLS, ...ENT_TOOLS, ...SKIN_TOOLS, ...OPTICS_TOOLS, ...TRAUMA_TOOLS, ...BEAUTY_TOOLS])];

describe('arm', () => {
  it('is the left one in the left half and the right one in the right half', () => {
    for (const now of [1, -1] as const) for (const x of [41, 100, 700]) expect([armFor(-x, now), armFor(x, now)]).toEqual([-1, 1]);
  });
  it('does not flutter in the middle', () => {
    for (const now of [1, -1] as const) for (const x of [-39, 0, 39]) expect(armFor(x, now)).toBe(now);
  });
});

describe('gestures', () => {
  it.each(tools)('%s is used in its own way and visibly moves when it is set off', (tool) => {
    expect(isKnown(tool)).toBe(true);
    expect(verbOf(tool).length).toBeLessThanOrEqual(11);
    expect(poseOf(gestureOf(tool), 1, 0.2)).not.toEqual(poseOf(gestureOf(tool), 0, 0.2));
  });
  it('while aiming the tool is close to the place, never beside it', () => {
    for (const tool of tools) {
      const { x, y, swing, turn } = poseOf(gestureOf(tool), 0, 0);
      expect([x, swing, turn]).toEqual([0, 0, 0]);
      expect(y).toBeLessThanOrEqual(24);
    }
  });
  it('while held the tool stays at the place that was aimed at', () => {
    for (const tool of tools) for (const since of [0, 0.1, 0.5, 2]) {
      const { x, y } = poseOf(gestureOf(tool), 1, since);
      expect(Math.hypot(x, y)).toBeLessThan(20);
    }
  });
});
