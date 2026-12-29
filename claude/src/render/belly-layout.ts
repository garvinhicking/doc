import { BELLY_TOOLS, type BellyTool } from '../core/belly';
import { type Rect, laidSlots, laidTray } from './layout';

/** Screen layout of the tummy practice; corner, note, list and tools are where the other professions have them. */
export interface BellyLayout {
  width: number;
  compact: boolean;
  counter: Rect;
  help: Rect;
  options: Rect;
  caption: Rect;
  list: Rect;
  tray: Rect;
  slots: { tool: BellyTool; rect: Rect }[];
}

export function createBellyLayout(width: number, compact = false, laid: readonly BellyTool[] | null = null): BellyLayout {
  const half = width / 2;
  const outer = compact ? half - 18 : Math.min(half, 800) - 18;
  const column = compact ? Math.min(540, Math.max(286, outer - 440)) : 286;
  const icon = Math.min(120, (column - 24) / 3.7);
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: 16, w: icon, h: icon });
  const reach = Math.min(half - 14, compact ? 1000 : 700);
  const whole: Rect = { x: -reach, y: 862, w: 2 * reach, h: 150 };
  const tray = laid ? laidTray(whole, laid.length) : whole;
  const slotW = (tray.w - 40) / BELLY_TOOLS.length;
  return {
    width, compact, tray,
    counter: { x: -outer, y: 16, w: icon * 1.5, h: icon }, help: small(0), options: small(1),
    caption: { x: -outer, y: compact ? 622 : 640, w: column, h: compact ? 198 : 188 },
    list: { x: outer - column, y: 16, w: column, h: 420 },
    slots: laid ? laidSlots(tray, laid) : BELLY_TOOLS.map((tool, i) => ({ tool, rect: { x: tray.x + 20 + i * slotW, y: tray.y + 4, w: slotW - 2, h: 134 } })),
  };
}
