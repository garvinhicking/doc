import { describe, expect, it } from 'vitest';
import { BARS, EIGHTHS, type Mood, barNotes } from '../../src/audio/music';

const MOODS: Mood[] = ['sneak', 'dance'];
const bars = (mood: Mood) => Array.from({ length: BARS }, (_, bar) => barNotes(mood, bar));

describe('music', () => {
  it('stays inside the bar and inside a comfortable range', () => {
    for (const note of MOODS.flatMap(bars).flat()) {
      expect(note.at).toBeGreaterThanOrEqual(0);
      expect(note.at + note.length).toBeLessThanOrEqual(EIGHTHS + 0.01);
      if (note.pitch !== null) expect(note.pitch >= 31 && note.pitch <= 84).toBe(true);
    }
  });

  it('has bass and chords in every bar', () => {
    for (const bar of MOODS.flatMap(bars)) expect(bar.map((n) => n.part)).toEqual(expect.arrayContaining(['bass', 'chord']));
  });

  it('gives the tune a rest while treating, but never at the party', () => {
    const withLead = (mood: Mood) => bars(mood).filter((bar) => bar.some((n) => n.part === 'lead')).length;
    expect([withLead('sneak'), withLead('dance')]).toEqual([BARS / 2, BARS]);
  });
});
