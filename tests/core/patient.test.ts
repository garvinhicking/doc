import { describe, expect, it } from 'vitest';
import { ORDERS } from '../../src/core/content';
import { Game, eyeAreas } from '../../src/core/game';
import { type Point, NOSE, TOOTH_COUNT, contactAt, isUpper, toFace, toScenePoint, toothBox } from '../../src/core/geometry';
import {
  BACKGROUNDS, BEARDS, BROW_SHAPES, EARRINGS, EYE_COLORS, EYE_SHAPES, HAIR_COLORS, HAIR_STYLES, KID_DETAILS, KINDS, MIN_CONTRAST, NECKLACES, PIERCINGS, SILHOUETTES, SKINS,
  TOOTH_SHAPES, colorDistance, createLook, isChild,
} from '../../src/core/look';
import { Rng } from '../../src/core/rng';
import { Driver } from '../support/play';

const SEEDS = Array.from({ length: 300 }, (_, i) => i);

describe('look', () => {
  const looks = SEEDS.map((s) => createLook(Rng.fromSeed(s)));
  it.each([
    ['kind', KINDS], ['skin', SKINS], ['hairColor', HAIR_COLORS], ['eyeColor', EYE_COLORS], ['background', BACKGROUNDS],
    ['eyeShape', EYE_SHAPES], ['brows', BROW_SHAPES], ['browColor', HAIR_COLORS], ['teeth', TOOTH_SHAPES], ['earrings', EARRINGS], ['beard', BEARDS],
    ['necklace', NECKLACES], ['piercing', PIERCINGS], ['kidDetail', KID_DETAILS],
    ['hair', [...new Set(Object.values(HAIR_STYLES).flat())]],
  ] as const)('uses every %s', (key, values) => {
    expect(new Set<unknown>(looks.map((l) => l[key]))).toEqual(new Set<unknown>(values));
  });

  it('uses every silhouette', () => expect(new Set(looks.map((l) => l.shape.silhouette))).toEqual(new Set(SILHOUETTES)));

  it('fits the kind', () => {
    for (const l of looks) {
      if (l.kind !== 'man') expect(l.beard).toBe('none');
      if (isChild(l.kind)) expect(l.piercing).toBe('none');
      if (!isChild(l.kind)) expect(l.kidDetail).toBe('none');
      if (l.kind !== 'woman') expect(l.makeup).toBe(null);
    }
  });

  it('keeps hair and background apart', () => {
    for (const l of looks) expect(colorDistance(l.hairColor, l.background)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it('is always crooked, but keeps the eyes where they can be hit', () => {
    for (const { shape } of looks) {
      expect(Math.abs(shape.lean)).toBeGreaterThanOrEqual(0.09);
      expect(Math.max(...shape.eyes) / Math.min(...shape.eyes)).toBeGreaterThan(1.1);
    }
    for (const look of looks) {
      eyeAreas(look).forEach((e, eye) => {
        const outer = { x: e.x + (eye ? 0.8 : -0.8) * e.rx, y: e.y };
        for (const tip of [e, outer]) {
          expect(contactAt({ eyes: eyeAreas(look), tip, finger: tip, open: 1, tongueOut: 0, sick: [], waiting: [] })).toEqual({ kind: 'eye', eye });
        }
      });
    }
  });

  it('gives children bigger eyes and shorter skulls', () => {
    const [kids, adults] = [looks.filter((l) => isChild(l.kind)), looks.filter((l) => !isChild(l.kind))];
    expect(Math.min(...kids.map((l) => Math.max(...l.shape.eyes)))).toBeGreaterThan(Math.max(...adults.map((l) => Math.max(...l.shape.eyes))));
    expect(Math.max(...kids.map((l) => l.shape.topHeight))).toBeLessThan(Math.min(...adults.map((l) => l.shape.topHeight)));
  });

  it('differs from the previous patient', () => {
    for (const s of SEEDS) {
      const rng = Rng.fromSeed(s);
      const a = createLook(rng);
      const b = createLook(rng, a);
      expect(b.kind !== a.kind && b.background !== a.background).toBe(true);
    }
  });
});

describe('problems', () => {
  it('gives 3 to 5 sick teeth in both jaws', () => {
    const counts = new Set<number>();
    for (const s of SEEDS) {
      const sick = new Game(s).state.teeth.flatMap((t, i) => (t.problem ? [i] : []));
      counts.add(sick.length);
      expect(new Set(new Game(s).state.teeth.map((t) => t.problem))).toEqual(new Set([null, 'cavity', 'plaque']));
      expect(sick.some(isUpper) && sick.some((i) => !isUpper(i))).toBe(true);
    }
    expect([...counts].sort()).toEqual([3, 4, 5]);
  });
});

const at = (p: Point, open: number, tongueOut: number) => contactAt({ eyes: [], tip: p, finger: p, open, tongueOut, sick: [], waiting: [] });

describe('geometry', () => {
  it('hits every tooth, eyes, nose and skin', () => {
    for (let i = 0; i < TOOTH_COUNT; i++) expect(at(toothBox(i, 1), 1, 0)).toEqual({ kind: 'tooth', tooth: i });
    expect(at(NOSE, 0, 0).kind).toBe('nose');
    expect(at({ x: 0, y: 200 }, 0, 0).kind).toBe('skin');
    expect(at({ x: 600, y: 200 }, 1, 0).kind).toBe('none');
  });

  it('hides teeth behind closed lips and lower teeth behind the tongue', () => {
    expect(at(toothBox(2, 0), 0, 0).kind).toBe('skin');
    expect(at(toothBox(11, 1), 1, 1).kind).not.toBe('tooth');
    expect(at(toothBox(3, 1), 1, 1).kind).toBe('tooth');
  });

  it('keeps upper and lower teeth apart when open', () => {
    for (let c = 0; c < 8; c++) {
      const a = toothBox(c, 1);
      const b = toothBox(c + 8, 1);
      expect(b.y - b.height / 2 - (a.y + a.height / 2)).toBeGreaterThan(20);
    }
  });

  it('converts between scene and face', () => {
    const head = { x: 20, y: -5, angle: 0.2 };
    const p = toFace(toScenePoint({ x: 33, y: 512 }, head), head);
    expect(p.x).toBeCloseTo(33);
    expect(p.y).toBeCloseTo(512);
  });
});

describe('lamps', () => {
  it('start off, unaligned, and switch one at a time', () => {
    const d = new Driver().do({ type: 'start' });
    expect(d.s.lamps.map((l) => [l.on, l.aligned])).toEqual([[false, false], [false, false], [false, false]]);
    d.do({ type: 'toggleLamp', lamp: 1 });
    expect(d.s.lamps.map((l) => l.on)).toEqual([false, true, false]);
  });

  it('snap only when on and near the mouth', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'aimLamp', lamp: 0, x: 40, y: 650 }, { type: 'releaseLamp', lamp: 0 });
    expect(d.s.lamps[0]!.aligned).toBe(false);
    d.do({ type: 'toggleLamp', lamp: 0 });
    expect(d.s.lamps[0]!.aligned).toBe(true);
    d.do({ type: 'toggleLamp', lamp: 1 }, { type: 'aimLamp', lamp: 1, x: 300, y: 650 }, { type: 'releaseLamp', lamp: 1 });
    expect(d.s.lamps[1]!.aligned).toBe(false);
  });

  it('gate the treatment', () => {
    const d = new Driver().do({ type: 'start' }, { type: 'takeTool', tool: 'drill' }, { type: 'order', order: 'aah' });
    expect(d.has('tooDark')).toBe(true);
    expect([d.s.tool.active, d.s.patient.mouthWanted]).toEqual([null, false]);
    expect(new Driver().lights().s.phase).toBe('treat');
  });
});

describe('orders', () => {
  it.each(ORDERS)('%s is followed within a second', (order) => {
    const d = new Driver().ready();
    const before = JSON.stringify(d.s.patient);
    d.do({ type: 'order', order }).wait(0.95);
    const p = d.s.patient;
    expect(JSON.stringify(p)).not.toBe(before);
    if (order === 'mouthClose') expect(p.mouthOpen).toBe(0);
    if (order === 'tongueOut') expect(p.tongueOut).toBe(1);
    if (order === 'eyesClose') expect(p.eyelids).toBe(1);
  });

  it('tongue out opens a closed mouth', () => {
    const d = new Driver().lights().do({ type: 'order', order: 'tongueOut' }).wait(1);
    expect([d.s.patient.mouthOpen, d.s.patient.tongueOut]).toEqual([1, 1]);
  });

  it('calms, swallows and sucks', () => {
    const d = new Driver().ready();
    const fear = d.s.patient.fear;
    d.do({ type: 'order', order: 'calm' });
    expect(d.s.patient.fear).toBeLessThan(fear);
    d.wait(30, () => d.s.patient.mouthWanted || d.game.dispatch({ type: 'order', order: 'aah' }));
    expect(d.s.patient.drooling).toBe(true);
    d.do({ type: 'order', order: 'swallow' });
    expect(d.s.patient.saliva).toBeLessThan(0.55);
    expect(d.s.patient.drooling).toBe(false);
    d.do({ type: 'order', order: 'aah' }).wait(3).do({ type: 'order', order: 'aah' });
    const saliva = d.s.patient.saliva;
    d.hold('suction', { x: 0, y: 640 }, 0.5);
    expect(d.s.patient.saliva).toBeLessThan(saliva);
  });
});

describe('restlessness', () => {
  /** Seconds until the first fidget. */
  const firstFidget = (seed: number, scared: boolean): number => {
    const d = new Driver(seed).ready();
    for (let i = 0; i < 5; i++) {
      if (scared) d.hold('drill', d.eye(0), 0.4).wait(2.6);
      else d.do({ type: 'order', order: 'calm' });
    }
    d.do({ type: 'order', order: 'aah' });
    d.log.length = 0;
    let t = 0;
    while (!d.has('fidget') && t < 60) { d.wait(0.25); t += 0.25; }
    return t;
  };

  it('is more frequent with fear but never right after an order', () => {
    const seeds = SEEDS.slice(0, 40);
    const scared = seeds.map((s) => firstFidget(s, true));
    const calm = seeds.map((s) => firstFidget(s, false));
    const mean = (v: number[]) => v.reduce((a, b) => a + b) / v.length;
    expect(mean(calm)).toBeGreaterThan(mean(scared) * 1.5);
    expect(Math.min(...scared)).toBeGreaterThanOrEqual(4);
  });

  it('blinks within ten seconds', () => {
    for (const s of SEEDS.slice(0, 30)) {
      const d = new Driver(s);
      let closed = false;
      d.wait(10, () => { closed ||= d.s.patient.eyelids > 0.8; });
      expect(closed).toBe(true);
    }
  });
});
