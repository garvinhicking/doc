import { describe, expect, it } from 'vitest';
import { SKIN, SKIN_AILMENTS, SKIN_IDS } from '../../src/core/skin';
import { checkPlan } from '../support/clinic-plan';

checkPlan('skin', SKIN, SKIN_IDS);

describe('skin care', () => {
  const tools = (id: keyof typeof SKIN_AILMENTS): (string | null)[] => SKIN_AILMENTS[id].moves.map((m) => m.tool);
  it('pimples get ripe in the warmth before anybody presses', () => expect(SKIN_AILMENTS.pimple.moves.map((m) => m.way)).toEqual(['hold', 'press', 'rub']));
  it('itchy skin: busy hands first, then cool, cream and a wrap', () => expect(tools('eczema')).toEqual([null, 'cloth', 'cream', 'wrap']));
  it('a tick is pulled with the card, cleaned, and the place is marked', () => expect(tools('tick')).toEqual(['lens', 'tickcard', 'spray', 'pen']));
  it('the laser waits for the goggles', () => expect(SKIN_AILMENTS.tattoo.moves[0]).toMatchObject({ way: 'fit', tool: null }));
  it('warts are frozen and then left alone until they fall off', () => expect(tools('wart')).toEqual(['file', 'freezer', null]));
  it('nobody lasers children', () => expect(SKIN_AILMENTS.tattoo.grownUps).toBe(true));
  it('shade comes before sunscreen', () => expect(tools('sun')).toEqual([null, 'sunscreen']));
});
