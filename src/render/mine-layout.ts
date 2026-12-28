import { COLS, ROWS, type Spot } from '../core/mine';
import { createClinicLayout } from './clinic-layout';
import type { Rect } from './layout';

export const CELL_W = 100;
export const CELL_H = 96;
const TOP = 196;
/** The mine fills the screen; corner, help and options stay where they always are. */
export interface MineLayout {
  width: number;
  compact: boolean;
  counter: Rect;
  help: Rect;
  options: Rect;
  caption: Rect;
  pockets: Rect;
  gauge: Rect;
  next: Rect;
}
export const placeOfCell = (col: number, row: number): { x: number; y: number } => ({ x: (col - (COLS - 1) / 2) * CELL_W, y: TOP + row * CELL_H });
/** The cell under a finger; a little beside the grid still counts. */
export function cellOf(x: number, y: number): Spot | null {
  const [col, row] = [Math.round(x / CELL_W + (COLS - 1) / 2), Math.round((y - TOP) / CELL_H)];
  if (col < -1 || row < -1 || col > COLS || row > ROWS) return null;
  return { col: Math.max(0, Math.min(COLS - 1, col)), row: Math.max(0, Math.min(ROWS - 1, row)) };
}

export function createMineLayout(width: number, compact = false): MineLayout {
  const { counter, help, options, next } = createClinicLayout(width, compact);
  const right = -counter.x;
  const left = options.x + options.w + 18;
  return {
    width, compact, counter, help, options, next,
    caption: { x: left, y: 16, w: right - left, h: Math.min(112, counter.h) },
    pockets: { x: -550, y: 846, w: 420, h: 128 },
    gauge: { x: -90, y: 846, w: 640, h: 128 },
  };
}
