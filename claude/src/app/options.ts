import { DIFFICULTIES, type Difficulty } from '../core/level';

export const OFFSETS = ['auto', 'left', 'right', 'up', 'down'] as const;
/** Side of the finger on which the instrument works. */
export type HandOffset = (typeof OFFSETS)[number];

/** Each step takes one layer away: reading aloud, music, everything. */
export const TONES = ['all', 'quiet', 'effects', 'off'] as const;
export type Tone = (typeof TONES)[number];

export interface Options {
  handOffset: HandOffset;
  tone: Tone;
  /** Whether the game asks for the whole screen when it starts. */
  fullscreen: boolean;
  /** Less shaking and turning in the race. */
  calm: boolean;
  /** Help is always there, without tapping the question mark. */
  help: boolean;
  level: Difficulty;
  /** Aim with one finger, set the tool off with a button. */
  trigger: boolean;
}

const KEY = 'wackelzahn.options';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** `gentle` tells that the device asks for less movement; it counts until somebody chooses. */
export function loadOptions(store: () => Store, gentle = false): Options {
  let raw: Partial<Record<keyof Options, unknown>> = {};
  try {
    raw = (JSON.parse(store().getItem(KEY) ?? '{}') as typeof raw | null) ?? {};
  } catch {
    // Unreadable options are as good as none.
  }
  return {
    handOffset: OFFSETS.find((o) => o === raw.handOffset) ?? 'auto',
    tone: TONES.find((t) => t === raw.tone) ?? 'all',
    fullscreen: raw.fullscreen !== false,
    calm: typeof raw.calm === 'boolean' ? raw.calm : gentle,
    help: raw.help === true,
    level: DIFFICULTIES.find((d) => d === raw.level) ?? 'easy',
    trigger: raw.trigger === true,
  };
}

export function saveOptions(store: () => Store, options: Options): void {
  try {
    store().setItem(KEY, JSON.stringify(options));
  } catch {
    // Lasts until the page is closed.
  }
}

/** Half the size of a comfortable button; the tip keeps so much more distance than it needs to be seen, in pixels. */
const HALF_TAP = 22;
/** Without a choice the tip is a little above the finger, in scene units. */
const TOUCH_LIFT = 70;
/** From the middle of a finger until something beside it can be seen, in pixels. */
const FINGER_PIXELS = 72 + HALF_TAP;
/** On low screens the way up and down is shorter, and it shrinks where the finger comes close to the edge behind it. */
const TALL_PART = 0.24;
const TAPER_FROM = 0.74;
const TAPER = 0.72;

export interface Aim {
  /** From the finger to the tip, in scene units. */
  x: number;
  y: number;
  /** How far below the tip everything in between counts as well. */
  lift: number;
  /** The tip is so close that finger and tip belong together. */
  near: boolean;
}

/** Where the tip is for a finger. `fingerY` its place on the screen in scene units, `scale` is pixels per scene unit. */
export function aimFor(offset: HandOffset, scale: number, closeup: boolean, fingerY = 500): Aim {
  // 0 in the middle of the screen, 1 at the edge the finger is pushed to.
  const far = offset === 'down' ? 1 - fingerY / 1000 : fingerY / 1000;
  const edge = Math.min(1, Math.max(0, (far - TAPER_FROM) / (1 - TAPER_FROM)));
  if (offset === 'auto') {
    // Precise work needs a clear view of the tip, on small screens above all.
    const lift = (closeup ? Math.min(140, Math.max(TOUCH_LIFT, 52 / scale)) : TOUCH_LIFT) + (HALF_TAP / scale) * (1 - edge);
    return { x: 0, y: -lift, lift, near: true };
  }
  const wide = FINGER_PIXELS / scale;
  const tall = Math.min(wide, 1000 * TALL_PART) * (1 - TAPER * edge);
  const [x, y] = ({ left: [-wide, 0], right: [wide, 0], up: [0, -tall], down: [0, tall] } as const)[offset];
  // A trace of lift keeps the tolerance of a finger. What lies under the finger itself is told to the game separately.
  return { x, y, lift: 1, near: false };
}
