import type { LampModel } from '../core/practice';

export interface SwitchDrag {
  /** Movement since the finger went down, in scene units. */
  dx: number;
  dy: number;
}

export const PULL_LIMIT = 70;
const SLIDE_WIDTH = 78;
const TURN = 34;

/** Level of a dimmer while it is being dragged. */
export function dimLevel(startLevel: number, drag: SwitchDrag): number {
  return Math.min(1, Math.max(0, startLevel + drag.dx / SLIDE_WIDTH));
}

/** Whether releasing the switch toggles the lamp. Every model also accepts a plain tap. */
export function togglesOnRelease(model: LampModel, drag: SwitchDrag): boolean {
  const distance = Math.hypot(drag.dx, drag.dy);
  if (distance < 14) return true;
  if (model === 'cord') return drag.dy > 30;
  if (model === 'knob') return distance > TURN;
  // Little fingers slip: flip switches and buttons still work after a small slide.
  return model !== 'dimmer' && distance < 60;
}
