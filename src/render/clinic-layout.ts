import { TRAY_LIMIT } from '../core/clinic';
import { type Rect, laidSlots } from './layout';

/** Screen layout shared by all clinics; corner, note, list and tools are where the other professions have them. */
export interface ClinicLayout {
  width: number;
  compact: boolean;
  counter: Rect;
  help: Rect;
  options: Rect;
  /** Back to the overview. */
  back: Rect;
  caption: Rect;
  list: Rect;
  tray: Rect;
  next: Rect;
}

export function createClinicLayout(width: number, compact = false): ClinicLayout {
  const half = width / 2;
  const outer = compact ? half - 18 : Math.min(half, 800) - 18;
  const column = compact ? Math.min(540, Math.max(286, outer - 440)) : 286;
  const icon = Math.min(120, (column - 24) / 3.7);
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: 16, w: icon, h: icon });
  const reach = Math.min(half - 14, compact ? 1000 : 700);
  return {
    width, compact,
    counter: { x: -outer, y: 16, w: icon * 1.5, h: icon }, help: small(0), options: small(1),
    back: { x: -outer, y: 16 + icon + 22, w: Math.min(column, icon * 2.4), h: Math.max(84, icon) },
    caption: { x: -outer, y: compact ? 622 : 640, w: column, h: compact ? 198 : 188 },
    list: { x: outer - column, y: 16, w: column, h: 420 },
    tray: { x: -reach, y: 862, w: 2 * reach, h: 150 },
    next: { x: -190, y: 862, w: 380, h: 118 },
  };
}

/** A few tools get wide places in the middle, many share the whole shelf. */
export function toolSlots(l: ClinicLayout, tools: readonly string[], laid = false): { tool: string; rect: Rect }[] {
  if (laid) return laidSlots(l.tray, tools);
  const full = l.tray.w - 40;
  const w = Math.min(l.compact ? 250 : 190, full / Math.min(TRAY_LIMIT, Math.max(1, tools.length)));
  const left = l.tray.x + l.tray.w / 2 - (w * tools.length) / 2;
  return tools.map((tool, i) => ({ tool, rect: { x: left + i * w, y: l.tray.y + 4, w: w - 2, h: 134 } }));
}
