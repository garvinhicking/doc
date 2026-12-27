import { describe, expect, it } from 'vitest';
import { CALL_SECONDS, DEFAULT_NAMES, MAX_PHOTOS, NAME_LENGTH, cleanNames } from '../../src/core/round';
import { Driver } from '../support/play';

const two = (): Driver => new Driver(1, ['stuck']).do({ type: 'start', players: ['Mia', 'Tom'] });

/** Heals the current patient and lets the party run. */
const heal = (d: Driver): Driver => {
  d.autoplay();
  return d.wait(3.1);
};

describe('names', () => {
  it('are trimmed, limited, filled up and distinct', () => {
    expect(cleanNames(['  Mia   Lu ', ''])).toEqual(['Mia Lu', DEFAULT_NAMES[1]]);
    expect(cleanNames(['x'.repeat(40), 'b']).map((n) => n.length)).toEqual([NAME_LENGTH, 1]);
    expect(new Set(cleanNames(['Kim', 'Kim'])).size).toBe(2);
    for (const name of cleanNames(['Maximiliana1', 'Maximiliana1'])) expect(name.length).toBeLessThanOrEqual(NAME_LENGTH);
  });
});

describe('two players', () => {
  it('are called by name and block the game until ready', () => {
    const d = two();
    expect([d.s.announcing, d.s.players, d.s.player]).toEqual([true, ['Mia', 'Tom'], 0]);
    d.do({ type: 'toggleLamp', lamp: 0 });
    expect(d.s.lamps[0]!.on).toBe(false);
    // A double tap must not skip the call.
    expect(d.do({ type: 'beginTurn' }).s.announcing).toBe(true);
    d.wait(CALL_SECONDS + 0.05).do({ type: 'beginTurn' }, { type: 'toggleLamp', lamp: 0 });
    expect(d.s.lamps[0]!.on).toBe(true);
  });

  it('take turns and own their photos', () => {
    const d = two();
    for (let i = 0; i < 4; i++) {
      expect(d.s.player).toBe(i % 2);
      heal(d.wait(CALL_SECONDS + 0.05).do({ type: 'beginTurn' })).do({ type: 'nextPatient' });
    }
    expect(d.s.photos.map((p) => [p.patientNumber, p.player])).toEqual([[1, 0], [2, 1], [3, 0], [4, 1]]);
  });
});

describe('alone', () => {
  it('starts at once without any call', () => {
    const d = new Driver().do({ type: 'start' });
    expect([d.s.phase, d.s.announcing, d.s.players]).toEqual(['lights', false, []]);
  });
});

describe('photo wall', () => {
  it('opens during the party only and holds the next patient until it is closed', () => {
    const d = new Driver(1, ['stuck']);
    expect(d.do({ type: 'openWall' }).s.wallOpen).toBe(false);
    heal(d).do({ type: 'openWall' }, { type: 'nextPatient' });
    expect([d.s.wallOpen, d.s.patientNumber, d.s.photos.length]).toEqual([true, 1, 1]);
    expect(d.s.photos[0]!.problems).toContain('stuck');
    expect(d.do({ type: 'closeWall' }, { type: 'nextPatient' }).s.patientNumber).toBe(2);
  });

  it('forgets the oldest photos of an endless round', () => {
    const d = new Driver(1, ['stuck']);
    const photos = d.s.photos as unknown as { patientNumber: number }[];
    for (let i = 0; i < MAX_PHOTOS; i++) photos.push({ patientNumber: -i } as never);
    heal(d);
    expect([d.s.photos.length, d.s.photos.at(-1)!.patientNumber]).toEqual([MAX_PHOTOS, 1]);
  });
});
