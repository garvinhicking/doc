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
