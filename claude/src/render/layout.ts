import { ORDERS, type Order, type ToolId } from '../core/content';

/** Screen layout in scene coordinates (origin top centre, height 1000). Pure maths, shared by drawing and input. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  width: number;
  lamps: { x: number; y: number }[];
  /** Lamp switches hang beside the lamps, apart from the head that is dragged. */
  switches: Rect[];
  bib: Rect;
  bubble: Rect;
  orders: { order: Order; rect: Rect }[];
  counter: Rect;
  help: Rect;
  fullscreen: Rect;
  mute: Rect;
  /** Small screens show bigger icons instead of labels. */
  compact: boolean;
  caption: Rect;
  tray: Rect;
  /** Arrows at both ends of the tray. */
  trayPrev: Rect;
  trayNext: Rect;
  /** Name of the tray; also takes back a tool that belongs elsewhere. */
  sign: Rect;
  slots: { tool: ToolId; rect: Rect }[];
  next: Rect;
  /** Opens the photo wall during the party. */
  wall: Rect;
  /** Name of the current player. */
  name: Rect;
  wallClose: Rect;
  /** Keeps the photos on this device. */
  keep: Rect;
  /** Ends the round. */
  finish: Rect;
  wallPrev: Rect;
  wallNext: Rect;
}

export const LAMP_RADIUS = 105;

export const contains = (r: Rect, x: number, y: number): boolean => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export function createLayout(width: number, tools: readonly ToolId[], compact = false): Layout {
  const half = width / 2;
  // On very wide screens the side panels stay close to the face.
  const edge = Math.min(half, 800) - 18;
  const bubble: Rect = { x: edge - 288, y: 366, w: 288, h: 468 };
  const cellW = 130;
  const cellH = 104;
  const orders = ORDERS.map((order, i) => {
    const wide = i === 0;
    const col = wide ? 0 : (i - 1) % 2;
    const row = wide ? 0 : 1 + Math.floor((i - 1) / 2);
    return { order, rect: { x: bubble.x + 10 + col * (cellW + 8), y: bubble.y + 14 + row * (cellH + 8), w: wide ? cellW * 2 + 8 : cellW, h: cellH } };
  });
  const tray: Rect = { x: -Math.min(half - 14, 640), y: 862, w: 2 * Math.min(half - 14, 640), h: 150 };
  const arrowW = compact ? 128 : 104;
  const inner = tray.x + arrowW + 16;
  const slotW = (tray.w - 2 * (arrowW + 16)) / tools.length;
  return {
    width,
    compact,
    lamps: [{ x: -(edge - 130), y: 176 }, { x: 0, y: 52 }, { x: edge - 130, y: 176 }],
    switches: [
      { x: -(edge - 250), y: 6, w: 104, h: 124 },
      { x: 128, y: 6, w: 104, h: 124 },
      { x: edge - 354, y: 6, w: 104, h: 124 },
    ],
    bib: { x: -170, y: 866, w: 340, h: 134 },
    bubble,
    orders,
    counter: { x: -edge, y: 372, w: 180, h: 128 },
    help: { x: -edge + 8, y: 520, w: 122, h: 122 },
    fullscreen: { x: -edge + 144, y: 531, w: 100, h: 100 },
    mute: { x: -edge + 190, y: 384, w: 100, h: 100 },
    caption: { x: -edge, y: 664, w: 286, h: 170 },
    tray,
    sign: { x: -170, y: tray.y - 34, w: 340, h: 76 },
    trayPrev: { x: tray.x + 10, y: tray.y + 14, w: arrowW, h: 118 },
    trayNext: { x: tray.x + tray.w - arrowW - 10, y: tray.y + 14, w: arrowW, h: 118 },
    slots: tools.map((tool, i) => ({ tool, rect: { x: inner + 1 + i * slotW, y: tray.y + 4, w: slotW - 2, h: 134 } })),
    next: { x: -300, y: 868, w: 420, h: 112 },
    wall: { x: 140, y: 868, w: 270, h: 112 },
    name: { x: -edge, y: 278, w: 270, h: 62 },
    finish: { x: -edge, y: 876, w: 250, h: 104 },
    keep: { x: edge - 250, y: 876, w: 250, h: 104 },
    wallClose: { x: -170, y: 876, w: 340, h: 104 },
    wallPrev: { x: -330, y: 876, w: 130, h: 104 },
    wallNext: { x: 200, y: 876, w: 130, h: 104 },
  };
}
