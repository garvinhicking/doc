import type { ToolId } from '../core/content';
import type { BellyTool } from '../core/belly';
import type { SalonTool } from '../core/salon-content';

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

/** These do their work with one touch and need no running sound. */
type Silent = 'pin' | 'stencil' | 'ring' | 'stud';
/** What the clinics add; the rest of their tools borrow a sound. */
type ClinicSound = 'saw' | 'ice' | 'bandage' | 'tube' | 'bag' | 'gas' | 'steam' | 'squeeze' | 'noodle' | 'freeze' | 'laser' | 'pump' | 'wipe' | 'grind' | 'screw' | 'uv';
/** The camera in the race under full steam. */
export type LoopTool = 'motor' | ClinicSound | ToolId | Exclude<BellyTool, 'plum' | 'tea' | 'juice'> | Exclude<SalonTool, Silent>;
export const isLoopTool = (tool: ToolId | SalonTool | BellyTool): tool is Exclude<LoopTool, 'motor' | ClinicSound> => tool in TOOL_SOUNDS;

export const TOOL_SOUNDS: Record<LoopTool, readonly Layer[]> = {
  // Whistling turbine that groans when it bites.
  drill: [{ wave: 'sine', hz: 3900, level: 0.05, wobble: [130, 9], bite: 0.7 }, { wave: 'sawtooth', hz: 640, level: 0.11, bite: 0.68 }, { wave: 'square', hz: 966, level: 0.05, bite: 0.68 }, { wave: 'sawtooth', hz: 71, level: 0.1, bite: 0.8 }],
  // Breath that stretches rubber
  balloon: [{ wave: 'bandpass', hz: 780, q: 1.4, level: 0.8, wobble: [220, 1.4] }, { wave: 'sawtooth', hz: 420, level: 0.05, wobble: [160, 0.7], bite: 1.5 }],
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
  // Glass and steel.
  mirror: [{ wave: 'sine', hz: 1980, level: 0.16, beat: 3 }, { wave: 'triangle', hz: 1320, level: 0.14, beat: 3 }],
  // A lamp that hums in a friendly way.
  whitener: [{ wave: 'sine', hz: 524, level: 0.22, wobble: [40, 3] }, { wave: 'triangle', hz: 786, level: 0.14, wobble: [60, 2.2] }],
  razor: [{ wave: 'sawtooth', hz: 118, level: 0.17, wobble: [5, 31], bite: 0.8 }, { wave: 'bandpass', hz: 4200, q: 2, level: 0.4, beat: 24 }],
  motor: [{ wave: 'sawtooth', hz: 92, level: 0.17, wobble: [6, 17], bite: 1.7 }, { wave: 'triangle', hz: 277, level: 0.14, wobble: [12, 23], bite: 1.7 }],
  // Tummy practice, beginning with a heartbeat.
  stethoscope: [{ wave: 'sine', hz: 84, level: 0.55, beat: 2.3 }, { wave: 'lowpass', hz: 210, level: 0.5, beat: 1.15 }],
  massage: [{ wave: 'lowpass', hz: 520, level: 1, wobble: [240, 1.1] }, { wave: 'triangle', hz: 180, level: 0.2, wobble: [50, 1.1] }],
  meter: [{ wave: 'square', hz: 1400, level: 0.09, wobble: [500, 1.4], beat: 15 }, { wave: 'highpass', hz: 5000, level: 0.2, beat: 15 }],
  rod: [{ wave: 'square', hz: 880, level: 0.07, beat: 17 }, { wave: 'bandpass', hz: 2400, q: 8, level: 0.9, beat: 17 }],
  foam: [{ wave: 'highpass', hz: 1500, level: 0.4, wobble: [700, 6] }, { wave: 'lowpass', hz: 260, level: 0.8, wobble: [90, 4] }],
  bottle: [{ wave: 'lowpass', hz: 340, level: 0.9, wobble: [140, 0.7], beat: 1.6 }, { wave: 'sine', hz: 147, level: 0.2, wobble: [12, 0.8] }],
  // Clinics. A cast saw that only pretends to be dangerous
  saw: [{ wave: 'sawtooth', hz: 236, level: 0.17, wobble: [22, 13], bite: 1.35 }, { wave: 'bandpass', hz: 3700, q: 1.4, level: 0.8, wobble: [500, 21], bite: 0.8 }],
  ice: [{ wave: 'triangle', hz: 1976, level: 0.2, wobble: [420, 0.9], beat: 3.4 }, { wave: 'highpass', hz: 7600, level: 0.22, beat: 6.8 }],
  bandage: [{ wave: 'bandpass', hz: 1350, q: 1.1, level: 1.1, wobble: [480, 1.9], beat: 1.9 }, { wave: 'triangle', hz: 349, level: 0.14, wobble: [60, 1.9] }],
  tube: [{ wave: 'sine', hz: 410, level: 0.26, wobble: [260, 5.2], beat: 5.2, bite: 1.9 }, { wave: 'bandpass', hz: 820, q: 10, level: 0.8, wobble: [380, 2.6], bite: 1.6 }],
  bag: [{ wave: 'lowpass', hz: 900, level: 1.2, wobble: [480, 0.8] }, { wave: 'sawtooth', hz: 66, level: 0.1, wobble: [16, 0.8], bite: 1.6 }],
  // A sleepy cloud with a lullaby in it
  gas: [{ wave: 'lowpass', hz: 1500, level: 0.7, wobble: [500, 0.6] }, { wave: 'sine', hz: 523, level: 0.2, wobble: [131, 0.6] }, { wave: 'sine', hz: 784, level: 0.1, wobble: [98, 1.2] }],
  // Breathing in, breathing out
  steam: [{ wave: 'bandpass', hz: 1700, q: 0.8, level: 0.85, wobble: [1100, 0.45] }, { wave: 'lowpass', hz: 420, level: 0.5, beat: 0.9 }],
  // Something is about to give way
  squeeze: [{ wave: 'bandpass', hz: 430, q: 11, level: 2, wobble: [260, 3.4], bite: 1.8 }, { wave: 'sawtooth', hz: 74, level: 0.12, wobble: [26, 6.8], bite: 2.1 }],
  // Slurping spaghetti backwards
  noodle: [{ wave: 'bandpass', hz: 1250, q: 14, level: 1.7, wobble: [820, 0.7] }, { wave: 'sine', hz: 300, level: 0.2, wobble: [170, 0.7], beat: 13 }],
  freeze: [{ wave: 'highpass', hz: 4300, level: 0.42, wobble: [900, 1.1] }, { wave: 'triangle', hz: 2637, level: 0.1, wobble: [660, 7], beat: 7 }],
  laser: [{ wave: 'square', hz: 740, level: 0.09, wobble: [370, 12], bite: 1.4 }, { wave: 'sawtooth', hz: 1480, level: 0.06, wobble: [700, 6], beat: 12 }],
  // Air that wants out
  pump: [{ wave: 'bandpass', hz: 680, q: 4, level: 1.4, wobble: [300, 2.8], beat: 2.8, bite: 1.7 }, { wave: 'triangle', hz: 220, level: 0.24, wobble: [90, 2.8], bite: 1.9 }],
  // Finger on a clean window
  wipe: [{ wave: 'triangle', hz: 1180, level: 0.26, wobble: [460, 3.8], beat: 3.8 }, { wave: 'highpass', hz: 5200, level: 0.12, beat: 7.6 }],
  grind: [{ wave: 'sawtooth', hz: 330, level: 0.13, wobble: [18, 37], bite: 0.8 }, { wave: 'highpass', hz: 3400, level: 0.42, wobble: [1200, 9], bite: 0.8 }],
  screw: [{ wave: 'square', hz: 1680, level: 0.08, beat: 21 }, { wave: 'triangle', hz: 494, level: 0.24, wobble: [36, 2.1], beat: 21 }],
  uv: [{ wave: 'sine', hz: 247, level: 0.3, wobble: [5, 8] }, { wave: 'sine', hz: 1976, level: 0.09, wobble: [60, 0.5] }],
  // From here on: the hair salon.
  // Warm water gurgling over the basin.
  spray: [{ wave: 'bandpass', hz: 1900, q: 1.2, level: 0.7, wobble: [400, 3] }, { wave: 'sine', hz: 340, level: 0.16, wobble: [170, 9], beat: 6 }],
  shampoo: [{ wave: 'bandpass', hz: 560, q: 5, level: 1.7, wobble: [260, 5], beat: 11 }, { wave: 'highpass', hz: 6000, level: 0.12, beat: 5.5 }],
  blower: [{ wave: 'bandpass', hz: 880, q: 0.9, level: 0.8, wobble: [120, 2] }, { wave: 'triangle', hz: 262, level: 0.13, wobble: [7, 6], bite: 1.3 }],
  scissors: [{ wave: 'highpass', hz: 5600, level: 0.55, beat: 8 }, { wave: 'triangle', hz: 2300, level: 0.12, wobble: [500, 4], beat: 8 }],
  // A bee in a tin.
  clipper: [{ wave: 'sawtooth', hz: 158, level: 0.18, wobble: [8, 27], bite: 0.74 }, { wave: 'square', hz: 316, level: 0.05, bite: 0.74 }],
  comb: [{ wave: 'bandpass', hz: 2500, q: 7, level: 1.5, wobble: [900, 3], beat: 21 }],
  // Something is growing.
  tonic: [{ wave: 'sine', hz: 480, level: 0.24, wobble: [210, 1.3], bite: 1.5 }, { wave: 'sine', hz: 725, level: 0.13, wobble: [310, 2.6], beat: 9 }],
  dye: [{ wave: 'bandpass', hz: 720, q: 6, level: 1.8, wobble: [280, 2.8], beat: 5 }, { wave: 'lowpass', hz: 420, level: 0.4, beat: 2.5 }],
  roller: [{ wave: 'triangle', hz: 520, level: 0.28, wobble: [180, 7], beat: 14 }],
  iron: [{ wave: 'highpass', hz: 6800, level: 0.4, wobble: [900, 5] }, { wave: 'sine', hz: 210, level: 0.2, wobble: [30, 2], bite: 1.6 }],
  braider: [{ wave: 'triangle', hz: 392, level: 0.3, wobble: [98, 3], beat: 6 }, { wave: 'bandpass', hz: 3000, q: 4, level: 0.6, beat: 6 }],
  dreader: [{ wave: 'sawtooth', hz: 104, level: 0.2, wobble: [36, 5], beat: 10 }, { wave: 'bandpass', hz: 1700, q: 5, level: 0.9, wobble: [600, 5] }],
  // Tightening a rope.
  knotter: [{ wave: 'sawtooth', hz: 142, level: 0.18, wobble: [60, 2], beat: 18, bite: 1.5 }, { wave: 'triangle', hz: 588, level: 0.15, wobble: [200, 2] }],
  shaver: [{ wave: 'bandpass', hz: 4300, q: 3, level: 1.4, wobble: [1100, 1.4], beat: 3 }],
  shadow: [{ wave: 'bandpass', hz: 2100, q: 2, level: 0.9, wobble: [500, 4], beat: 9 }, { wave: 'sine', hz: 830, level: 0.1, wobble: [120, 2] }],
  liner: [{ wave: 'sine', hz: 940, level: 0.2, wobble: [160, 0.9] }, { wave: 'highpass', hz: 7200, level: 0.15 }],
  mascara: [{ wave: 'triangle', hz: 700, level: 0.26, wobble: [240, 3.4], beat: 7 }],
  blush: [{ wave: 'lowpass', hz: 620, level: 1.1, beat: 5 }, { wave: 'sine', hz: 392, level: 0.16, wobble: [60, 5] }],
  lipstick: [{ wave: 'sine', hz: 460, level: 0.28, wobble: [130, 1.8] }, { wave: 'bandpass', hz: 1500, q: 9, level: 0.9, wobble: [600, 1.8] }],
  pad: [{ wave: 'bandpass', hz: 1150, q: 2, level: 1.2, wobble: [420, 2.4], beat: 4.8 }],
};
