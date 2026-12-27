import { ALL_TOOL_IDS, type ToolId } from './tools';

export type SoundWaveform = 'sine' | 'square' | 'sawtooth' | 'triangle';

export type SoundRecipeKind =
  | 'tone'
  | 'noise'
  | 'arpeggio'
  | 'buzz'
  | 'roar'
  | 'purr'
  | 'bubble'
  | 'giggle'
  | 'fanfare';

export interface SoundRecipe {
  readonly kind: SoundRecipeKind;
  readonly waveform?: SoundWaveform;
  readonly startHz?: number;
  readonly endHz?: number;
  readonly filterHz?: number;
  readonly notesHz?: readonly number[];
  readonly lfoHz?: number;
  readonly harmonicRatio?: number;
  readonly noiseMix?: number;
  readonly durationSec: number;
  readonly volume: number;
}

/**
 * Tailored procedural comic sound recipes for every single one of the 24 dentist tools.
 */
export const TOOL_SOUND_RECIPES: Record<ToolId, SoundRecipe> = {
  drill: {
    kind: 'buzz',
    waveform: 'sawtooth',
    startHz: 940,
    endHz: 1460,
    lfoHz: 38,
    harmonicRatio: 1.5,
    durationSec: 0.18,
    volume: 0.22,
  },
  syringe: {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 980,
    endHz: 340,
    durationSec: 0.18,
    volume: 0.24,
  },
  mouthwash: {
    kind: 'bubble',
    notesHz: [360, 520, 680, 590],
    filterHz: 1500,
    noiseMix: 0.35,
    durationSec: 0.24,
    volume: 0.24,
  },
  'water-spray': {
    kind: 'bubble',
    notesHz: [540, 780, 960],
    filterHz: 2400,
    noiseMix: 0.55,
    durationSec: 0.2,
    volume: 0.24,
  },
  scraper: {
    kind: 'tone',
    waveform: 'sawtooth',
    startHz: 1200,
    endHz: 1650,
    durationSec: 0.12,
    volume: 0.16,
  },
  filling: {
    kind: 'tone',
    waveform: 'sine',
    startHz: 260,
    endHz: 520,
    durationSec: 0.16,
    volume: 0.25,
  },
  sealant: {
    kind: 'tone',
    waveform: 'sine',
    startHz: 520,
    endHz: 880,
    durationSec: 0.16,
    volume: 0.22,
  },
  'debris-picker': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 480,
    endHz: 960,
    durationSec: 0.13,
    volume: 0.25,
  },
  floss: {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 740,
    endHz: 1120,
    durationSec: 0.14,
    volume: 0.2,
  },
  toothbrush: {
    kind: 'noise',
    filterHz: 1850,
    durationSec: 0.14,
    volume: 0.2,
  },
  glue: {
    kind: 'tone',
    waveform: 'sine',
    startHz: 220,
    endHz: 390,
    durationSec: 0.18,
    volume: 0.24,
  },
  dryer: {
    kind: 'noise',
    filterHz: 850,
    durationSec: 0.22,
    volume: 0.24,
  },
  expander: {
    kind: 'tone',
    waveform: 'square',
    startHz: 310,
    endHz: 460,
    durationSec: 0.15,
    volume: 0.18,
  },
  braces: {
    kind: 'arpeggio',
    waveform: 'triangle',
    notesHz: [587, 740, 880],
    durationSec: 0.24,
    volume: 0.24,
  },
  bridge: {
    kind: 'arpeggio',
    waveform: 'triangle',
    notesHz: [523, 659, 784],
    durationSec: 0.24,
    volume: 0.24,
  },
  crown: {
    kind: 'arpeggio',
    waveform: 'sine',
    notesHz: [659, 880, 1175],
    durationSec: 0.28,
    volume: 0.26,
  },
  xray: {
    kind: 'arpeggio',
    waveform: 'sine',
    notesHz: [1046, 1318, 1046],
    durationSec: 0.25,
    volume: 0.2,
  },
  'tongue-cleaner': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 380,
    endHz: 620,
    durationSec: 0.15,
    volume: 0.2,
  },
  pliers: {
    kind: 'tone',
    waveform: 'square',
    startHz: 440,
    endHz: 190,
    durationSec: 0.16,
    volume: 0.24,
  },
  'replacement-tooth': {
    kind: 'arpeggio',
    waveform: 'triangle',
    notesHz: [523, 784, 1046],
    durationSec: 0.26,
    volume: 0.26,
  },
  shaver: {
    kind: 'buzz',
    waveform: 'square',
    startHz: 140,
    endHz: 175,
    durationSec: 0.18,
    volume: 0.2,
  },
  'foam-paste': {
    kind: 'noise',
    filterHz: 1150,
    durationSec: 0.16,
    volume: 0.22,
  },
  suction: {
    kind: 'bubble',
    notesHz: [620, 420, 540, 290, 460],
    filterHz: 1200,
    noiseMix: 0.3,
    durationSec: 0.24,
    volume: 0.25,
  },
  'lip-balm': {
    kind: 'tone',
    waveform: 'sine',
    startHz: 420,
    endHz: 640,
    durationSec: 0.16,
    volume: 0.2,
  },
};

const SPECIAL_AND_EVENT_RECIPES: Record<string, SoundRecipe> = {
  'special:lion-roar': {
    kind: 'roar',
    waveform: 'sawtooth',
    startHz: 152,
    endHz: 64,
    filterHz: 520,
    harmonicRatio: 0.5,
    noiseMix: 0.45,
    durationSec: 0.62,
    volume: 0.34,
  },
  'special:cat-purr': {
    kind: 'purr',
    waveform: 'triangle',
    startHz: 86,
    endHz: 96,
    lfoHz: 22,
    durationSec: 0.54,
    volume: 0.28,
  },
  'speech:open-mouth': {
    kind: 'giggle',
    waveform: 'triangle',
    notesHz: [310, 392, 440],
    harmonicRatio: 1.5,
    durationSec: 0.28,
    volume: 0.22,
  },
  'speech:tongue-out': {
    kind: 'giggle',
    waveform: 'sine',
    notesHz: [480, 640, 560, 740],
    harmonicRatio: 1.25,
    durationSec: 0.26,
    volume: 0.22,
  },
  'speech:tongue-in': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 620,
    endHz: 380,
    durationSec: 0.14,
    volume: 0.2,
  },
  'speech:swallow': {
    kind: 'bubble',
    notesHz: [340, 220, 480],
    filterHz: 900,
    noiseMix: 0.15,
    durationSec: 0.24,
    volume: 0.22,
  },
  'speech:close-mouth': {
    kind: 'tone',
    waveform: 'sine',
    startHz: 460,
    endHz: 280,
    durationSec: 0.14,
    volume: 0.2,
  },
  'speech:close-eyes': {
    kind: 'tone',
    waveform: 'sine',
    startHz: 580,
    endHz: 440,
    durationSec: 0.13,
    volume: 0.18,
  },
  'speech:reassure': {
    kind: 'arpeggio',
    waveform: 'sine',
    notesHz: [440, 554, 659],
    durationSec: 0.3,
    volume: 0.22,
  },
  'obstacle:removed:party-horn': {
    kind: 'arpeggio',
    waveform: 'sawtooth',
    notesHz: [440, 554, 659, 880],
    durationSec: 0.42,
    volume: 0.28,
  },
  'obstacle:removed:endless-spaghetti': {
    kind: 'tone',
    waveform: 'sine',
    startHz: 240,
    endHz: 880,
    durationSec: 0.34,
    volume: 0.26,
  },
  'obstacle:removed:bubblegum': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 190,
    endHz: 690,
    durationSec: 0.14,
    volume: 0.3,
  },
  'prank:ouch': {
    kind: 'tone',
    waveform: 'sawtooth',
    startHz: 620,
    endHz: 210,
    durationSec: 0.28,
    volume: 0.28,
  },
  'prank:clip': {
    kind: 'tone',
    waveform: 'square',
    startHz: 1180,
    endHz: 540,
    durationSec: 0.12,
    volume: 0.26,
  },
  'prank:splash': {
    kind: 'bubble',
    notesHz: [420, 680, 520, 840],
    filterHz: 2200,
    noiseMix: 0.65,
    durationSec: 0.3,
    volume: 0.28,
  },
  'prank:shave': {
    kind: 'buzz',
    waveform: 'square',
    startHz: 135,
    endHz: 190,
    lfoHz: 28,
    durationSec: 0.22,
    volume: 0.24,
  },
  'victory:fanfare': {
    kind: 'fanfare',
    waveform: 'triangle',
    notesHz: [523, 659, 784, 1046, 784, 1046],
    harmonicRatio: 1.5,
    durationSec: 0.84,
    volume: 0.32,
  },
  'treatment:cured': {
    kind: 'fanfare',
    waveform: 'sine',
    notesHz: [587, 784, 1175],
    harmonicRatio: 1.5,
    durationSec: 0.34,
    volume: 0.28,
  },
  'room:switch': {
    kind: 'tone',
    waveform: 'square',
    startHz: 780,
    endHz: 1120,
    durationSec: 0.08,
    volume: 0.22,
  },
  'room:aim': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 480,
    endHz: 760,
    durationSec: 0.11,
    volume: 0.22,
  },
  'room:bib': {
    kind: 'tone',
    waveform: 'sine',
    startHz: 340,
    endHz: 620,
    durationSec: 0.16,
    volume: 0.24,
  },
  'tool:pickup': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 440,
    endHz: 680,
    durationSec: 0.09,
    volume: 0.2,
  },
  'tool:putdown': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 520,
    endHz: 320,
    durationSec: 0.09,
    volume: 0.2,
  },
  'tool:wrong': {
    kind: 'tone',
    waveform: 'sawtooth',
    startHz: 260,
    endHz: 170,
    durationSec: 0.2,
    volume: 0.22,
  },
  'tool:blocked': {
    kind: 'tone',
    waveform: 'square',
    startHz: 300,
    endHz: 220,
    durationSec: 0.15,
    volume: 0.2,
  },
  'ui:hint': {
    kind: 'arpeggio',
    waveform: 'sine',
    notesHz: [659, 988],
    durationSec: 0.22,
    volume: 0.24,
  },
  'ui:start': {
    kind: 'arpeggio',
    waveform: 'triangle',
    notesHz: [440, 554, 659],
    durationSec: 0.28,
    volume: 0.26,
  },
  'ui:tray': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 520,
    endHz: 680,
    durationSec: 0.08,
    volume: 0.18,
  },
  'ui:pop': {
    kind: 'tone',
    waveform: 'triangle',
    startHz: 420,
    endHz: 720,
    durationSec: 0.1,
    volume: 0.2,
  },
};

const TOOL_ID_SET = new Set<string>(ALL_TOOL_IDS);

/**
 * Resolves any CoreEvent audio cueId deterministically into a valid procedural SoundRecipe.
 */
export function resolveAudioCue(cueId: string): SoundRecipe {
  const direct = SPECIAL_AND_EVENT_RECIPES[cueId];
  if (direct) return direct;

  if (cueId.startsWith('tool:')) {
    const parts = cueId.split(':');
    const toolName = parts[1] ?? '';
    if (TOOL_ID_SET.has(toolName)) {
      const base = TOOL_SOUND_RECIPES[toolName as ToolId];
      if (parts[2] === 'done') {
        return {
          kind: 'arpeggio',
          waveform: 'triangle',
          notesHz: [587, 880],
          durationSec: 0.2,
          volume: Math.min(1, base.volume + 0.04),
        };
      }
      return base;
    }
  }

  if (cueId.startsWith('obstacle:removed:')) {
    return {
      kind: 'tone',
      waveform: 'triangle',
      startHz: 320,
      endHz: 840,
      durationSec: 0.2,
      volume: 0.26,
    };
  }

  if (cueId.startsWith('speech:')) {
    return {
      kind: 'tone',
      waveform: 'sine',
      startHz: 460,
      endHz: 690,
      durationSec: 0.14,
      volume: 0.2,
    };
  }

  if (cueId.startsWith('patient:')) {
    return {
      kind: 'tone',
      waveform: 'triangle',
      startHz: 390,
      endHz: 260,
      durationSec: 0.16,
      volume: 0.2,
    };
  }

  return SPECIAL_AND_EVENT_RECIPES['ui:pop']!;
}
