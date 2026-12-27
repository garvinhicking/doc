import type { Game } from '../core/game';
import { LAMP_RADIUS, type Layout, contains } from '../render/layout';

/** Moves the tool tip above the finger so the tooth stays visible. */
const TOUCH_LIFT = 70;
const TAP_DISTANCE = 14;

type Gesture =
  | { kind: 'lamp'; lamp: number; startX: number; startY: number; offsetX: number; offsetY: number; moved: boolean; byBeam: boolean }
  | { kind: 'tool'; lift: number };

export interface InputHost {
  game: Game;
  layout(): Layout;
  /** The hand moves aside once a finger lets go. */
  onRest(resting: boolean): void;
  /** Client pixels to scene coordinates with the origin at the top centre. */
  toScene(x: number, y: number): { x: number; y: number };
}

/** Translates pointer events into game commands. One finger is active at a time. */
export function attachInput(target: HTMLElement, host: InputHost): void {
  const { game } = host;
  let pointer: number | null = null;
  let gesture: Gesture | null = null;

  const down = (e: PointerEvent): void => {
    // A resting thumb must not block the game; a second finger may always press buttons.
    const busy = pointer !== null && gesture !== null;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const layout = host.layout();
    const s = game.state;
    if (busy) {
      const extra = s.phase === 'treat' ? layout.orders.find((entry) => contains(entry.rect, x, y)) : undefined;
      if (extra) game.dispatch({ type: 'order', order: extra.order });
      const swap = layout.slots.find((entry) => contains(entry.rect, x, y));
      if (swap) {
        const { tip, lift: held, down: pressed } = structuredClone(s.tool);
        game.dispatch(s.tool.active === swap.tool ? { type: 'returnTool' } : { type: 'takeTool', tool: swap.tool });
        game.dispatch({ type: 'pointer', ...tip, lift: held, down: pressed });
      } else if (contains(layout.help, x, y)) game.dispatch({ type: 'help' });
      return;
    }
    pointer = e.pointerId;
    target.setPointerCapture(e.pointerId);
    gesture = null;
    host.onRest(false);

    if (s.phase === 'party') {
      if (contains(layout.next, x, y)) game.dispatch({ type: 'nextPatient' });
      return;
    }
    if (contains(layout.help, x, y)) return game.dispatch({ type: 'help' });
    const lift = e.pointerType === 'touch' ? TOUCH_LIFT : 0;
    const slot = layout.slots.find((entry) => contains(entry.rect, x, y));
    if (slot) {
      if (s.tool.active === slot.tool) return game.dispatch({ type: 'returnTool' });
      game.dispatch({ type: 'takeTool', tool: slot.tool });
      game.dispatch({ type: 'pointer', x, y: y - lift, down: false });
      if (s.tool.active === slot.tool) gesture = { kind: 'tool', lift };
      return;
    }
    if (s.phase === 'treat') {
      const order = layout.orders.find((entry) => contains(entry.rect, x, y));
      if (order) return game.dispatch({ type: 'order', order: order.order });
    }
    const lampAt = layout.lamps.findIndex((l) => Math.hypot(x - l.x, y - l.y) < LAMP_RADIUS);
    const beamAt = s.phase === 'lights' ? s.lamps.findIndex((l) => l.on && !l.aligned && Math.hypot(x - l.aim.x, y - l.aim.y) < 125) : -1;
    const lamp = lampAt >= 0 ? lampAt : beamAt;
    if (lamp >= 0) {
      const aim = s.lamps[lamp]!.aim;
      gesture = { kind: 'lamp', lamp, startX: x, startY: y, offsetX: lampAt < 0 ? aim.x - x : 0, offsetY: lampAt < 0 ? aim.y - y : 0, moved: false, byBeam: lampAt < 0 };
      return;
    }
    if (s.tool.active) {
      gesture = { kind: 'tool', lift };
      game.dispatch({ type: 'pointer', x, y: y - lift, lift, down: true });
    }
  };

  const move = (e: PointerEvent): void => {
    if (e.pointerId !== pointer) {
      // A hovering mouse carries the tool without using it.
      if (pointer === null && e.pointerType === 'mouse' && game.state.tool.active) {
        game.dispatch({ type: 'pointer', ...host.toScene(e.clientX, e.clientY), down: false });
      }
      return;
    }
    if (!gesture) return;
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const point of batch.length ? batch : [e]) {
      const { x, y } = host.toScene(point.clientX, point.clientY);
      if (gesture.kind === 'tool') {
        const overTray = y > host.layout().tray.y;
        game.dispatch({ type: 'pointer', x, y: y - gesture.lift, lift: gesture.lift, down: !overTray });
      } else {
        const [dx, dy] = [x - gesture.startX, y - gesture.startY];
        gesture.moved ||= Math.hypot(dx, dy) > TAP_DISTANCE;
        // The light spot sits right under the finger.
        if (gesture.moved && !game.state.lamps[gesture.lamp]!.aligned) {
          game.dispatch({ type: 'aimLamp', lamp: gesture.lamp, x: clamp(x + gesture.offsetX, 700), y: Math.min(900, Math.max(60, y + gesture.offsetY)) });
        }
      }
    }
  };

  const up = (e: PointerEvent): void => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    host.onRest(e.pointerType === 'touch');
    if (gesture?.kind === 'lamp') {
      if (gesture.moved) game.dispatch({ type: 'releaseLamp', lamp: gesture.lamp });
      else if (!gesture.byBeam && e.type === 'pointerup') game.dispatch({ type: 'toggleLamp', lamp: gesture.lamp });
    } else if (gesture?.kind === 'tool') {
      game.dispatch({ type: 'pointer', ...game.state.tool.tip, down: false });
    }
    gesture = null;
  };

  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', up);
}

const clamp = (v: number, limit: number): number => Math.min(limit, Math.max(-limit, v));
