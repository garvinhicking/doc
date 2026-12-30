import { type Clinic, PARTY_SECONDS, ZONE_SLACK } from '../core/clinic';
import type { ClinicLayout } from '../render/clinic-layout';
import { type Rect, contains } from '../render/layout';
import type { Aim } from './options';
import type { Trigger } from './trigger';

export interface ClinicInputHost {
  clinic: Clinic;
  /** Another part of the visit may have the screen. */
  active(): boolean;
  layout(): ClinicLayout;
  slots(): readonly { tool: string; rect: Rect }[];
  aim(fingerY: number): Aim;
  trigger: Trigger;
  onRest(resting: boolean): void;
  onNote(): boolean;
  /** The button after the party. */
  onNext(): void;
  toScene(x: number, y: number): { x: number; y: number };
}

/** One finger works on the patient, a second one may press buttons. */
export function attachClinicInput(target: HTMLElement, host: ClinicInputHost): void {
  const { clinic, trigger } = host;
  let finger: { id: number; touch: boolean; x: number; y: number } | null = null;
  /** Lies still while a later one steers, and goes on when that is gone. */
  let resting: { id: number; touch: boolean; x: number; y: number } | null = null;
  const point = (x: number, y: number, touch: boolean, down: boolean): void => {
    // The finger itself does the work without a tool, or if the step needs none.
    const c = clinic.current;
    const bare = !clinic.state.tool.active || (c !== null && clinic.moveOf(c)?.tool === null);
    const aim = touch && !bare ? host.aim(y) : { x: 0, y: 0 };
    const tip = { x: x + aim.x, y: y + aim.y };
    // Tip or finger, one of them has to be clear of the shelf. Without a distance both are the same.
    const work = Math.min(tip.y, y) < host.layout().tray.y - 10;
    clinic.dispatch({ type: 'pointer', ...tip, down: down && work && trigger.allows(touch && !bare), ...(touch && !bare && !trigger.on && { finger: { x, y } }) });
  };
  /** Without a finger on the patient the tool stays where it was aimed. */
  const leave = (): void => {
    const { x, y, active } = clinic.state.tool;
    const c = clinic.current;
    clinic.dispatch({ type: 'pointer', x, y, down: trigger.alone && active !== null && c !== null && clinic.moveOf(c)?.tool !== null && y < host.layout().tray.y - 10 });
  };
  trigger.onPress = () => {
    if (!host.active()) return;
    if (finger) point(finger.x, finger.y, finger.touch, true);
    else leave();
  };
  target.addEventListener('pointerdown', (e) => {
    if (!host.active()) return;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const l = host.layout();
    const s = clinic.state;
    if (s.phase === 'call') return clinic.dispatch({ type: 'beginTurn' });
    const { help } = l;
    if (contains({ x: help.x - 4, y: help.y - 16, w: help.w + 8, h: help.h + 32 }, x, y)) return clinic.dispatch({ type: 'help' });
    if (contains(l.caption, x, y) && host.onNote()) return;
    if (s.phase === 'party') { if (contains(l.next, x, y) && s.time - s.since > PARTY_SECONDS) host.onNext(); return; }
    if (s.phase === 'over') {
      const near = s.cases.filter((c) => !c.solved).map((c) => { const { at, r } = clinic.plan.zones[c.zone]!; return { zone: c.zone, d: Math.hypot(at.x - x, at.y - y) / (r + ZONE_SLACK) }; }).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 1) clinic.dispatch({ type: 'enter', zone: near.zone });
      return;
    }
    if (s.phase !== 'near') return;
    if (contains(l.back, x, y)) return clinic.dispatch({ type: 'leave' });
    const touch = e.pointerType === 'touch';
    const slot = host.slots().find((entry) => contains(entry.rect, x, y));
    if (slot) {
      clinic.dispatch(s.tool.active === slot.tool ? { type: 'returnTool' } : { type: 'takeTool', tool: slot.tool });
      if (finger || clinic.state.tool.active === null) return;
    } else if (finger) {
      // Where every place counts a resting thumb must not steer: the latest finger does.
      const way = clinic.current && clinic.moveOf(clinic.current)?.way;
      if (way !== 'surf' && way !== 'dig' && way !== 'balance') return;
      // What hangs at a finger stays there.
      if (way === 'dig' && clinic.current!.target >= 0) return;
      point(finger.x, finger.y, finger.touch, false);
      resting = finger;
    }
    finger = { id: e.pointerId, touch, x, y };
    target.setPointerCapture(e.pointerId);
    host.onRest(false);
    // Whoever comes down somewhere else with the button held begins afresh there.
    if (trigger.alone) point(x, y, touch, false);
    point(x, y, touch, !slot);
  });
  target.addEventListener('pointermove', (e) => {
    if (!host.active()) return;
    if (!finger) {
      if (e.pointerType !== 'mouse' || !clinic.state.tool.active) return;
      const { x, y } = host.toScene(e.clientX, e.clientY);
      return point(x, y, false, false);
    }
    if (e.pointerId !== finger.id) return;
    const batch = e.getCoalescedEvents?.() ?? [];
    for (const sample of batch.length ? batch : [e]) {
      const { x, y } = host.toScene(sample.clientX, sample.clientY);
      Object.assign(finger, { x, y });
      point(x, y, finger.touch, true);
    }
  });
  for (const type of ['pointerup', 'pointercancel'] as const) target.addEventListener(type, (e) => {
    if (e.pointerId === resting?.id) resting = null;
    if (e.pointerId !== finger?.id) return;
    const { touch } = finger;
    if (resting) {
      point(finger.x, finger.y, touch, false);
      finger = resting;
      resting = null;
      return point(finger.x, finger.y, finger.touch, true);
    }
    finger = null;
    host.onRest(touch);
    leave();
  });
}
