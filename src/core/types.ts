/**
 * Shared immutable geometry and lifecycle types for the headless game core.
 * All spatial logic operates inside the fixed 1920x1080 virtual coordinate space.
 */

export const WORLD_WIDTH = 1920;
export const WORLD_HEIGHT = 1080;

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ViewportMetrics {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  /** Uniform scale applied to fit the 1920x1080 world into the viewport. */
  readonly scale: number;
  /** Top-left offset of the scaled world in viewport pixels. */
  readonly offsetX: number;
  readonly offsetY: number;
}

export type GamePhase =
  | 'setup'
  | 'handoff'
  | 'playing'
  | 'victory'
  | 'gallery';

export type PointerPhase = 'down' | 'move' | 'up' | 'cancel';

export interface PointerSample {
  readonly pointerId: number;
  readonly phase: PointerPhase;
  readonly x: number;
  readonly y: number;
  /** Monotonic timestamp in milliseconds. */
  readonly timestampMs: number;
  readonly pressure?: number;
}

export interface PointerState {
  readonly active: boolean;
  readonly pointerId: number | null;
  readonly position: Vec2;
  readonly startPosition: Vec2;
  readonly lastDelta: Vec2;
  readonly isDragging: boolean;
  /** Accumulated path length since pointerdown in virtual world pixels. */
  readonly strokeDistance: number;
  /** Instantaneous pointer speed in virtual world pixels per second. */
  readonly speedPxPerSec: number;
  readonly lastTimestampMs: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function distanceBetween(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function pointInRect(point: Vec2, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}
