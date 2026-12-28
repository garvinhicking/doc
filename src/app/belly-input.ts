import type { Belly } from '../core/belly';
import type { BellyLayout } from '../render/belly-layout';
import { contains } from '../render/layout';
import type { Aim } from './options';

export interface BellyInputHost {
  belly: Belly;
  /** The race has the screen now and then. */
  active(): boolean;
  layout(): BellyLayout;
  aim(fingerY: number): Aim;
  onRest(resting: boolean): void;
  onNote(): boolean;
  toScene(x: number, y: number): { x: number; y: number };
}

/** One finger works on the belly, a second one may press buttons. */
export function attachBellyInput(target: HTMLElement, host: BellyInputHost): void {
  const { belly } = host;
  let finger: { id: number; touch: boolean } | null = null;
  const point = (x: number, y: number, touch: boolean, down: boolean): void => {
    // Without a tool the finger itself does the work.
    const apart = touch && belly.state.tool.active !== null;
    const aim = apart ? host.aim(y) : { x: 0, y: 0 };
    const tip = { x: x + aim.x, y: y + aim.y };
    belly.dispatch({ type: 'pointer', ...tip, down: down && (belly.state.phase !== 'treat' || Math.min(tip.y, y) < host.layout().tray.y - 10), ...(apart && { finger: { x, y } }) });
  };
  target.addEventListener('pointerdown', (e) => {
    if (!host.active()) return;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const l = host.layout();
    const s = belly.state;
    const { help } = l;
    if (contains({ x: help.x - 4, y: help.y - 16, w: help.w + 8, h: help.h + 32 }, x, y)) return belly.dispatch({ type: 'help' });
    if (contains(l.caption, x, y) && host.onNote()) return;
    const touch = e.pointerType === 'touch';
    const slot = s.phase === 'treat' ? l.slots.find((entry) => contains(entry.rect, x, y)) : undefined;
    if (slot) {
      belly.dispatch(s.tool.active === slot.tool ? { type: 'returnTool' } : { type: 'takeTool', tool: slot.tool });
      if (finger || belly.state.tool.active === null) return;
    } else if (finger) return;
    finger = { id: e.pointerId, touch };
    target.setPointerCapture(e.pointerId);
    host.onRest(false);
    point(x, y, touch, !slot);
  });
  target.addEventListener('pointermove', (e) => {
    if (!host.active()) return;
    if (!finger) {
      if (e.pointerType !== 'mouse' || !belly.state.tool.active) return;
      const { x, y } = host.toScene(e.clientX, e.clientY);
      return point(x, y, false, false);
    }
    if (e.pointerId !== finger.id) return;
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const sample of batch.length ? batch : [e]) {
      const { x, y } = host.toScene(sample.clientX, sample.clientY);
      point(x, y, finger.touch, true);
    }
  });
  for (const type of ['pointerup', 'pointercancel'] as const) target.addEventListener(type, (e) => {
    if (e.pointerId !== finger?.id) return;
    const { touch } = finger;
    finger = null;
    host.onRest(touch);
    const { x, y } = belly.state.tool;
    belly.dispatch({ type: 'pointer', x, y, down: false });
  });
}
