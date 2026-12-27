import { PROBLEMS, type ProblemId } from '../core/content';
import { GUISE_IDS, type GuiseId } from '../core/guises';

const KEY = 'wackelzahn.book';
export const PROBLEM_IDS = Object.keys(PROBLEMS) as ProblemId[];

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Counts<T extends string> = Partial<Record<T, number>>;

/** Everything met and healed on this device. Only counters, nothing about the children. */
export class Book {
  private guises: Counts<GuiseId> = {};
  private problems: Counts<ProblemId> = {};
  private stars: Counts<ProblemId> = {};

  /** `store` may throw when the browser refuses storage; then the book lasts until the page is closed. */
  constructor(private readonly store: () => Store) {
    try {
      const raw: unknown = JSON.parse(this.store().getItem(KEY) ?? '{}');
      const part = <T extends string>(name: string, known: readonly T[], limit: number): Counts<T> => {
        const found = (raw as Record<string, unknown> | null)?.[name];
        if (typeof found !== 'object' || found === null) return {};
        return Object.fromEntries(known.flatMap((id) => {
          const n = (found as Record<string, unknown>)[id];
          return Number.isInteger(n) && (n as number) > 0 ? [[id, Math.min(limit, n as number)]] : [];
        })) as Counts<T>;
      };
      this.guises = part('guises', GUISE_IDS, 9999);
      this.problems = part('problems', PROBLEM_IDS, 9999);
      this.stars = part('stars', PROBLEM_IDS, 3);
    } catch {
      // An unreadable book starts empty.
    }
  }

  private save(): void {
    try {
      this.store().setItem(KEY, JSON.stringify({ guises: this.guises, problems: this.problems, stars: this.stars }));
    } catch {
      // Counts on until the page is closed.
    }
  }

  guise(id: GuiseId): number { return this.guises[id] ?? 0; }
  problem(id: ProblemId): number { return this.problems[id] ?? 0; }
  best(id: ProblemId): number { return this.stars[id] ?? 0; }
  get found(): number { return Object.keys(this.guises).length + Object.keys(this.problems).length; }
  get size(): number { return GUISE_IDS.length + PROBLEM_IDS.length; }

  /** Enters a healed patient and returns what was seen for the first time. */
  add(guise: GuiseId | null, problems: readonly ProblemId[]): { guise: GuiseId | null; problems: ProblemId[] } {
    const fresh = { guise: guise && !this.guises[guise] ? guise : null, problems: [...new Set(problems)].filter((p) => !this.problems[p]) };
    if (guise) this.guises[guise] = this.guise(guise) + 1;
    for (const p of problems) this.problems[p] = this.problem(p) + 1;
    this.save();
    return fresh;
  }

  rate(problem: ProblemId, stars: number): void {
    if (stars <= this.best(problem)) return;
    this.stars[problem] = stars;
    this.save();
  }

  clear(): void {
    this.guises = {};
    this.problems = {};
    this.stars = {};
    try {
      this.store().removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
  }
}
