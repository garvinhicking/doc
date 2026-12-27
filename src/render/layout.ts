import { ORDERS, type Order, PINNED, type ToolId } from '../core/content';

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
  /** All lamps are done and out of the way, so their place can be used. */
  lit: boolean;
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
  /** Tools that are always at hand while treating. */
  pins: { tool: ToolId; rect: Rect }[];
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

export function createLayout(width: number, tools: readonly ToolId[], compact = false, lit = false): Layout {
  const half = width / 2;
  const edge = Math.min(half, 800) - 18;
  // Side columns start beside the face and use all the room up to the edge of the screen.
  const inner = edge - 286;
  const outer = half - 18;
  const column = outer - inner;
  const top = compact && lit ? 120 : 366;
  const bubble: Rect = { x: inner - 2, y: top, w: column + 2, h: 834 - top };
  const cellW = (bubble.w - 28) / 2;
  const cellH = (bubble.h - 52) / 4;
  const orders = ORDERS.map((order, i) => {
    const wide = i === 0;
    const col = wide ? 0 : (i - 1) % 2;
    const row = wide ? 0 : 1 + Math.floor((i - 1) / 2);
    return { order, rect: { x: bubble.x + 10 + col * (cellW + 8), y: bubble.y + 14 + row * (cellH + 8), w: wide ? cellW * 2 + 8 : cellW, h: cellH } };
  });
  // Small things in a row: in the corner, or below the lamp as long as it hangs there.
  const icon = Math.min(120, (column - 24) / 4.5);
  const row = lit ? 16 : 290;
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: row, w: icon, h: icon });
  const name: Rect = { x: -outer, y: row + icon + 10, w: Math.min(column, 340), h: 54 };
  const pinW = (column - 8) / 2;
  const pinH = Math.min(compact ? 200 : 146, (650 - name.y - name.h - 18) / 2);
  const reach = Math.min(half - 14, column > 400 ? 800 : 640);
  const tray: Rect = { x: -reach, y: 862, w: 2 * reach, h: 150 };
  const arrowW = compact ? 128 : 104;
  const first = tray.x + arrowW + 16;
  const slotW = (tray.w - 2 * (arrowW + 16)) / tools.length;
  return {
    width,
    compact,
    lit,
    lamps: [{ x: -(edge - 130), y: 176 }, { x: 0, y: 52 }, { x: edge - 130, y: 176 }],
    switches: [
      { x: -(edge - 250), y: 6, w: 104, h: 124 },
      { x: 128, y: 6, w: 104, h: 124 },
      { x: edge - 354, y: 6, w: 104, h: 124 },
    ],
    bib: { x: -170, y: 866, w: 340, h: 134 },
    bubble,
    orders,
    counter: { x: -outer, y: row, w: icon * 1.5, h: icon },
    help: small(0),
    mute: small(1),
    fullscreen: small(2),
    caption: { x: -outer, y: 664, w: column, h: 170 },
    tray,
    sign: { x: -170, y: tray.y - 34, w: 340, h: 76 },
    trayPrev: { x: tray.x + 10, y: tray.y + 14, w: arrowW, h: 118 },
    trayNext: { x: tray.x + tray.w - arrowW - 10, y: tray.y + 14, w: arrowW, h: 118 },
    slots: tools.map((tool, i) => ({ tool, rect: { x: first + 1 + i * slotW, y: tray.y + 4, w: slotW - 2, h: 134 } })),
    pins: lit ? PINNED.map((tool, i) => ({ tool, rect: { x: -outer + (i % 2) * (pinW + 8), y: 652 - (2 - Math.floor(i / 2)) * (pinH + 8), w: pinW, h: pinH } })) : [],
    next: { x: -300, y: 868, w: 420, h: 112 },
    wall: { x: 140, y: 868, w: 270, h: 112 },
    name,
    finish: { x: -edge, y: 876, w: 250, h: 104 },
    keep: { x: edge - 250, y: 876, w: 250, h: 104 },
    wallClose: { x: -170, y: 876, w: 340, h: 104 },
    wallPrev: { x: -330, y: 876, w: 130, h: 104 },
    wallNext: { x: 200, y: 876, w: 130, h: 104 },
  };
}
