import type { ToolId } from '../core/content';

/** One layer of a tool sound: a tone or filtered noise, wobbling in pitch and struck in a rhythm. */
export interface Layer {
  /** Oscillator wave or, for noise, the filter. */
  wave: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'lowpass' | 'bandpass' | 'highpass';
  hz: number;
  level: number;
  /** Sharpness of the noise filter. */
  q?: number;
  /** Pitch wobble: depth in Hz and rate per second. */
  wobble?: readonly [depth: number, rate: number];
  /** Strikes per second, each one dying away. */
  beat?: number;
  /** Pitch factor while the tool touches its target. */
  bite?: number;
}

export const isNoise = (wave: Layer['wave']): wave is 'lowpass' | 'bandpass' | 'highpass' => wave.endsWith('pass');

export const TOOL_SOUNDS: Record<ToolId, readonly Layer[]> = {
  // Whistling turbine that groans when it bites.
  drill: [{ wave: 'sine', hz: 3900, level: 0.05, wobble: [130, 9], bite: 0.7 }, { wave: 'sawtooth', hz: 640, level: 0.11, bite: 0.68 }, { wave: 'square', hz: 966, level: 0.05, bite: 0.68 }, { wave: 'sawtooth', hz: 71, level: 0.1, bite: 0.8 }],
  shower: [{ wave: 'highpass', hz: 2600, level: 0.3 }, { wave: 'bandpass', hz: 900, q: 5, level: 0.5, wobble: [350, 13] }],
  // Hair dryer howling through a toy trumpet.
  dryer: [{ wave: 'bandpass', hz: 620, q: 0.8, level: 0.75, wobble: [70, 4] }, { wave: 'triangle', hz: 196, level: 0.13, wobble: [5, 5], bite: 1.25 }],
  filling: [{ wave: 'bandpass', hz: 360, q: 9, level: 1.5, wobble: [190, 3.5], beat: 3.5 }, { wave: 'sine', hz: 150, level: 0.24, wobble: [70, 3.5] }],
  sealant: [{ wave: 'sine', hz: 520, level: 0.22, wobble: [240, 2], beat: 8 }],
  // Slurping the last drop through a straw.
  suction: [{ wave: 'bandpass', hz: 950, q: 7, level: 1.5, wobble: [620, 11] }, { wave: 'sawtooth', hz: 88, level: 0.08, wobble: [22, 17] }],
  toothpaste: [{ wave: 'bandpass', hz: 1500, q: 12, level: 1.4, wobble: [700, 1.5] }, { wave: 'sawtooth', hz: 118, level: 0.12, wobble: [42, 1.5], beat: 19 }],
  brush: [{ wave: 'bandpass', hz: 3300, q: 1.6, level: 1.3, wobble: [1300, 3.5], beat: 7 }],
  floss: [{ wave: 'triangle', hz: 330, level: 0.32, wobble: [110, 2.5], beat: 5 }, { wave: 'bandpass', hz: 6200, q: 5, level: 0.5, beat: 5 }],
  pick: [{ wave: 'square', hz: 1250, level: 0.16, beat: 9 }],
  scraper: [{ wave: 'bandpass', hz: 5200, q: 6, level: 2, wobble: [2000, 2.2], beat: 4.4 }, { wave: 'sawtooth', hz: 1850, level: 0.05, wobble: [500, 2.2], beat: 4.4 }],
  // Wet windscreen wiper.
  tongueCleaner: [{ wave: 'bandpass', hz: 640, q: 3, level: 1.4, wobble: [330, 1.6], beat: 3.2 }, { wave: 'sine', hz: 760, level: 0.13, wobble: [330, 1.6] }],
  // Science fiction.
  xray: [{ wave: 'sine', hz: 1180, level: 0.13, wobble: [520, 6] }, { wave: 'sawtooth', hz: 50, level: 0.14 }],
  syringe: [{ wave: 'sine', hz: 420, level: 0.24, wobble: [150, 1], bite: 1.5 }, { wave: 'highpass', hz: 5200, level: 0.1, beat: 2 }],
  // Rusty door.
  spreader: [{ wave: 'sawtooth', hz: 96, level: 0.2, wobble: [34, 1.3], beat: 14, bite: 1.4 }, { wave: 'bandpass', hz: 1050, q: 14, level: 0.8, wobble: [380, 1.3] }],
  pliers: [{ wave: 'sawtooth', hz: 205, level: 0.17, wobble: [95, 4.5], bite: 1.3 }, { wave: 'lowpass', hz: 240, level: 0.8, beat: 4.5 }],
  spareTooth: [{ wave: 'triangle', hz: 440, level: 0.36, wobble: [150, 0.8], beat: 6 }],
  mouthwash: [{ wave: 'bandpass', hz: 480, q: 8, level: 2, wobble: [330, 8], beat: 8 }, { wave: 'sine', hz: 260, level: 0.22, wobble: [130, 5.5] }],
  // Humming like a tiny flying saucer.
  loupe: [{ wave: 'sine', hz: 660, level: 0.26, wobble: [60, 5], bite: 1.5 }, { wave: 'triangle', hz: 990, level: 0.2, wobble: [90, 3.1], bite: 1.4 }],
  glue: [{ wave: 'sawtooth', hz: 62, level: 0.24, wobble: [18, 2.4], beat: 10 }, { wave: 'lowpass', hz: 300, level: 0.7, beat: 2.4 }],
  // Tiny hammer on porcelain.
  crown: [{ wave: 'triangle', hz: 1568, level: 0.26, beat: 4 }, { wave: 'lowpass', hz: 420, level: 1, beat: 4 }],
  bridge: [{ wave: 'triangle', hz: 294, level: 0.3, beat: 3 }, { wave: 'triangle', hz: 441, level: 0.2, beat: 6 }],
  braces: [{ wave: 'square', hz: 2100, level: 0.07, beat: 13 }, { wave: 'triangle', hz: 700, level: 0.2, wobble: [260, 1.6], beat: 13 }],
  lipBalm: [{ wave: 'sine', hz: 330, level: 0.26, wobble: [80, 1.2] }, { wave: 'lowpass', hz: 700, level: 0.35, wobble: [350, 1.2] }],
  razor: [{ wave: 'sawtooth', hz: 118, level: 0.17, wobble: [5, 31], bite: 0.8 }, { wave: 'bandpass', hz: 4200, q: 2, level: 0.4, beat: 24 }],
};
