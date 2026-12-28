import { PUZZLES, type Puzzle } from '../core/puzzles';

const KEY = 'wackelzahn.puzzles';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Remembers on this device which puzzles were solved. A tick counts as long as the puzzle works the same way. */
export class PuzzleBook {
  private done: Record<string, string> = {};
  /** Where somebody was last. */
  private place = '';

  /** `store` may throw when the browser refuses storage; then the ticks last until the page is closed. */
  constructor(private readonly store: () => Store, readonly puzzles: readonly Puzzle[] = PUZZLES) {
    try {
      const raw = JSON.parse(this.store().getItem(KEY) ?? '{}') as { done?: Record<string, unknown>; at?: unknown } | null;
      for (const { id, mark } of puzzles) if (raw?.done?.[id] === mark) this.done[id] = mark;
      if (typeof raw?.at === 'string') this.place = raw.at;
    } catch {
      // Unreadable ticks are as good as none.
    }
  }

  isSolved(puzzle: Puzzle): boolean { return this.done[puzzle.id] === puzzle.mark; }
  get solved(): number { return this.puzzles.filter((p) => this.isSolved(p)).length; }

  /** The one to begin with: where it was left, or the very first. */
  get at(): number { return Math.max(0, this.puzzles.findIndex((p) => p.id === this.place)); }
  set at(index: number) {
    this.place = this.puzzles[index]!.id;
    this.save();
  }

  /** Returns whether it is new. */
  solve(puzzle: Puzzle): boolean {
    if (this.isSolved(puzzle)) return false;
    this.done[puzzle.id] = puzzle.mark;
    this.save();
    return true;
  }

  private save(): void {
    try {
      this.store().setItem(KEY, JSON.stringify({ at: this.place, done: this.done }));
    } catch {
      // Lasts until the page is closed.
    }
  }
}
