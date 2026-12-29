const KEY = 'wackelzahn.waitingroom';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Keeps on this device who waits, for every profession on its own. What it means is up to the profession. */
export class WaitingList {
  private rooms: Record<string, unknown> = {};

  /** `store` may throw when the browser refuses storage; then everybody waits until the page is closed. */
  constructor(private readonly store: () => Store) {
    try {
      const raw: unknown = JSON.parse(this.store().getItem(KEY) ?? '{}');
      if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) this.rooms = { ...raw };
    } catch {
      // Whoever cannot be read has gone home.
    }
  }

  load(profession: string): unknown { return Object.hasOwn(this.rooms, profession) ? this.rooms[profession] : null; }

  save(profession: string, seats: unknown): void {
    // A copy, because guests change once they are treated.
    this.rooms[profession] = JSON.parse(JSON.stringify(seats));
    try {
      this.store().setItem(KEY, JSON.stringify(this.rooms));
    } catch {
      // Lasts until the page is closed.
    }
  }
}
