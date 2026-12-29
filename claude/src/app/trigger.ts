import { gestureOf, verbOf } from '../render/gestures';
import { type Spot, type Surroundings, keepClear, triggerHome } from '../render/trigger-layout';

/** Professions with the same free places on the screen share where the button lies. */
export type Bench = 'dentist' | 'salon' | 'clinic';
/** Middle of the button as a share of the picture. */
type Places = Record<string, { x: number; y: number }>;
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'wackelzahn.trigger';

export function loadPlaces(store: () => Store): Places {
  const places: Places = {};
  try {
    const raw = JSON.parse(store().getItem(KEY) ?? '{}') as Record<string, { x?: unknown; y?: unknown } | null> | null;
    for (const [bench, at] of Object.entries(raw ?? {})) if (Number.isFinite(at?.x) && Number.isFinite(at?.y)) places[bench] = { x: at!.x as number, y: at!.y as number };
  } catch {
    // It lies where it belongs.
  }
  return places;
}
export function savePlaces(store: () => Store, places: Places): void {
  try { store().setItem(KEY, JSON.stringify(places)); } catch { /* Lasts until the page is closed. */ }
}

/** Decides whether a tool that is in place also works. */
export class Trigger {
  /** Aim first, then press; otherwise every touch works at once. */
  on = false;
  held = false;
  /** The input that has the tool; called when the button goes down or up. */
  onPress: (() => void) | null = null;

  /** A touch wants to work here. */
  allows(touch: boolean): boolean { return !touch || !this.on || this.held; }
  /** Works without any finger on the picture. */
  get alone(): boolean { return this.on && this.held; }

  press(held: boolean): void {
    if (this.held === held) return;
    this.held = held;
    this.onPress?.();
  }
}

export interface Screen {
  scale: number;
  width: number;
  offsetX: number;
  offsetY: number;
}
/** What is on the screen right now. */
export interface Stand {
  /** The tool that could be set off, or null if there is none. */
  tool: string | null;
  bench: Bench;
  layout: Surroundings;
  screen: Screen;
}

const SLIP_PIXELS = 10;
const DOUBLE_TAP_MS = 450;

/** The button with its grip, on top of the picture. */
export class TriggerButton {
  private readonly box = document.getElementById('trigger')!;
  private readonly fire = this.box.querySelector<HTMLButtonElement>('.fire')!;
  private readonly grip = this.box.querySelector<HTMLButtonElement>('.grip')!;
  private readonly word = this.fire.querySelector('b')!;
  private readonly places: Places;
  private stand: Stand | null = null;
  private drag: { id: number; x: number; y: number; from: Spot; at: Spot; moved: boolean } | null = null;
  private tapped = -DOUBLE_TAP_MS;
  private shown = '';
  /** A mouse points well enough without it. */
  private touching = matchMedia('(any-pointer: coarse)').matches;

  constructor(private readonly trigger: Trigger, private readonly store: () => Store, sound: { press(stab: boolean): void; drop(): void }) {
    this.places = loadPlaces(store);
    const { fire, grip } = this;
    window.addEventListener('pointerdown', (e) => { this.touching = e.pointerType === 'touch' || this.box.contains(e.target as Node); }, { capture: true });
    fire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (trigger.held || !this.stand?.tool) return;
      fire.setPointerCapture(e.pointerId);
      fire.dataset.finger = String(e.pointerId);
      this.box.classList.add('known');
      sound.press(gestureOf(this.stand.tool) === 'stab');
      this.hold(true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) fire.addEventListener(type, (e) => { if (fire.dataset.finger === String(e.pointerId)) this.hold(false); });
    grip.addEventListener('pointerdown', (e) => {
      const from = this.spot();
      if (this.drag || !from) return;
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from, at: from, moved: false };
    });
    grip.addEventListener('pointermove', (e) => {
      const { drag, stand } = this;
      if (drag?.id !== e.pointerId || !stand) return;
      const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
      drag.moved ||= Math.hypot(dx, dy) > SLIP_PIXELS;
      if (drag.moved) drag.at = keepClear(stand.layout, { ...drag.from, x: drag.from.x + dx / stand.screen.scale, y: drag.from.y + dy / stand.screen.scale });
      this.place();
    });
    for (const type of ['pointerup', 'pointercancel'] as const) grip.addEventListener(type, (e) => {
      const { drag, stand } = this;
      if (drag?.id !== e.pointerId || !stand) return;
      this.drag = null;
      if (type === 'pointerup') {
        if (drag.moved) this.places[this.key(stand)] = { x: drag.at.x / stand.layout.width + 0.5, y: drag.at.y / 1000 };
        else if (e.timeStamp - this.tapped < DOUBLE_TAP_MS) delete this.places[this.key(stand)];
        else { this.tapped = e.timeStamp; return; }
        savePlaces(this.store, this.places);
        sound.drop();
      }
      this.place();
    });
  }

  private key({ bench, layout }: Stand): string { return `${layout.compact ? 'phone' : 'tablet'}-${bench}`; }

  private hold(held: boolean): void {
    if (!held) delete this.fire.dataset.finger;
    this.box.classList.toggle('held', held);
    this.trigger.press(held);
  }

  /** Where the button is, in scene units. */
  private spot(): Spot | null {
    const { stand } = this;
    if (!stand) return null;
    if (this.drag) return this.drag.at;
    const home = triggerHome(stand.layout);
    const own = this.places[this.key(stand)];
    return own ? keepClear(stand.layout, { x: (own.x - 0.5) * stand.layout.width, y: own.y * 1000, size: home.size }) : home;
  }

  private place(): void {
    const at = this.spot();
    if (!at || !this.stand) return;
    const { screen: s } = this.stand;
    const size = at.size * s.scale;
    // The grip points to the middle of the screen, where there is room for it.
    this.box.classList.toggle('right', at.x > 0);
    const look = [s.offsetX + (at.x + s.width / 2) * s.scale - size / 2, s.offsetY + at.y * s.scale - size / 2, size].map((v) => `${v.toFixed(1)}px`);
    if (look.join() === this.shown) return;
    this.shown = look.join();
    Object.assign(this.box.style, { left: look[0], top: look[1], width: look[2], height: look[2], fontSize: `${(size * 0.21).toFixed(1)}px` });
  }

  /** Once per frame. */
  update(stand: Stand | null): void {
    const visible = this.trigger.on && this.touching && Boolean(stand?.tool);
    if (this.box.hidden === visible) this.box.hidden = !visible;
    if (!visible) {
      this.drag = null;
      if (this.trigger.held) this.hold(false);
      return;
    }
    // Another tool wants a press of its own.
    if (this.trigger.held && this.stand?.tool !== stand!.tool) this.hold(false);
    this.stand = stand;
    const word = verbOf(stand!.tool!);
    if (this.word.textContent !== word) this.word.textContent = word;
    this.place();
  }
}
