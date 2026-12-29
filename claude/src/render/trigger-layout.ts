import type { Rect } from './layout';

/** Round button that sets off the tool; middle and size in scene units. */
export interface Spot {
  x: number;
  y: number;
  size: number;
}
/** What the layouts of all professions have in common, and what only some have. */
export interface Surroundings {
  width: number;
  compact: boolean;
  counter: Rect;
  options: Rect;
  caption: Rect;
  back?: Rect;
  choices?: Rect;
  /** Where note and small tools are before anybody moves them. */
  base?: { note: Rect; pins: Rect };
}

/** Bigger on phones, if the column has room for it. */
export const triggerSize = (compact: boolean, column: number): number => (compact && column > 470 ? 190 : 150);
const GAP = 12;
const SHADOW = 24;
const MARGIN = 8;

/** In the left column above the note, where the thumb of the other hand is. */
export function triggerHome(l: Surroundings): Spot {
  // The small tools have a grip above them.
  const bottom = l.base ? l.base.pins.y - (l.compact ? 66 : 44) : l.caption.y - SHADOW;
  const under = l.back ?? l.counter;
  const size = Math.max(110, Math.min(triggerSize(l.compact, (l.base?.note ?? l.caption).w), bottom - under.y - under.h - GAP));
  const beside = l.choices && l.choices.w < l.caption.w ? l.choices.x + l.choices.w + GAP : l.counter.x;
  return keepClear(l, { x: beside + size / 2, y: bottom - size / 2, size });
}

/** On the screen and never over the buttons in the corner, or nobody could open the options again. */
export function keepClear(l: Surroundings, { x, y, size }: Spot): Spot {
  const r = size / 2 + MARGIN;
  const at = { x: Math.min(l.width / 2 - r, Math.max(-l.width / 2 + r, x)), y: Math.min(1000 - r, Math.max(r, y)), size };
  const right = l.options.x + l.options.w;
  const bottom = l.options.y + l.options.h;
  if (at.x - r >= right || at.y - r >= bottom) return at;
  // The shorter way out.
  return right + r - at.x < bottom + r - at.y && right + r < l.width / 2 - r ? { ...at, x: right + r } : { ...at, y: bottom + r };
}
