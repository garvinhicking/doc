import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { PICTURES, TONES } from '../../src/core/recall';
import { MEMORY_TEXT, drawMemory } from '../../src/render/recall-art';

const ALL = [...PICTURES, ...TONES];
describe('memories', () => {
  it('all look different, fit into their bubble and have their own story', () => {
    const seen = new Set<string>();
    for (const m of ALL) {
      const g = new Graphics();
      drawMemory(g, m, 0, 0);
      const { minX, maxX, minY, maxY } = g.bounds;
      expect(Math.max(-minX, maxX, -minY, maxY), m).toBeLessThan(80);
      expect(Math.max(maxX - minX, maxY - minY), m).toBeGreaterThan(70);
      seen.add([minX, maxX, minY, maxY, g.context.instructions.length].map((v) => v.toFixed(2)).join());
    }
    expect(seen.size).toBe(40);
    expect(new Set(Object.values(MEMORY_TEXT)).size).toBe(40);
    for (const text of Object.values(MEMORY_TEXT)) expect(text.length).toBeLessThan(75);
  });
});
