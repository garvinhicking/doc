import { type Layout, type Rect, contains } from './layout';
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
  /** Another panel lies on top; moving that one away frees it. */
  covered: boolean;
}

const MARGIN = 4;
const HANDLE_SLACK = 30;
/** The name of the tray sticks out above it. */
const SIGN = 40;
const GAP = 10;

/** Places of the panels before anybody moved them. */
export function panelRects(layout: Omit<Layout, 'base' | 'handles' | 'loose' | 'offsets'>): Record<Panel, Rect> {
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

const overlap = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Counter, help and options in the corner always stay on top, so nothing may lie below them. */
function cornerOf({ counter, options }: Pick<Layout, 'counter' | 'options'>): Rect {
  return { x: counter.x, y: counter.y, w: options.x + options.w - counter.x, h: counter.h };
}

/** Where a panel really ends up: on the screen and clear of the corner. */
export function settle(layout: Layout, panel: Panel, wanted: Offset): Offset {
  const top = panel === 'tools' && !layout.rail ? SIGN : 0;
  const base = layout.base[panel];
  const rect: Rect = { x: base.x, y: base.y - top, w: base.w, h: base.h + top };
  const at = clampOffset(rect, layout.width, wanted);
  const corner = cornerOf(layout);
  const free = (o: Offset): boolean => !overlap({ ...rect, x: rect.x + o.x, y: rect.y + o.y }, corner);
  // Tall panels of phones become shorter instead.
  if (free(at) || (layout.rail && (panel === 'tools' || panel === 'orders'))) return at;
  const ways = [{ x: at.x, y: corner.y + corner.h + GAP - rect.y }, { x: corner.x + corner.w + GAP - rect.x, y: at.y }]
    .map((o) => clampOffset(rect, layout.width, o))
    .filter(free)
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
  return ways[0] ?? at;
}

/** Moves the panels of a fresh layout. Drawing, input and help only ever see the result. */
export function movePanels(layout: Layout, offsets: Offsets): Layout {
  for (const panel of PANELS) layout.offsets[panel] = settle(layout, panel, offsets[panel] ?? { x: 0, y: 0 });
  const { rail } = layout;
  const { tools, orders, note, pins } = layout.offsets;
  const corner = cornerOf(layout);
  const below = corner.y + corner.h + GAP;
  if (tools.x || tools.y) {
    layout.loose = true;
    for (const rect of [layout.tray, layout.sign, layout.trayPrev, layout.trayNext]) shift(rect, tools);
    if (rail) {
      for (const { rect } of [...rail.items, ...rail.heads]) rect.x += tools.x;
      if (overlap(rail.view, corner)) {
        const cut = below - rail.view.y;
        rail.view.y += cut;
        rail.view.h -= cut;
        rail.max += cut;
        layout.trayPrev.y += cut;
      }
      layout.slots = visibleSlots(rail);
    } else for (const { rect } of layout.slots) shift(rect, tools);
    // Names hang below the tools on small screens.
    if (!rail && layout.compact) layout.tray.h = Math.min(206, Math.max(layout.tray.h, 1000 - layout.tray.y));
  }
  const buttons = layout.orders.map((o) => o.rect);
  const { bubble } = layout;
  for (const rect of [bubble, ...buttons]) shift(rect, orders);
  if (rail && overlap(bubble, corner)) {
    const from = bubble.y;
    const k = (bubble.y + bubble.h - below) / bubble.h;
    for (const rect of [bubble, ...buttons]) Object.assign(rect, { y: below + (rect.y - from) * k, h: rect.h * k });
  }
  shift(layout.caption, note);
  for (const { rect } of layout.pins) shift(rect, pins);
  layout.handles = findHandles(layout);
  return layout;
}

/** A grip at the upper left corner of every panel. */
export function findHandles(layout: Omit<Layout, 'handles' | 'offsets'>): Handle[] {
  const r = layout.compact ? 42 : 26;
  const edge = -layout.width / 2 + r + 2;
  const rects = panelRects(layout);
  // Drawn from the top down, see the order in the view.
  const above: Record<Panel, readonly Panel[]> = { tools: [], pins: ['tools'], orders: ['tools', 'pins'], note: ['tools', 'pins', ...(layout.lit ? ['orders' as const] : [])] };
  return PANELS.map((panel) => {
    const { x, y } = rects[panel];
    // The tiles of the group leave no room for it, so it sits above them.
    const [dx, dy] = panel === 'pins' ? [r * 0.9, -r * 0.75] : panel === 'tools' ? [4, 0] : [r * 0.6, r * 0.5];
    const at = { x: Math.max(edge, x + dx), y: Math.max(r + 2, y + dy) };
    // The buttons in the corner stay on top, so a grip below them could never be reached again.
    const { counter, options } = layout;
    const bottom = counter.y + counter.h;
    const hidden = at.x + r > counter.x && at.x - r < options.x + options.w && at.y + r > counter.y && at.y - r < bottom;
    const p = { x: at.x, y: hidden ? bottom + r + 6 : at.y };
    const covered = above[panel].some((other) => {
      const o = rects[other];
      return p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h;
    });
    return { panel, ...p, r, covered };
  });
}

/** Which panels can be moved right now. While lamps hang around everything is at its usual place, so nothing covers switches or bib. */
export const movable = (phase: string, lit: boolean): readonly Panel[] => (phase === 'treat' && lit ? PANELS : []);

export function handleAt(layout: Layout, panels: readonly Panel[], x: number, y: number): Panel | null {
  const near = layout.handles
    .filter((h) => panels.includes(h.panel) && !h.covered)
    .map((h) => ({ panel: h.panel, d: Math.hypot(x - h.x, y - h.y), reach: h.r + HANDLE_SLACK }))
    .filter(({ d, reach }) => d <= reach)
    .sort((a, b) => a.d - b.d);
  return near[0]?.panel ?? null;
}

/** Boxes full of buttons have little background, so a tap close beside them counts as well. */
const RIM = 26;
/** The box whose background is here, between its buttons. `beside`: nothing else wants a tap near the box. */
export function boxAt(layout: Layout, x: number, y: number, beside: boolean): Panel | null {
  const { tray, sign, trayPrev, trayNext, slots, pins, orders, bubble, caption, rail } = layout;
  if (contains(cornerOf(layout), x, y) || [...slots, ...pins, ...orders].some((b) => contains(b.rect, x, y))) return null;
  if (!rail && [trayPrev, trayNext].some((r) => contains(r, x, y))) return null;
  if (contains(tray, x, y) || (!rail && contains(sign, x, y))) return 'tools';
  if (contains(bubble, x, y)) return 'orders';
  if (contains(caption, x, y)) return 'note';
  const near = (r: Rect): boolean => contains({ x: r.x - RIM, y: r.y - RIM, w: r.w + 2 * RIM, h: r.h + 2 * RIM }, x, y);
  // Between the small tools there is only a gap.
  if (pins.length > 1 && pins.some((p) => near(p.rect)) && (beside || inside(pins.map((p) => p.rect), x, y))) return 'pins';
  return beside && near(bubble) ? 'orders' : null;
}
const inside = (rects: readonly Rect[], x: number, y: number): boolean => x > Math.min(...rects.map((r) => r.x)) && x < Math.max(...rects.map((r) => r.x + r.w)) && y > Math.min(...rects.map((r) => r.y)) && y < Math.max(...rects.map((r) => r.y + r.h));
