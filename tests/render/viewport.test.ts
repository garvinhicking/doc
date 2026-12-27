import { describe, expect, it } from 'vitest';
import { MIN_WIDTH, SCENE_HEIGHT, fitViewport, freeSide, toScene } from '../../src/render/viewport';

describe('fitViewport', () => {
  it.each([[1024, 768], [1180, 820], [1280, 800], [1920, 1080], [2400, 1080]])('fills %i x %i', (w, h) => {
    const v = fitViewport(w, h);
    expect(v.width * v.scale).toBeCloseTo(w);
    expect(SCENE_HEIGHT * v.scale).toBeCloseTo(h);
    expect(v.width).toBeGreaterThanOrEqual(MIN_WIDTH - 1e-6);
    expect(toScene(v, w, h).x).toBeCloseTo(v.width);
  });

  it('keeps notch and home bar free and uses the side without a notch', () => {
    const insets = freeSide({ left: 59, right: 59, bottom: 29 }, 90);
    expect(insets).toEqual({ left: 59, right: 22, bottom: 29 });
    const v = fitViewport(852, 393, insets);
    expect(v.offsetX).toBeCloseTo(59);
    expect(v.offsetX + v.width * v.scale).toBeCloseTo(830);
    expect(v.offsetY + SCENE_HEIGHT * v.scale).toBeCloseTo(364);
    expect(freeSide({ left: 59, right: 59, bottom: 0 }, 270).left).toBe(22);
    expect(freeSide({ left: 0, right: 0, bottom: 0 }, 90)).toEqual({ left: 0, right: 0, bottom: 0 });
  });

  it('centres the scene outside the supported range', () => {
    const v = fitViewport(800, 800);
    expect(v.offsetY).toBeGreaterThan(0);
    expect(v.offsetX).toBeCloseTo(0);
  });
});
