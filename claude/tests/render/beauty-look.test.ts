import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { BEAUTY, BEAUTY_AILMENTS, type BeautyId } from '../../src/core/beauty';
import { Clinic, type ClinicState } from '../../src/core/clinic';
import { PUG, PUG_EARS, EAR_REACH } from '../../src/core/wrinkles';
import { warpOf, wearAll } from '../../src/render/beauty-art';
import { createMineLayout } from '../../src/render/mine-layout';
import { healAll, wait } from '../support/clinic-play';

const visit = (id: BeautyId, seed = 5): Clinic => { const c = new Clinic(BEAUTY, seed, { ailments: [id] }); c.dispatch({ type: 'start', level: 'easy' }); return c; };
const worn = (clinic: Clinic): number => { const g = new Graphics(); wearAll(g, clinic.state, 1); return g.context.instructions.length; };

describe('what Dr. Knautsch makes of a face', () => {
  it('leaves alone what nobody has touched', () => {
    for (const id of ['chin', 'original', 'scar', 'legs'] as const) expect(warpOf(visit(id).state)).toBeNull();
    const { look, shifts, tight } = warpOf(visit('nose').state)!;
    expect([look.shape.nose > 0, tight, shifts.flat()]).toEqual([true, 0, [0, 0, 0, 0, 0, 0, 0, 0]]);
  });
  it.each(['nose', 'ears', 'chin', 'brows', 'lift'] as const)('%s can be seen until the visit ends, and not on the next one', (id) => {
    const clinic = visit(id);
    const before = JSON.stringify(clinic.state.head);
    healAll(clinic);
    expect(clinic.state.phase).toBe('party');
    expect(worn(clinic)).toBeGreaterThan(0);
    // The head itself is never changed, so everybody gets it back.
    expect(JSON.stringify(clinic.state.head)).toBe(before);
    wait(clinic, 1.1);
    clinic.dispatch({ type: 'nextPatient' });
    const warp = warpOf(clinic.state);
    expect(clinic.state.cases[0]!.solved).toBe(false);
    if (warp) expect([warp.look.shape.nose > 0, warp.look.shape.ears[1] > 0, warp.tight]).toEqual([true, true, 0]);
  });
  it('the nose and the ears make room for new ones', () => {
    for (const [id, get] of [['nose', (w: NonNullable<ReturnType<typeof warpOf>>) => w.look.shape.nose], ['ears', (w: NonNullable<ReturnType<typeof warpOf>>) => w.look.shape.ears[1]]] as const) { const c = visit(id); healAll(c); expect(get(warpOf(c.state)!)).toBe(0); }
  });
  it('the harder somebody pulls, the higher go brows and mouth', () => {
    const clinic = visit('lift');
    const c = (clinic.state as ClinicState).cases[0]!;
    const tight = [[0, 0, 0], [0, 0, 0.5], [1, 0, 0], [1, 0, 0.8]].map(([a, b, value]) => { Object.assign(c, { parts: [a, b], value }); return warpOf(clinic.state)!.tight; });
    expect(tight).toEqual([...tight].sort((a, b) => a - b));
    expect(new Set(tight).size).toBe(4);
  });
  it('a slipped face and a grimace are straight again in the end', () => {
    for (const id of ['slipped', 'grimace'] as const) {
      const clinic = visit(id);
      expect(warpOf(clinic.state)!.shifts.flat().some((v) => Math.abs(v) > 15)).toBe(true);
      healAll(clinic);
      const { shifts, look } = warpOf(clinic.state)!;
      expect(shifts.flat().map(Math.abs)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
      expect(look.shape).toEqual(clinic.state.head.look.shape);
    }
  });
  it('works for every head', () => {
    for (let seed = 1; seed <= 25; seed++) for (const id of Object.keys(BEAUTY_AILMENTS) as BeautyId[]) { const c = visit(id, seed); worn(c); healAll(c); worn(c); }
  });
});

it('the pug and both of his ears are on every screen, clear of note and gauges', () => {
  for (const [width, compact] of [[1334, false], [1600, false], [1779, true], [2600, true]] as const) {
    const l = createMineLayout(width, compact);
    expect(PUG.y - PUG.ry).toBeGreaterThan(l.caption.y + l.caption.h);
    expect(PUG.y + PUG.ry).toBeLessThan(l.gauge.y);
    for (const ear of PUG_EARS) expect(Math.abs(ear.x) + EAR_REACH).toBeLessThan(width / 2);
  }
});
