import { TRAYS, type ToolId } from '../core/content';
import type { Rect } from './layout';

/** On phones all trays hang below each other on a shelf at the right edge, which scrolls up and down. */
export interface Rail {
  /** Part of the screen that shows the shelf. */
  view: Rect;
  /** Places on the shelf; `y` counts from its top. */
  items: { tool: ToolId; tray: number; rect: Rect }[];
  heads: { tray: number; rect: Rect }[];
  max: number;
  scroll: number;
}

const HEAD = 62;
const CELL = 188;
/** Less of a tool than this cannot be hit. */
const LEAST = 100;

/** `laid` are the only tools on it, without names of trays. */
export function createRail(view: Rect, laid?: readonly ToolId[]): Rail {
  if (laid) {
    const h = laid.length ? laid.length * CELL + 12 : 0;
    const low = { ...view, y: view.y + (view.h - h) / 2, h };
    return { view: low, heads: [], max: 0, scroll: 0, items: laid.map((tool, i) => ({ tool, tray: 0, rect: { x: view.x + 8, y: 8 + i * CELL, w: view.w - 26, h: CELL - 4 } })) };
  }
  const items: Rail['items'] = [];
  const heads: Rail['heads'] = [];
  let y = 8;
  TRAYS.forEach((tools, tray) => {
    heads.push({ tray, rect: { x: view.x + 10, y, w: view.w - 30, h: HEAD } });
    y += HEAD;
    tools.forEach((tool, i) => items.push({ tool, tray, rect: { x: view.x + 8, y: y + i * CELL, w: view.w - 26, h: CELL - 4 } }));
    y += tools.length * CELL + 10;
  });
  return { view, items, heads, max: Math.max(0, y - view.h), scroll: 0 };
}

/** Tools that can be reached right now, cut off at the edges of the shelf. */
export function visibleSlots(rail: Rail): { tool: ToolId; rect: Rect }[] {
  const { view, scroll } = rail;
  return rail.items.flatMap(({ tool, rect }) => {
    const top = Math.max(view.y, view.y + rect.y - scroll);
    const bottom = Math.min(view.y + view.h, view.y + rect.y - scroll + rect.h);
    return bottom - top >= LEAST ? [{ tool, rect: { ...rect, y: top, h: bottom - top } }] : [];
  });
}

/** The tray that fills most of the view. */
export function trayAt(rail: Rail): number {
  if (rail.scroll >= rail.max - 2) return rail.heads.length - 1;
  return rail.heads.findLastIndex((head) => head.rect.y <= rail.scroll + rail.view.h * 0.35);
}

/** Position of the shelf: follows the finger, glides on, or drives to a tray. Survives new layouts. */
export class RailScroll {
  position = 0;
  /** The child moved the shelf, so the game follows it and not the other way round. */
  byHand = false;
  private speed = 0;
  private target: number | null = null;
  private held = false;

  /** Stops the shelf; returns whether it was moving. */
  grab(): boolean {
    const moving = Math.abs(this.speed) > 250 || (this.target !== null && Math.abs(this.target - this.position) > 60);
    Object.assign(this, { held: true, speed: 0, target: null });
    return moving;
  }

  drag(distance: number, seconds: number): void {
    this.byHand = true;
    this.position += distance;
    const now = distance / Math.max(0.004, seconds);
    this.speed += (now - this.speed) * 0.5;
  }

  release(): void {
    this.held = false;
  }

  /** The finger wanted a tool after all, so the shelf goes back to where it was. */
  undo(position: number): void {
    this.held = false;
    this.speed = 0;
    this.position = position;
  }

  /** For mouse wheels. */
  push(distance: number): void {
    this.byHand = true;
    this.target = null;
    this.position += distance;
  }

  /** Drives to a tray, and on until `tool` is in view. A finger on the shelf wins. */
  follow(rail: Rail, tray: number, tool?: ToolId): void {
    if (this.held) return;
    this.byHand = false;
    this.speed = 0;
    const item = rail.items.find((i) => i.tray === tray && i.tool === tool);
    this.target = Math.min(rail.max, Math.max(rail.heads[tray]!.rect.y - 8, item ? item.rect.y + item.rect.h + 12 - rail.view.h : 0));
  }

  update(rail: Rail, dt: number): void {
    if (this.held) this.speed *= Math.exp(-dt * 18);
    else if (this.target !== null) {
      this.target = Math.min(rail.max, this.target);
      this.position += (this.target - this.position) * (1 - Math.exp(-dt * 10));
      if (Math.abs(this.target - this.position) < 1) this.target = null;
    } else {
      this.position += this.speed * dt;
      this.speed *= Math.exp(-dt * 3.2);
    }
    const inside = Math.min(rail.max, Math.max(0, this.position));
    if (inside !== this.position) Object.assign(this, { position: inside, speed: 0 });
    rail.scroll = inside;
  }
}
