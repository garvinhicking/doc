import { describe, expect, it } from 'vitest';
import { Camera } from '../../src/render/camera';

describe('camera', () => {
  it('arrives softly at its target', () => {
    const camera = new Camera();
    camera.approach(1.25, 1 / 60);
    expect(camera.zoom).toBeGreaterThan(1);
    expect(camera.zoom).toBeLessThan(1.05);
    for (let i = 0; i < 300; i++) camera.approach(1.25, 1 / 60);
    expect(camera.zoom).toBe(1.25);
  });

  it('turns places back and forth', () => {
    const camera = new Camera();
    camera.zoom = 1.2;
    const { x, y } = camera.toWorld(camera.toScreen({ x: -120, y: 733 }));
    expect([x, y].map(Math.round)).toEqual([-120, 733]);
  });
});
