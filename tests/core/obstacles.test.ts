import { describe, expect, it } from 'vitest';
import { nextStep } from '../../src/core/game';
import { isChild } from '../../src/core/look';
import { OBSTACLES, type ObstacleId } from '../../src/core/obstacles';
import { Driver } from '../support/play';

const ALL = Object.keys(OBSTACLES) as ObstacleId[];
const PULLED = ALL.filter((id) => OBSTACLES[id].distance !== null);

describe('obstacles', () => {
  it('appear sometimes, fit the patient and never on the first one', () => {
    const seen = new Set<ObstacleId | undefined>();
    for (let seed = 0; seed < 45; seed++) {
      const d = new Driver(seed);
      expect(d.s.obstacle).toBe(null);
      for (let i = 0; i < 5; i++) {
        expect(d.autoplay(), `seed ${seed}`).toBeLessThan(300);
        d.wait(3.1).do({ type: 'nextPatient' });
        const id = d.s.obstacle?.id;
        seen.add(id);
        const { kind } = d.s.patient.look;
        if (id === 'cigarette' || id === 'pipe') expect(isChild(kind)).toBe(false);
        if (id === 'longBeard') expect(kind).toBe('man');
      }
    }
    expect(seen).toEqual(new Set([...ALL, undefined]));
  });

  it.each(ALL)('%s keeps the mouth shut and is solved by following the help', (id) => {
    const d = new Driver(1, undefined, id).lights().do({ type: 'order', order: 'aah' }).wait(1);
    expect([d.s.patient.mouthOpen, d.has('mumbled')]).toEqual([0, true]);
    expect(d.autoplay()).toBeLessThan(300);
    expect([d.s.phase, d.has('obstacleGone')]).toEqual(['party', true]);
  });

  it.each(PULLED)('%s slips back after a short pull and comes loose after a long one', (id) => {
    const d = new Driver(1, undefined, id).lights();
    if (id === 'bubblegum') {
      // One long pull only bursts it; peeling needs a second grip.
      d.do({ type: 'pullObstacle', dx: 999, dy: 0 }, { type: 'pullObstacle', dx: 1200, dy: 0 });
      expect(d.s.obstacle).toMatchObject({ burst: true, pull: { x: 0, y: 0 } });
      d.do({ type: 'releaseObstacle' });
      expect(d.has('bubbleBurst')).toBe(true);
    }
    const distance = OBSTACLES[id].distance!;
    d.do({ type: 'pullObstacle', dx: distance * 0.7, dy: 0 }, { type: 'releaseObstacle' });
    expect(d.s.obstacle).toMatchObject({ id, pull: { x: 0, y: 0 } });
    d.do({ type: 'pullObstacle', dx: 0, dy: distance });
    expect(d.s.obstacle).toBe(null);
  });

  it('fit on the screen when pulled straight down from the lowest grip', () => {
    for (const id of PULLED) {
      const { grab, distance } = OBSTACLES[id];
      const lowest = Math.max(...grab.map(([, y]) => y));
      if (id !== 'lollipop') expect(lowest + distance!, id).toBeLessThan(990);
    }
  });

  it('candy floss melts away in water', () => {
    const d = new Driver(1, undefined, 'candyfloss').lights();
    expect(d.hold('shower', { x: 0, y: 620 }, 1).s.obstacle?.id).toBe('candyfloss');
    expect(d.hold('shower', { x: 0, y: 620 }, 1).s.obstacle).toBe(null);
  });

  it('react to a finger on the long beard', () => {
    const d = new Driver(1, undefined, 'longBeard').lights().do({ type: 'tapObstacle' });
    expect([d.has('obstacleTugged'), d.s.obstacle?.progress]).toEqual([true, 0]);
  });

  it('the long beard needs the razor', () => {
    const d = new Driver(1, undefined, 'longBeard').lights().do({ type: 'pullObstacle', dx: 900, dy: 0 }, { type: 'tapObstacle' });
    expect(nextStep(d.s)).toMatchObject({ type: 'tray', tool: 'razor', tooth: null });
    d.do({ type: 'takeTool', tool: 'razor' });
    expect(nextStep(d.s)).toEqual({ type: 'obstacle', tool: 'razor' });
    expect(d.hold('razor', { x: 0, y: 650 }, 2.6).s.obstacle).toBe(null);
  });
});
