import { describe, expect, it } from 'vitest';
import { MIN_WIDTH, SCENE_HEIGHT, fitViewport, toScene } from '../../src/render/viewport';

describe('fitViewport', () => {
  it.each([[1024, 768], [1180, 820], [1280, 800], [1920, 1080], [2400, 1080]])('fills %i x %i', (w, h) => {
    const v = fitViewport(w, h);
    expect(v.width * v.scale).toBeCloseTo(w);
    expect(SCENE_HEIGHT * v.scale).toBeCloseTo(h);
    expect(v.width).toBeGreaterThanOrEqual(MIN_WIDTH - 1e-6);
    expect(toScene(v, w, h).x).toBeCloseTo(v.width);
  });

  it('centres the scene outside the supported range', () => {
    const v = fitViewport(800, 800);
    expect(v.offsetY).toBeGreaterThan(0);
    expect(v.offsetX).toBeCloseTo(0);
  });
});
