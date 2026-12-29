import { Graphics } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { BEAUTY } from '../../src/core/beauty';
import { type Case, Clinic, type ClinicState, type Plan } from '../../src/core/clinic';
import { ENT } from '../../src/core/ent';
import { NEURO } from '../../src/core/neuro';
import { OPTICS } from '../../src/core/optics';
import { SKIN } from '../../src/core/skin';
import { TRAUMA } from '../../src/core/trauma';
import { BEAUTY_ART } from '../../src/render/beauty-art';
import { createClinicLayout } from '../../src/render/clinic-layout';
import type { ClinicArt, Moment } from '../../src/render/clinic-scene';
import type { Fx } from '../../src/render/fx';
import { ENT_ART } from '../../src/render/ent-art';
import { NEURO_ART } from '../../src/render/neuro-art';
import { OPTICS_ART } from '../../src/render/optics-art';
import { SKIN_ART } from '../../src/render/skin-art';
import { TRAUMA_ART } from '../../src/render/trauma-art';

const clinics: [string, Plan, ClinicArt][] = [['ent', ENT, ENT_ART], ['skin', SKIN, SKIN_ART], ['optics', OPTICS, OPTICS_ART], ['trauma', TRAUMA, TRAUMA_ART], ['beauty', BEAUTY, BEAUTY_ART], ['neuro', NEURO, NEURO_ART]];
const steps = clinics.flatMap(([name, plan, art]) => Object.entries(plan.ailments).flatMap(([id, { zone, moves }]) => moves.flatMap((move, step) => (move.way === 'hold' || move.way === 'rub' ? [{ name, plan, art, id, zone, move, step }] : []))));
const lines = (g: Graphics): string => JSON.stringify(g.context.instructions, (key, value: unknown) => (/uid|texture|matrix/i.test(key) ? undefined : value));

/** What the head wears; only new faces show their progress there. */
const worn = (art: ClinicArt, m: Moment): string => { const g = new Graphics(); art.wear?.(g, m); return lines(g); };

describe('how far a step is can be seen without sound', () => {
  it.each(steps)('$name: $id, step $step', ({ plan, art, id, zone, move, step }) => {
    const picture = (done: number): string => {
      const clinic = new Clinic(plan, 5, { ailments: [id] });
      clinic.dispatch({ type: 'start', level: 'easy' });
      const state = clinic.state as ClinicState;
      const c = state.cases[0] as Case;
      Object.assign(state, { phase: 'near', zone });
      Object.assign(c, { step, parts: move.at.map(() => done), value: 0 });
      Object.assign(state.tool, { ...move.at[0], down: true, working: true, active: move.tool });
      const m: Moment = { state, time: 3, jelly: 0, layout: createClinicLayout(1180, false), move, calm: false, dancing: false, still: () => undefined };
      const [back, front] = [new Graphics(), new Graphics()];
      art.near(back, front, c, m);
      return lines(back) + lines(front) + JSON.stringify([art.headPlace(zone, m), art.warp?.(state)]) + (art.warp ? worn(art, m) : '');
    };
    // Either the picture changes or there is a ring, never neither and never both.
    expect(art.rings.includes(`${id}:${step}`)).toBe(picture(0.1) === picture(0.8));
  });
  it('hopping in time looks different from hopping beside it', () => {
    const clinic = new Clinic(ENT, 5, { ailments: ['water'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'ear' });
    const stars = (good: boolean): number => {
      const burst = vi.fn();
      ENT_ART.react({ type: 'beat', good, count: 1 }, { burst } as unknown as Fx, { state: clinic.state } as Moment);
      return burst.mock.calls.length;
    };
    expect(stars(true)).toBeGreaterThan(0);
    expect(stars(false)).toBe(0);
  });
  it('rings belong to steps that exist', () => {
    for (const [name, , art] of clinics) for (const ring of art.rings) expect(steps.some((s) => s.name === name && `${s.id}:${s.step}` === ring), ring).toBe(true);
  });
});
