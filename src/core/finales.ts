import { Rng } from './rng';

/**
 * Which of several little games comes after a visit, counted from 0. The first visit always gets the first one;
 * nothing comes back before all others have had their turn, and never twice in a row.
 */
export function finaleAfter(visit: number, count: number, seed: number): number {
  const rng = new Rng({ rngState: seed >>> 0 });
  const all = Array.from({ length: count }, (_, i) => i);
  let round = [0, ...rng.shuffle(all.slice(1))];
  for (let n = Math.floor(visit / count); n > 0; n--) {
    const last = round.at(-1);
    round = rng.shuffle([...all]);
    if (count > 1 && round[0] === last) round.push(round.shift()!);
  }
  return round[visit % count]!;
}

/** Counts what has really been played, so that a visit without a little game skips nothing. */
export class Turns {
  private played = 0;
  private seed: number | null = null;
  constructor(private readonly count: number) {}
  /** The first seed settles the order. */
  next(seed: number): number { this.seed ??= seed; return finaleAfter(this.played++, this.count, this.seed); }
}
