import { type Offsets, PANELS } from '../render/panels';

const KEY = 'wackelzahn.panels';
/** Phones have a shelf instead of a tray, so their panels are moved apart from those of tablets. */
export type Device = 'phone' | 'tablet';
export type Arrangement = Record<Device, Offsets>;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Where the panels were put on this device; anything unreadable is ignored. */
export function loadArrangement(store: () => Store): Arrangement {
  const all: Arrangement = { phone: {}, tablet: {} };
  try {
    const raw = JSON.parse(store().getItem(KEY) ?? '{}') as Record<string, Record<string, { x?: unknown; y?: unknown } | null> | null> | null;
    for (const device of ['phone', 'tablet'] as const) for (const panel of PANELS) {
      const { x, y } = raw?.[device]?.[panel] ?? {};
      if (Number.isFinite(x) && Number.isFinite(y)) all[device][panel] = { x: x as number, y: y as number };
    }
  } catch {
    // Everything stays where it belongs.
  }
  return all;
}

export function saveArrangement(store: () => Store, all: Arrangement): void {
  try {
    store().setItem(KEY, JSON.stringify(all));
  } catch {
    // Lasts until the page is closed.
  }
}
