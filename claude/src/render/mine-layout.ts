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
  /** Size and shift of the grid: phones need bigger cells. */
  grid: { k: number; y: number };
}
export const placeOfCell = (col: number, row: number): { x: number; y: number } => ({ x: (col - (COLS - 1) / 2) * CELL_W, y: TOP + row * CELL_H });
/** The same on the screen. */
export const onScreen = ({ grid }: Pick<MineLayout, 'grid'>, col: number, row: number): { x: number; y: number } => { const { x, y } = placeOfCell(col, row); return { x: x * grid.k, y: y * grid.k + grid.y }; };
/** The cell under a finger; a little beside the grid still counts. */
export function cellOf({ grid }: Pick<MineLayout, 'grid'>, sx: number, sy: number): Spot | null {
  const [x, y] = [sx / grid.k, (sy - grid.y) / grid.k];
  const [col, row] = [Math.round(x / CELL_W + (COLS - 1) / 2), Math.round((y - TOP) / CELL_H)];
  if (col < -1 || row < -1 || col > COLS || row > ROWS) return null;
  return { col: Math.max(0, Math.min(COLS - 1, col)), row: Math.max(0, Math.min(ROWS - 1, row)) };
}

/** `tall` lets a grid use the whole height of a phone, with the gauges beside it. */
export function createMineLayout(width: number, compact = false, tall = false): MineLayout {
  const { counter, help, options, next } = createClinicLayout(width, compact);
  const right = -counter.x;
  const left = options.x + options.w + 18;
  const beside = compact && tall;
  const side = width / 2 - 18;
  return {
    width, compact, counter, help, options, next,
    grid: beside ? { k: 1.2, y: -31 } : { k: 1, y: 0 },
    caption: { x: left, y: 16, w: right - left, h: Math.min(112, counter.h) },
    pockets: beside ? { x: -side, y: 330, w: 196, h: 196 } : { x: -550, y: 846, w: 420, h: 128 },
    gauge: beside ? { x: side - 196, y: 210, w: 196, h: 640 } : { x: -90, y: 846, w: 640, h: 128 },
  };
}
