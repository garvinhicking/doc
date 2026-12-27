import { readFileSync } from 'node:fs';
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

  it('lets urgent hints interrupt', () => {
    const r = new Reader();
    r.next('Zu dunkel!', 0, true, true);
    expect(r.next('Zu dunkel!', 1, true, true)).toBe('Zu dunkel!');
    expect(r.next('Zu dunkel!', 1.1, true, true)).toBe(null);
  });

  it('names a problem only once', () => {
    const r = new Reader();
    r.next('Klebriger Belag! Nimm: Bürste.', 0, false);
    expect(r.next('Klebriger Belag! Nimm: Bürste.', 1, false)).toBe('Klebriger Belag! Nimm: Bürste.');
    r.next('Klebriger Belag! Nimm: Spülbrause.', 4, false);
    expect(r.next('Klebriger Belag! Nimm: Spülbrause.', 5, false)).toBe('Nimm: Spülbrause.');
    expect(r.take('Klebriger Belag! Nimm: Spülbrause.', 6)).toBe('Klebriger Belag! Nimm: Spülbrause.');
  });

  it('leaves nothing to spell in any text of the game', () => {
    const texts = ['src/render/scene.ts', 'src/core/round.ts'].flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/'([^'\n]*)'/g)].map((m) => m[1]!));
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.map(spoken).filter((t) => /…|–|(\p{L})\1\1/iu.test(t))).toEqual([]);
  });

  it('speaks clean text and leaves noises to the patient', () => {
    expect(spoken('„Aaaaaah!“')).toBe('');
    expect(spoken('Sag: „Aaah machen!“')).toBe('Sag: Aah machen!');
    expect(spoken('Zzzzz … Eingeschlafen! Weck es auf!')).toBe('Eingeschlafen! Weck es auf!');
    expect(spoken('Foto von Sch…laf…fi.')).toBe('Foto von Schlaffi.');
    expect(spoken('Weg ist er! … Hoffentlich.')).toBe('Weg ist er! Hoffentlich.');
  });
});
