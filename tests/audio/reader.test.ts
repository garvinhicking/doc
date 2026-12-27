import { describe, expect, it } from 'vitest';
import { REPEAT_SECONDS, Reader, SETTLE_SECONDS, spoken } from '../../src/audio/reader';

describe('reader', () => {
  it('waits until a hint stands still and skips the ones in between', () => {
    const r = new Reader();
    expect(r.next('Eins!', 0, false)).toBe(null);
    expect(r.next('Zwei!', 0.3, false)).toBe(null);
    expect(r.next('Zwei!', 0.3 + SETTLE_SECONDS, false)).toBe('Zwei!');
    expect(r.next('Zwei!', 3, false)).toBe(null);
  });

  it('never talks over itself and then says only the latest', () => {
    const r = new Reader();
    r.next('Alt', 0, true);
    expect(r.next('Alt', 1, true)).toBe(null);
    r.next('Neu', 1.2, true);
    expect(r.next('Neu', 2, false)).toBe('Neu');
  });

  it('repeats a hint only after a while or when asked', () => {
    const r = new Reader();
    r.next('Bohrer nehmen', 0, false);
    expect(r.next('Bohrer nehmen', 1, false)).toBe('Bohrer nehmen');
    r.next('Anderes', 2, false);
    r.next('Bohrer nehmen', 5, false);
    expect(r.next('Bohrer nehmen', 6, false)).toBe(null);
    expect(r.take('Bohrer nehmen', 7)).toBe('Bohrer nehmen');
    expect(r.next('Bohrer nehmen', 8 + REPEAT_SECONDS, false)).toBe('Bohrer nehmen');
  });

  it('speaks clean text and leaves noises to the patient', () => {
    expect(spoken('„Aaaaaah!“')).toBe('');
    expect(spoken('Sag: „Aaah machen!“')).toBe('Sag: Aaah machen!');
    expect(spoken('Zzzzz … Eingeschlafen! Weck es auf!')).toBe('Zzzzz, Eingeschlafen! Weck es auf!');
    expect(spoken('Weg ist er! … Hoffentlich.')).toBe('Weg ist er! Hoffentlich.');
  });
});
