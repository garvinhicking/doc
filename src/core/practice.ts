import type { Point } from './geometry';

/** Equipment that changes with every patient. */
export const LAMP_MODELS = ['toggle', 'push', 'knob', 'dimmer', 'cord', 'button'] as const;
export type LampModel = (typeof LAMP_MODELS)[number];

export const BIB_STYLES = ['white', 'colorful', 'checked', 'striped', 'buttons', 'clamps', 'elastic'] as const;
export type BibStyle = (typeof BIB_STYLES)[number];

export interface Bib {
  style: BibStyle;
  worn: boolean;
  wornAt: number;
  pos: Point;
}

export const BIB_HOME: Point = { x: 0, y: 930 };
export const BIB_WORN: Point = { x: 0, y: 800 };

/** Generous area around neck and chin where a dropped bib is fastened. */
export const isAtNeck = (p: Point): boolean => Math.abs(p.x) < 270 && p.y > 520 && p.y < 855;
