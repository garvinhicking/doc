import { describe, expect, it } from 'vitest';
import { OPTICS, OPTICS_AILMENTS, OPTICS_IDS } from '../../src/core/optics';
import { checkPlan } from '../support/clinic-plan';

checkPlan('optics', OPTICS, OPTICS_IDS);

describe('eye care', () => {
  it('each eye gets a glass of its own before the chart is read', () => expect(OPTICS_AILMENTS.chart.moves.map((m) => m.way)).toEqual(['dial', 'dial', 'guess']));
  it('coloured lenses are for grown-ups', () => expect(OPTICS_AILMENTS.lenses.grownUps).toBe(true));
  it('a lash is rinsed out, nothing reaches into the eye', () => {
    expect(OPTICS_AILMENTS.lash.moves[0]!.tool).toBe('rinse');
    const inEye = OPTICS_IDS.filter((id) => OPTICS_AILMENTS[id].zone === 'eye').flatMap((id) => OPTICS_AILMENTS[id].moves.map((m) => m.tool));
    for (const sharp of ['pliers', 'screwdriver', 'grinder', 'heater']) expect(inEye).not.toContain(sharp);
  });
  it('the pupil is widened before anybody looks inside', () => expect(OPTICS_AILMENTS.fundus.moves[0]!.tool).toBe('drops'));
  it('glasses: shape, colour, grinding, fitting, screws', () => expect(OPTICS_AILMENTS.build.moves.map((m) => m.way)).toEqual(['choose', 'choose', 'turn', 'fit', 'turn']));
});
