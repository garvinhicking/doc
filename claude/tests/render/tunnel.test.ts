import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { Race } from '../../src/core/race';
import { PIECE } from '../../src/core/race-track';
import { BEHIND, type Projection, Tunnel, reachOf } from '../../src/render/tunnel';

describe('tunnel', () => {
  it.each([1, 2, 3])('obstacles come closer without a jump, seed %i', (seed) => {
    const race = new Race(seed);
    race.dispatch({ type: 'start', level: 'easy' });
    const { track } = race.state;
    const tunnel = new Tunnel(new Container());
    let worst = 0;
    // One frame at even speed is about this long.
    for (const o of track.obstacles.filter((o) => o.z > 170).slice(0, 12)) {
      let last: Projection | null = null;
      let step: number | null = null;
      for (let z = o.z - 150; z < o.z - 15; z += 0.34) {
        tunnel.update(race.state, z - BEHIND, 0, 0);
        const p = tunnel.project(o.z, o.x, o.y)!;
        if (last) {
          const now = p.x - last.x;
          if (step !== null) worst = Math.max(worst, Math.abs(now - step));
          step = now;
        }
        last = p;
      }
    }
    expect(worst).toBeLessThan(0.5);
  });
  it.each([0.34, 0.56])('the light goes as far on the screen as the finger, eye following by %f', (lead) => {
    const race = new Race(1);
    race.dispatch({ type: 'start', level: 'simple' });
    const tunnel = new Tunnel(new Container());
    const at = (x: number): number => { tunnel.update(race.state, 100 - BEHIND, x * lead, 0); return tunnel.project(100, x, 0)!.x; };
    expect(at(0.5) - at(0)).toBeCloseTo(0.5 * reachOf(lead), 6);
  });
  it('is straight up to the light, so one steers what one sees', () => {
    const race = new Race(1);
    race.dispatch({ type: 'start', level: 'easy' });
    const tunnel = new Tunnel(new Container());
    tunnel.update(race.state, 40 * PIECE - BEHIND, 0, 0);
    expect(tunnel.project(40 * PIECE, 0, 0)!.x).toBe(0);
    expect(tunnel.project(43 * PIECE, 0, 0)!.x).not.toBe(0);
  });
});
