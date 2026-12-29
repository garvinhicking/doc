import { describe, expect, it } from 'vitest';
import { BEAUTY, BEAUTY_AILMENTS, BEAUTY_IDS, type BeautyId } from '../../src/core/beauty';
import { Clinic } from '../../src/core/clinic';
import { isChild } from '../../src/core/look';
import { checkPlan } from '../support/clinic-plan';

checkPlan('beauty', BEAUTY, BEAUTY_IDS);

describe('beauty surgeon', () => {
  const tools = (id: BeautyId): (string | null)[] => BEAUTY_AILMENTS[id].moves.map((m) => m.tool);
  const ways = (id: BeautyId): string[] => BEAUTY_AILMENTS[id].moves.map((m) => m.way);
  it('old parts are unscrewed before anybody chooses new ones', () => { expect(ways('nose')).toEqual(['turn', 'choose', 'fit', 'tap']); expect(ways('ears')).toEqual(['turn', 'turn', 'choose', 'fit', 'tap']); });
  it('a face is pulled, stapled, tied and tested by laughing', () => { expect(ways('lift')).toEqual(['press', 'tap', 'turn', 'beat']); expect(tools('lift')).toEqual([null, 'stapler', null, 'feather']); });
  it('wax comes first, then the strip, then one pull', () => { for (const id of ['armpits', 'legs', 'arms', 'monobrow'] as const) { expect(tools(id).slice(0, 3)).toEqual(['waxer', 'strip', null]); expect(ways(id)[2]).toBe('pull'); } });
  it('a scar is creamed and massaged before anybody decides what becomes of it', () => expect(ways('scar')).toEqual(['rub', 'turn', 'choose', 'trace']));
  it('children are neither tightened nor waxed', () => {
    const adult = new Set(BEAUTY_IDS.filter((id) => BEAUTY_AILMENTS[id].grownUps));
    expect([...adult].sort()).toEqual(['armpits', 'arms', 'legs', 'lift', 'monobrow']);
    for (let seed = 1; seed <= 200; seed++) {
      const clinic = new Clinic(BEAUTY, seed);
      clinic.dispatch({ type: 'start', level: 'tricky' });
      if (isChild(clinic.state.head.look.kind)) expect(clinic.state.cases.filter((c) => adult.has(c.id as BeautyId))).toEqual([]);
    }
  });
  it('pulling too hard still tightens the face', () => {
    const clinic = new Clinic(BEAUTY, 3, { ailments: ['lift'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'face' });
    clinic.dispatch({ type: 'pointer', x: -215, y: 480, down: true });
    for (let i = 0; i < 240; i++) clinic.tick();
    expect(clinic.drainEvents().some((e) => e.type === 'splashed')).toBe(true);
    expect(clinic.current!.parts[0]).toBe(1);
  });
  it('a strip that is let go too early sticks again', () => {
    const clinic = new Clinic(BEAUTY, 3, { ailments: ['monobrow'] });
    clinic.dispatch({ type: 'start', level: 'easy' });
    clinic.dispatch({ type: 'enter', zone: 'brow' });
    clinic.current!.step = 2;
    clinic.current!.parts = [0];
    clinic.dispatch({ type: 'pointer', x: 0, y: 222, down: true });
    clinic.dispatch({ type: 'pointer', x: 90, y: 160, down: true });
    clinic.dispatch({ type: 'pointer', x: 90, y: 160, down: false });
    expect(clinic.drainEvents().some((e) => e.type === 'slipped')).toBe(true);
    expect(clinic.current!.parts).toEqual([0]);
  });
});
