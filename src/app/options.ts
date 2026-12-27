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
}

const KEY = 'wackelzahn.options';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function loadOptions(store: () => Store): Options {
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
  };
}

export function saveOptions(store: () => Store, options: Options): void {
  try {
    store().setItem(KEY, JSON.stringify(options));
  } catch {
    // Lasts until the page is closed.
  }
}

/** Without a choice the tip is a little above the finger, in scene units. */
const TOUCH_LIFT = 70;
/** From the middle of a finger until something beside it can be seen, in pixels. */
const FINGER_PIXELS = 72;
/** Lower teeth must stay within reach on low screens. */
const TALL_PART = 0.18;

export interface Aim {
  /** From the finger to the tip, in scene units. */
  x: number;
  y: number;
  /** How far below the tip the finger counts as well. */
  lift: number;
  /** The tip is so close that finger and tip belong together. */
  near: boolean;
}

/** Where the tip is for a finger. `scale` is pixels per scene unit, `height` that of the screen in scene units. */
export function aimFor(offset: HandOffset, scale: number, closeup: boolean, height = 1000): Aim {
  if (offset === 'auto') {
    // Precise work needs a clear view of the tip, on small screens above all.
    const lift = closeup ? Math.min(140, Math.max(TOUCH_LIFT, 52 / scale)) : TOUCH_LIFT;
    return { x: 0, y: -lift, lift, near: true };
  }
  const wide = FINGER_PIXELS / scale;
  const tall = Math.min(wide, height * TALL_PART);
  const [x, y] = ({ left: [-wide, 0], right: [wide, 0], up: [0, -tall], down: [0, tall] } as const)[offset];
  // The tooth under the finger must not count, only the tip does. A trace of lift keeps the tolerance of a finger.
  return { x, y, lift: 1, near: false };
}
