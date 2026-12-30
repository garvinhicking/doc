import { AIM_FAR, type Race } from '../core/race';
import { contains } from '../render/layout';
import type { RaceLayout } from '../render/race-layout';

export interface RaceInputHost {
  race: Race;
  signal: AbortSignal;
  /** Something else may have the screen. */
  active(): boolean;
  layout(): RaceLayout;
  /** Scene units a finger goes for one unit across with `simple`. */
  reach(): number;
  onHelp(): void;
  onNote(): boolean;
  onQuit(): void;
  onAgain(): void;
  toScene(x: number, y: number): { x: number; y: number };
}

/** So far a finger has to go for full steering, in scene units. */
export const FULL_LOCK = 170;
const KEYS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** One finger steers from wherever it lands, others hold the pedals. Keys: arrows, G, B and space. */
export function attachRaceInput(target: HTMLElement, host: RaceInputHost): void {
  const { race, signal } = host;
  /** `from` is where the light was when the finger came down. */
  let wheel: { id: number; x: number; y: number; from: { x: number; y: number } } | null = null;
  const pedals = new Map<number, 'gas' | 'brake'>();
  const held = new Set<string>();
  const steerByKeys = (): void => {
    let [x, y] = [0, 0];
    for (const key of held) { x += KEYS[key]![0]; y += KEYS[key]![1]; }
    race.dispatch({ type: 'steer', x, y });
  };
  const letGo = (id: number): void => {
    const pedal = pedals.get(id);
    pedals.delete(id);
    if (pedal && ![...pedals.values()].includes(pedal)) race.dispatch({ type: 'pedal', pedal, down: false });
    if (wheel?.id === id) {
      wheel = null;
      race.dispatch({ type: 'aim', to: null });
      race.dispatch({ type: 'steer', x: 0, y: 0 });
    }
  };
  target.addEventListener('pointerdown', (e) => {
    if (!host.active()) return;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    const l = host.layout();
    const { phase, since, time } = race.state;
    if (phase === 'call') return race.dispatch({ type: 'beginTurn' });
    if (contains(l.caption, x, y) && host.onNote()) return;
    if (phase === 'party') {
      if (time < since + 1.2) return;
      if (contains(l.next, x, y)) host.onAgain();
      else if (contains(l.quit, x, y)) host.onQuit();
      return;
    }
    if (contains(l.help, x, y)) return host.onHelp();
    if (contains(l.snare, x, y)) return race.dispatch({ type: 'snare' });
    const pedal = contains(l.gas, x, y) ? 'gas' : contains(l.brake, x, y) ? 'brake' : null;
    target.setPointerCapture(e.pointerId);
    if (pedal) {
      pedals.set(e.pointerId, pedal);
      race.dispatch({ type: 'pedal', pedal, down: true });
    } else if (!wheel) {
      const { run } = race.state;
      wheel = { id: e.pointerId, x, y, from: { x: run.x, y: run.y } };
      race.dispatch({ type: 'aim', to: wheel.from });
    }
  });
  target.addEventListener('pointermove', (e) => {
    if (wheel?.id !== e.pointerId) return;
    const { x, y } = host.toScene(e.clientX, e.clientY);
    let [dx, dy] = [(x - wheel.x) / FULL_LOCK, (y - wheel.y) / FULL_LOCK];
    if (race.state.level === 'simple') {
      const { aim, run } = race.state;
      // Another run has begun since the finger came down.
      if (!aim) Object.assign(wheel, { x, y, from: { x: run.x, y: run.y } });
      const reach = host.reach();
      const to = { x: wheel.from.x + (x - wheel.x) / reach, y: wheel.from.y + (y - wheel.y) / reach };
      const over = Math.hypot(to.x, to.y) / AIM_FAR;
      if (over > 1) {
        // At the wall the finger takes its start along, so turning back works at once.
        wheel.x += (to.x - to.x / over) * reach;
        wheel.y += (to.y - to.y / over) * reach;
      }
      return race.dispatch({ type: 'aim', to });
    }
    const far = Math.hypot(dx, dy);
    if (far > 1) {
      // The middle follows, so turning back works at once.
      wheel.x = x - (dx / far) * FULL_LOCK;
      wheel.y = y - (dy / far) * FULL_LOCK;
      [dx, dy] = [dx / far, dy / far];
    }
    race.dispatch({ type: 'steer', x: dx, y: dy });
  });
  for (const type of ['pointerup', 'pointercancel'] as const) target.addEventListener(type, (e) => letGo(e.pointerId));
  window.addEventListener('keydown', (e) => {
    if (!host.active()) return;
    if (e.key in KEYS) {
      held.add(e.key);
      steerByKeys();
    } else if (e.key === ' ' && !e.repeat) race.dispatch({ type: 'snare' });
    else if (e.key === 'g' || e.key === 'b') race.dispatch({ type: 'pedal', pedal: e.key === 'g' ? 'gas' : 'brake', down: true });
  }, { signal });
  window.addEventListener('keyup', (e) => {
    if (held.delete(e.key)) steerByKeys();
    if (e.key === 'g' || e.key === 'b') race.dispatch({ type: 'pedal', pedal: e.key === 'g' ? 'gas' : 'brake', down: false });
  }, { signal });
  // Nobody drives on with a key that was let go elsewhere.
  window.addEventListener('blur', () => {
    held.clear();
    steerByKeys();
    for (const pedal of ['gas', 'brake'] as const) race.dispatch({ type: 'pedal', pedal, down: false });
  }, { signal });
}
