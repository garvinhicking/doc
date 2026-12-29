import { ORDERS, type Order, PINNED, type ToolId } from '../core/content';

import { type Handle, type Offset, type Panel, findHandles, panelRects } from './panels';
import { type Rail, createRail, visibleSlots } from './rail';

/** Screen layout in scene coordinates (origin top centre, height 1000). Pure maths, shared by drawing and input. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  width: number;
  /** Places of the panels before anybody moved them. */
  base: Record<Panel, Rect>;
  /** How far they are from there now. */
  offsets: Record<Panel, Offset>;
  handles: Handle[];
  /** The tools were moved, so there may be patient around them on all sides. */
  loose: boolean;
  lamps: { x: number; y: number }[];
  /** Lamp switches hang beside the lamps, apart from the head that is dragged. */
  switches: Rect[];
  bib: Rect;
  bubble: Rect;
  orders: { order: Order; rect: Rect }[];
  counter: Rect;
  help: Rect;
  options: Rect;
  /** How close the camera comes while treating. */
  zoom: number;
  /** All lamps are done and out of the way, so their place can be used. */
  lit: boolean;
  /** Small screens show bigger icons instead of labels. */
  compact: boolean;
  caption: Rect;
  tray: Rect;
  /** Phones: the scrolling shelf that takes the place of the tray at the bottom. */
  rail: Rail | null;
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

/** Finger on the tray or the shelf. */
export const onTray = (layout: Layout, x: number, y: number): boolean => (layout.rail || layout.loose ? contains(layout.tray, x, y) : y > layout.tray.y);

/** A place that no finger can reach. */
const NOWHERE: Rect = { x: 0, y: -9999, w: 0, h: 0 };
/** Only what is needed right now lies on the tray: big and in the middle. */
export function laidSlots<T extends string>(tray: Rect, tools: readonly T[]): { tool: T; rect: Rect }[] {
  const w = Math.min(260, (tray.w - 40) / Math.max(1, tools.length));
  const left = tray.x + tray.w / 2 - (w * tools.length) / 2;
  return tools.map((tool, i) => ({ tool, rect: { x: left + i * w, y: tray.y + 4, w: w - 2, h: 134 } }));
}
/** The tray is only as wide as what lies on it. */
export function laidTray(tray: Rect, count: number): Rect {
  const w = count ? Math.min(tray.w, count * 260 + 60) : 0;
  return { ...tray, x: tray.x + (tray.w - w) / 2, w };
}
/** How much bigger they are than usual. */
export const LAID_SCALE = 1.35;

/** Narrower screens have no room for a shelf beside the orders. */
const RAIL_FROM = 1760;
/** The magnifying glass with its rim; it must fit between the columns. */
const LOUPE_REACH = 358;
const ZOOM = 1.25;

export function createLayout(width: number, tools: readonly ToolId[], compact = false, lit = false, laid = false): Layout {
  const half = width / 2;
  const edge = Math.min(half, 800) - 18;
  // Side columns start beside the face and use all the room up to the edge of the screen.
  const shelf = compact && width >= RAIL_FROM;
  const outer = half - 18;
  const inner = shelf ? Math.max(380, outer - Math.min(646, Math.max(482, outer * 0.55))) : edge - 286;
  const column = outer - inner;
  const railW = Math.min(290, Math.max(230, column * 0.4));
  const railTop = lit ? 16 : 300;
  const rail = shelf ? createRail({ x: inner, y: railTop, w: railW, h: 984 - railTop }, laid ? tools : undefined) : null;
  const top = shelf ? 24 : compact && lit ? 120 : 366;
  const bubble: Rect = { x: shelf ? inner + railW + 14 : inner - 2, y: top, w: shelf ? column - railW - 14 : column + 2, h: (shelf ? 976 : 834) - top };
  const cellW = (bubble.w - 28) / 2;
  const cellH = (bubble.h - 52) / 4;
  const orders = ORDERS.map((order, i) => {
    const wide = i === 0;
    const col = wide ? 0 : (i - 1) % 2;
    const row = wide ? 0 : 1 + Math.floor((i - 1) / 2);
    return { order, rect: { x: bubble.x + 10 + col * (cellW + 8), y: bubble.y + 14 + row * (cellH + 8), w: wide ? cellW * 2 + 8 : cellW, h: cellH } };
  });
  // Small things in a row: in the corner, or below the lamp as long as it hangs there.
  const icon = Math.min(lit ? 120 : shelf ? 110 : 76, (column - 24) / 3.7);
  const row = lit ? 16 : 290;
  const small = (n: number): Rect => ({ x: -outer + icon * 1.5 + 8 + n * (icon + 8), y: row, w: icon, h: icon });
  const name: Rect = { x: -outer, y: row + icon + 10, w: Math.min(column, 340), h: 54 };
  const pinW = shelf ? 200 : (column - 8) / 2;
  const caption: Rect = shelf ? { x: -outer, y: 794, w: Math.min(560, outer - 470), h: 190 } : { x: -outer, y: 664, w: column, h: 170 };
  const pinEnd = caption.y - 12;
  // The mirror lies above the others, as wide as two of them and flat. In the dark there is nothing to see in it.
  const mirrorH = lit ? (shelf ? 112 : 100) : 0;
  // Between them and the corner there is room for the button that sets off the tool, and for the grip.
  const pinTop = lit ? row + icon + 12 + (shelf ? 150 : compact ? 110 : 118) + (compact ? 66 : 44) + mirrorH + 8 : name.y + name.h + 20;
  const pinH = Math.min(shelf ? 172 : compact ? 200 : 146, (pinEnd - pinTop) / 2 - (lit ? 8 : 0));
  const reach = Math.min(half - 14, column > 400 ? 800 : 640);
  const tray: Rect = rail?.view ?? (laid ? laidTray({ x: -reach, y: 862, w: 2 * reach, h: 150 }, tools.length) : { x: -reach, y: 862, w: 2 * reach, h: 150 });
  const arrowW = compact ? 128 : 104;
  const first = tray.x + arrowW + 16;
  const slotW = (tray.w - 2 * (arrowW + 16)) / tools.length;
  const layout = {
    width,
    compact,
    zoom: shelf ? Math.min(ZOOM, (inner + 5) / LOUPE_REACH) : 1,
    lit,
    lamps: [{ x: -(edge - 130), y: 176 }, { x: 0, y: 52 }, { x: edge - 130, y: 176 }],
    switches: [
      { x: -(edge - 250), y: 6, w: 104, h: 124 },
      { x: 128, y: 6, w: 104, h: 124 },
      { x: edge - 354, y: 6, w: 104, h: 124 },
    ],
    // On phones nothing may be dragged up from the bottom, that is a gesture of the system.
    bib: shelf ? { x: -outer + (column - 340) / 2, y: 530, w: 340, h: 134 } : { x: -170, y: 866, w: 340, h: 134 },
    bubble,
    orders,
    counter: { x: -outer, y: row, w: icon * 1.5, h: icon },
    help: small(0),
    options: small(1),
    caption,
    tray,
    rail,
    sign: laid ? { ...NOWHERE } : rail ? { x: tray.x, y: 984 - 104, w: tray.w, h: 104 } : { x: -170, y: tray.y - 34, w: 340, h: 76 },
    // The shelf has no arrows; there these are only the places to point at.
    trayPrev: laid ? { ...NOWHERE } : rail ? { x: tray.x, y: tray.y, w: tray.w, h: 100 } : { x: tray.x + 10, y: tray.y + 14, w: arrowW, h: 118 },
    trayNext: laid ? { ...NOWHERE } : rail ? { x: tray.x, y: 884, w: tray.w, h: 100 } : { x: tray.x + tray.w - arrowW - 10, y: tray.y + 14, w: arrowW, h: 118 },
    slots: rail ? visibleSlots(rail) : laid ? laidSlots(tray, tools) : tools.map((tool, i) => ({ tool, rect: { x: first + 1 + i * slotW, y: tray.y + 4, w: slotW - 2, h: 134 } })),
    pins: PINNED.flatMap((tool, i) => (i === 0 && !lit ? [] : [{ tool, rect: i === 0 ? { x: -outer, y: pinEnd - 2 * (pinH + 8) - mirrorH - 8, w: pinW * 2 + 8, h: mirrorH } : { x: -outer + ((i - 1) % 2) * (pinW + 8), y: pinEnd - (2 - Math.floor((i - 1) / 2)) * (pinH + 8), w: pinW, h: pinH } }])),
    next: { x: -300, y: 868, w: 420, h: 112 },
    wall: { x: 140, y: 868, w: 270, h: 112 },
    name,
    finish: { x: -edge, y: 876, w: 250, h: 104 },
    keep: { x: edge - 250, y: 876, w: 250, h: 104 },
    wallClose: { x: -170, y: 876, w: 340, h: 104 },
    wallPrev: { x: -330, y: 876, w: 130, h: 104 },
    wallNext: { x: 200, y: 876, w: 130, h: 104 },
  };
  const still = (): Offset => ({ x: 0, y: 0 });
  // A tray that is not as wide as the screen has something beside it.
  return { ...layout, loose: laid, offsets: { tools: still(), orders: still(), note: still(), pins: still() }, base: panelRects(layout), handles: findHandles({ ...layout, loose: false, base: panelRects(layout) }) };
}
