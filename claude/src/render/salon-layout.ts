import { CHOICES, SALON_TRAYS, type SalonTool } from '../core/salon-content';
import { VIEWS, type View } from '../core/salon-head';
import { type Rect, laidSlots, laidTray } from './layout';
import { triggerSize } from './trigger-layout';

/** Screen layout of the hair salon, in the same places as in the dentist's practice. */
export interface SalonLayout {
  width: number;
  compact: boolean;
  counter: Rect;
  help: Rect;
  options: Rect;
  name: Rect;
  /** Colours, lengths and shapes for the tool in the hand. */
  choices: Rect;
  caption: Rect;
  wishes: Rect;
  views: { view: View; rect: Rect }[];
  finish: Rect;
  tray: Rect;
  trayPrev: Rect;
  trayNext: Rect;
  sign: Rect;
  slots: { tool: SalonTool; rect: Rect }[];
  next: Rect;
  quit: Rect;
  before: Rect;
  after: Rect;
}

export function createSalonLayout(width: number, tray: number, compact = false, trigger = false, laid: readonly SalonTool[] | null = null): SalonLayout {
  const half = width / 2;
  const edge = Math.min(half, 800) - 18;
  const outer = compact ? half - 18 : edge;
  // The head with its hair needs the middle.
  const column = compact ? Math.min(540, Math.max(286, outer - 440)) : 286;
  const inner = outer - column;
  const icon = Math.min(120, (column - 24) / 3.7);
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: 16, w: icon, h: icon });
  const name: Rect = { x: -outer, y: 16 + icon + 10, w: Math.min(column, 340), h: 54 };
  const caption: Rect = { x: -outer, y: compact ? 622 : 652, w: column, h: compact ? 198 : 176 };
  const viewH = compact ? 122 : 98;
  const finishH = compact ? 122 : 104;
  const finish: Rect = { x: inner, y: 822 - finishH, w: column, h: finishH };
  const viewY = finish.y - 12 - 2 * viewH - 8;
  const viewW = (column - 8) / 2;
  const reach = Math.min(half - 14, compact ? 900 : 640);
  const shelf: Rect = laid ? laidTray({ x: -reach, y: 862, w: 2 * reach, h: 150 }, laid.length) : { x: -reach, y: 862, w: 2 * reach, h: 150 };
  const arrowW = compact ? 128 : 104;
  const tools = SALON_TRAYS[tray]!;
  const slotW = (shelf.w - 2 * (arrowW + 16)) / tools.length;
  const top = name.y + name.h + 14;
  // Two of the views stand where they are: left is left.
  const order: View[] = ['front', 'back', 'left', 'right'];
  const lowH = compact ? 126 : 112;
  const photo = Math.min(270, column);
  // Makes room for the button that sets off the tool: beside the choices if they are wide, otherwise below.
  const spare = trigger ? triggerSize(compact, column) + 30 : 0;
  const wide = column - spare > 250;
  return {
    width, compact, name, caption, finish,
    counter: { x: -outer, y: 16, w: icon * 1.5, h: icon },
    help: small(0), options: small(1),
    choices: { x: -outer, y: top, w: wide ? column - spare : column, h: caption.y - 14 - top - (wide ? 0 : spare) },
    wishes: { x: inner, y: 16, w: column, h: viewY - 14 - 16 },
    views: order.filter((v) => VIEWS.includes(v)).map((view, i) => ({ view, rect: { x: inner + (i % 2) * (viewW + 8), y: viewY + Math.floor(i / 2) * (viewH + 8), w: viewW, h: viewH } })),
    tray: shelf,
    trayPrev: laid ? { x: 0, y: -9999, w: 0, h: 0 } : { x: shelf.x + 10, y: shelf.y + 14, w: arrowW, h: 118 },
    trayNext: laid ? { x: 0, y: -9999, w: 0, h: 0 } : { x: shelf.x + shelf.w - arrowW - 10, y: shelf.y + 14, w: arrowW, h: 118 },
    sign: { x: -170, y: shelf.y - 34, w: 340, h: 76 },
    slots: laid ? laidSlots(shelf, laid) : tools.map((tool, i) => ({ tool, rect: { x: shelf.x + arrowW + 17 + i * slotW, y: shelf.y + 4, w: slotW - 2, h: 134 } })),
    next: { x: -300, y: 984 - lowH, w: 420, h: lowH },
    quit: { x: 140, y: 984 - lowH, w: 270, h: lowH },
    before: { x: -outer + (column - photo) / 2, y: caption.y - 344, w: photo, h: 332 },
    after: { x: inner + (column - photo) / 2, y: caption.y - 344, w: photo, h: 332 },
  };
}

/** Places of the things to choose from, in rows inside the panel. */
export function choiceCells(layout: SalonLayout, tool: SalonTool | null): Rect[] {
  const n = (tool && CHOICES[tool]) ?? 0;
  if (!n) return [];
  const { choices: box } = layout;
  const pad = 14;
  const [w, h] = [box.w - 2 * pad, box.h - 2 * pad - 40];
  // As big as possible.
  let best = { cols: 1, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const size = Math.min(w / cols, h / Math.ceil(n / cols), 140);
    if (size > best.size + 0.5) best = { cols, size };
  }
  const { cols, size } = best;
  const left = box.x + (box.w - cols * size) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: left + (i % cols) * size, y: box.y + pad + 40 + Math.floor(i / cols) * size, w: size, h: size }));
}
/** The panel only takes the room it needs. */
export function choicePanel(layout: SalonLayout, tool: SalonTool | null): Rect | null {
  const cells = choiceCells(layout, tool);
  const last = cells.at(-1);
  return last ? { ...layout.choices, h: last.y + last.h + 14 - layout.choices.y } : null;
}
