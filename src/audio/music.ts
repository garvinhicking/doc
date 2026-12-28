/** Background music as a pure function of mood and bar, so it can be tested without sound. */
export type Mood = 'sneak' | 'dance' | 'race' | 'pulse';

export interface MusicNote {
  /** Start and length in eighths. */
  at: number;
  length: number;
  /** MIDI pitch, or null for a drum. */
  pitch: number | null;
  part: 'bass' | 'chord' | 'lead' | 'kick' | 'hat';
}

export const EIGHTHS = 8;
/** Seconds per eighth. */
export const TEMPO: Record<Mood, number> = { sneak: 0.27, dance: 0.17, race: 0.135, pulse: 60 / 110 / 2 };
export const BARS = 16;

type Chord = readonly [root: number, third: number, fifth: number];
const Dm: Chord = [38, 41, 45];
const Gm: Chord = [43, 46, 50];
const A: Chord = [45, 49, 52];
const Bb: Chord = [46, 50, 53];
const C: Chord = [36, 40, 43];
const F: Chord = [41, 45, 48];
const G: Chord = [43, 47, 50];

const CHORDS: Record<Mood, readonly Chord[]> = { sneak: [Dm, Dm, Gm, Dm, Bb, Gm, A, A], dance: [C, C, F, C, F, C, G, C], race: [Dm, Dm, C, C, Bb, F, Gm, A], pulse: [C, C, F, F, C, C, G, G] };

const _ = null;
/** Tiptoeing clarinet, and a polka on a kazoo. Null is a rest. */
const LEAD: Record<Mood, readonly (readonly (number | null)[])[]> = {
  sneak: [
    [62, _, 65, _, 69, _, 68, 69], [_, _, 65, _, 62, _, _, _], [67, _, 70, _, 74, _, 73, 74], [_, _, 69, _, 65, _, _, _],
    [70, _, _, 69, 70, _, 65, _], [67, _, _, 65, 67, _, 62, _], [61, _, 64, _, 67, _, 70, _], [69, _, _, _, 57, _, _, _],
  ],
  dance: [
    [72, 74, 76, 72, 79, _, 76, _], [72, 74, 76, 72, 67, _, _, _], [77, 76, 77, 79, 81, _, 77, _], [79, _, 76, _, 72, _, _, _],
    [81, _, 81, 79, 77, _, 81, _], [79, _, 79, 77, 76, _, 72, _], [74, 76, 77, 74, 79, 77, 74, 71], [72, _, 79, _, 72, _, _, _],
  ],
  // 110 beats a minute, a heart can dance to that.
  pulse: [
    [72, _, 72, _, 76, _, 79, _], [79, _, 76, _, 72, _, _, _], [77, _, 77, _, 81, _, 84, _], [81, _, 77, _, 72, _, _, _],
    [79, _, 79, _, 76, _, 72, _], [76, _, 79, _, 84, _, _, _], [83, _, 81, _, 79, _, 77, _], [74, _, 77, _, 79, _, _, _],
  ],
  // Always on the run, with the pursuer close behind.
  race: [
    [74, 74, 77, 74, 81, _, 80, 81], [74, 74, 77, 74, 69, _, _, 73], [76, 76, 79, 76, 84, _, 83, 84], [79, _, 76, 79, 72, _, _, _],
    [82, 81, 82, 77, 74, _, 77, _], [81, 79, 81, 77, 72, _, 69, _], [79, 77, 74, 70, 67, 70, 74, 79], [81, _, 76, _, 73, 76, 81, _],
  ],
};

export function barNotes(mood: Mood, bar: number): MusicNote[] {
  const i = bar % 8;
  const [root, third, fifth] = CHORDS[mood][i]!;
  const notes: MusicNote[] = [
    { at: 0, length: 1.2, pitch: root, part: 'bass' }, { at: 4, length: 1.2, pitch: fifth - 12 < 31 ? fifth : fifth - 12, part: 'bass' },
  ];
  for (const at of mood !== 'sneak' ? [2, 6, 7] : [2, 6]) for (const pitch of [root, third, fifth]) notes.push({ at, length: 0.6, pitch: pitch + 12, part: 'chord' });
  if (mood !== 'sneak') for (const at of mood === 'race' || mood === 'pulse' ? [0, 2, 4, 6] : [0, 4]) notes.push({ at, length: 0.8, pitch: null, part: 'kick' });
  for (const at of mood === 'race' ? [1, 3, 5, 7] : mood === 'dance' ? [2, 6] : [6]) notes.push({ at, length: 0.3, pitch: null, part: 'hat' });
  // While treating, the tune rests every other time, so it does not get on anyone's nerves.
  if (mood !== 'sneak' || bar % BARS < 8) LEAD[mood][i]!.forEach((pitch, at) => pitch !== null && notes.push({ at, length: 0.85, pitch, part: 'lead' }));
  return notes;
}
