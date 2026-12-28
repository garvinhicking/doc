import type { Salon } from '../core/salon';
import type { SalonTool } from '../core/salon-content';
import { contains } from '../render/layout';
import { type SalonLayout, choiceCells, choicePanel } from '../render/salon-layout';
import type { Aim } from './options';
import type { Trigger } from './trigger';

export interface SalonInputHost {
  salon: Salon;
  layout(): SalonLayout;
  /** Where the tip is, seen from a finger at this height of the screen. */
  aim(fingerY: number): Aim;
  trigger: Trigger;
  onRest(resting: boolean): void;
  /** The note was tapped; returns whether it can be read aloud. */
  onNote(): boolean;
  onNext(): void;
  onQuit(): void;
  /** Client pixels to scene coordinates with the origin at the top centre. */
  toScene(x: number, y: number): { x: number; y: number };
}

/** So long the finger may rest on a button beside the head before it means the work. */
const WORK_MS = 180;
const SLIP = 40;

/** Translates pointer events into commands for the salon. One finger works, a second one may press buttons. */
export function attachSalonInput(target: HTMLElement, host: SalonInputHost): { tick(now: number): void } {
  const { salon, trigger } = host;
  let finger: { id: number; touch: boolean; x: number; y: number; /** Still undecided: a tap on a button, or work beside it. */ tap: { x: number; y: number; at: number } | null } | null = null;

  const tipOf = (x: number, y: number, touch: boolean): { x: number; y: number } => {
    const aim = touch ? host.aim(y) : { x: 0, y: 0 };
    return { x: x + aim.x, y: y + aim.y };
  };
  const onPanel = (x: number, y: number): boolean => {
    const l = host.layout();
    const panel = choicePanel(l, salon.state.tool.active);
    return y > l.tray.y || [l.wishes, l.finish, l.caption, l.help, l.counter, ...l.views.map((v) => v.rect), ...(panel ? [panel] : [])].some((r) => contains(r, x, y));
  };
  const point = (x: number, y: number, touch: boolean, pressed: boolean): void => {
    const tip = tipOf(x, y, touch);
    // Whoever drags a tool over the shelf is not cutting anything there.
    const limit = host.layout().tray.y - 20;
    salon.dispatch({ type: 'pointer', ...tip, down: pressed && trigger.allows(touch) && Math.min(tip.y, y) < limit, aside: tip.y >= limit, ...(touch && !trigger.on && { finger: { x, y } }) });
  };
  /** Without a finger on the head the tool stays where it was aimed. */
  const leave = (): void => {
    const { x, y } = salon.state.tool;
    salon.dispatch({ type: 'pointer', x, y, down: trigger.alone && y < host.layout().tray.y - 20 });
  };
  trigger.onPress = () => {
    if (finger && !finger.tap) point(finger.x, finger.y, finger.touch, true);
    else if (!finger) leave();
  };
  const swap = (tool: SalonTool): void => salon.dispatch(salon.state.tool.active === tool ? { type: 'returnTool' } : { type: 'takeTool', tool });

  /** Presses the button at this place; returns whether there was one. */
  const press = (x: number, y: number): boolean => {
    const l = host.layout();
    const { active } = salon.state.tool;
    const slot = l.slots.find((s) => contains(s.rect, x, y));
    const choice = choiceCells(l, active).findIndex((r) => contains(r, x, y));
    const view = l.views.find((v) => contains(v.rect, x, y));
    const { help } = l;
    if (contains({ x: help.x - 4, y: help.y - 16, w: help.w + 8, h: help.h + 32 }, x, y)) salon.dispatch({ type: 'help' });
    else if (contains(l.trayPrev, x, y)) salon.dispatch({ type: 'turnTray', direction: -1 });
    else if (contains(l.trayNext, x, y)) salon.dispatch({ type: 'turnTray', direction: 1 });
    else if (slot) swap(slot.tool);
    else if (choice >= 0) salon.dispatch({ type: 'choose', choice });
    else if (view) salon.dispatch({ type: 'look', view: view.view });
    else if (contains(l.finish, x, y)) salon.dispatch({ type: 'finish' });
    else if (contains(l.caption, x, y)) return host.onNote();
    else return false;
    return true;
  };

  const down = (e: PointerEvent): void => {
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const s = salon.state;
    const l = host.layout();
    if (finger) {
      if (s.phase === 'style' && !s.announcing) press(x, y);
      return;
    }
    if (s.announcing) return salon.dispatch({ type: 'beginTurn' });
    if (s.phase === 'party') {
      if (s.time < s.partyAt + 1.6) return;
      if (contains(l.next, x, y)) host.onNext();
      else if (contains(l.quit, x, y)) host.onQuit();
      else if (contains(l.caption, x, y)) host.onNote();
      return;
    }
    if (s.phase !== 'style') return;
    const touch = e.pointerType === 'touch';
    const hold = (tap: boolean): void => {
      finger = { id: e.pointerId, touch, x, y, tap: tap ? { x, y, at: e.timeStamp } : null };
      target.setPointerCapture(e.pointerId);
      host.onRest(false);
    };
    const slot = l.slots.find((entry) => contains(entry.rect, x, y));
    if (slot) {
      // Taking a tool and moving on to the head is one movement.
      swap(slot.tool);
      if (salon.state.tool.active === null) return;
      hold(false);
      return point(x, y, touch, false);
    }
    // With a chosen hand offset the tip may be on the head while the finger lies on a panel.
    const tip = tipOf(x, y, touch);
    const working = touch && !host.aim(y).near && s.tool.active !== null && onPanel(x, y) && !onPanel(tip.x, tip.y) && Math.abs(tip.x) < 340;
    if (!working) {
      if (press(x, y) || onPanel(x, y)) return;
    }
    if (!s.tool.active) return;
    hold(working);
    // Whoever comes down somewhere else with the button held begins afresh there.
    if (trigger.alone) point(x, y, touch, false);
    point(x, y, touch, !working);
  };

  const move = (e: PointerEvent): void => {
    if (!finger) {
      // A hovering mouse carries the tool without using it.
      if (e.pointerType !== 'mouse' || !salon.state.tool.active) return;
      const { x, y } = host.toScene(e.clientX, e.clientY);
      return point(x, y, false, false);
    }
    if (e.pointerId !== finger.id) return;
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const sample of batch.length ? batch : [e]) {
      const { x, y } = host.toScene(sample.clientX, sample.clientY);
      Object.assign(finger, { x, y });
      if (finger.tap) {
        if (Math.hypot(x - finger.tap.x, y - finger.tap.y) < SLIP) continue;
        finger.tap = null;
      }
      point(x, y, finger.touch, true);
    }
  };

  const up = (e: PointerEvent): void => {
    if (e.pointerId !== finger?.id) return;
    const { tap, touch } = finger;
    finger = null;
    host.onRest(touch);
    leave();
    if (tap && e.type === 'pointerup') press(tap.x, tap.y);
  };

  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
  return {
    tick: (now) => {
      if (!finger?.tap || now - finger.tap.at < WORK_MS) return;
      finger.tap = null;
      point(finger.x, finger.y, finger.touch, true);
    },
  };
}
