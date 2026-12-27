import type { Layout, Rect } from './layout';
import { visibleSlots } from './rail';

/** Parts of the controls that a child can put elsewhere. */
export const PANELS = ['tools', 'orders', 'note', 'pins'] as const;
export type Panel = (typeof PANELS)[number];
export interface Offset {
  x: number;
  y: number;
}
export type Offsets = Partial<Record<Panel, Offset>>;

export interface Handle {
  panel: Panel;
  x: number;
  y: number;
  /** Half the size of what is drawn; fingers may miss it by `HANDLE_SLACK`. */
  r: number;
}

const MARGIN = 4;
const HANDLE_SLACK = 20;

/** Places of the panels before anybody moved them. */
export function panelRects(layout: Omit<Layout, 'base' | 'handles' | 'loose'>): Record<Panel, Rect> {
  const [first, , , last] = layout.pins.map((p) => p.rect) as [Rect, Rect, Rect, Rect];
  return {
    tools: { ...layout.tray },
    orders: { ...layout.bubble },
    note: { ...layout.caption },
    pins: { x: first.x, y: first.y, w: last.x + last.w - first.x, h: last.y + last.h - first.y },
  };
}

/** Keeps a panel on the screen; where it already sticks out, it goes no further. */
export function clampOffset(rect: Rect, width: number, { x, y }: Offset): Offset {
  const within = (v: number, from: number, to: number, start: number, end: number): number => Math.min(Math.max(0, end - to), Math.max(Math.min(0, start - from), v));
  return {
    x: within(x, rect.x, rect.x + rect.w, -width / 2 + MARGIN, width / 2 - MARGIN),
    y: within(y, rect.y, rect.y + rect.h, MARGIN, 1000 - MARGIN),
  };
}

const shift = (rect: Rect, { x, y }: Offset): void => {
  rect.x += x;
  rect.y += y;
};

/** Moves the panels of a fresh layout. Drawing, input and help only ever see the result. */
export function movePanels(layout: Layout, offsets: Offsets): Layout {
  const at = (panel: Panel): Offset => clampOffset(layout.base[panel], layout.width, offsets[panel] ?? { x: 0, y: 0 });
  const { rail } = layout;
  const tools = at('tools');
  if (tools.x || tools.y) {
    layout.loose = true;
    // Names hang below the tools on small screens.
    if (!rail && layout.compact) layout.tray.h = Math.min(206, Math.max(layout.tray.h, 1000 - layout.tray.y));
    for (const rect of [layout.tray, layout.sign, layout.trayPrev, layout.trayNext]) shift(rect, tools);
    if (rail) {
      for (const { rect } of [...rail.items, ...rail.heads]) rect.x += tools.x;
      layout.slots = visibleSlots(rail);
    } else for (const { rect } of layout.slots) shift(rect, tools);
  }
  const orders = at('orders');
  for (const rect of [layout.bubble, ...layout.orders.map((o) => o.rect)]) shift(rect, orders);
  shift(layout.caption, at('note'));
  for (const { rect } of layout.pins) shift(rect, at('pins'));
  layout.handles = findHandles(layout);
  return layout;
}

/** A grip at the upper left corner of every panel. */
export function findHandles(layout: Omit<Layout, 'handles'>): Handle[] {
  const r = layout.compact ? 42 : 26;
  const edge = -layout.width / 2 + r + 2;
  const rects = panelRects(layout);
  return PANELS.map((panel) => {
    const { x, y } = rects[panel];
    // The tiles of the group leave no room for it, so it sits above them.
    const [dx, dy] = panel === 'pins' ? [r * 0.9, -r * 0.75] : panel === 'tools' && !layout.rail ? [4, 0] : [r * 0.6, r * 0.5];
    const at = { x: Math.max(edge, x + dx), y: Math.max(r + 2, y + dy) };
    // The buttons in the corner stay on top, so a grip below them could never be reached again.
    const { counter, fullscreen } = layout;
    const bottom = counter.y + counter.h;
    const hidden = at.x + r > counter.x && at.x - r < fullscreen.x + fullscreen.w && at.y + r > counter.y && at.y - r < bottom;
    return { panel, x: at.x, y: hidden ? bottom + r + 6 : at.y, r };
  });
}

/** Which panels can be moved right now. */
export function movable(phase: string, lit: boolean): readonly Panel[] {
  if (phase === 'lights') return ['tools', 'note'];
  if (phase !== 'treat') return [];
  return lit ? PANELS : ['tools', 'note', 'pins'];
}

export function handleAt(layout: Layout, panels: readonly Panel[], x: number, y: number): Panel | null {
  const near = layout.handles
    .filter((h) => panels.includes(h.panel))
    .map((h) => ({ panel: h.panel, d: Math.hypot(x - h.x, y - h.y), reach: h.r + HANDLE_SLACK }))
    .filter(({ d, reach }) => d <= reach)
    .sort((a, b) => a.d - b.d);
  return near[0]?.panel ?? null;
}
