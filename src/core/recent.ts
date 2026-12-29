import type { Rng } from './rng';

/** What one practice needs to know about the past. */
export interface Past {
  /** Never played first, then what was played longest ago; a little luck stays in it. */
  order<T>(rng: Rng, all: readonly T[], id?: (item: T) => string): T[];
  /** One of those that would come first. */
  pick<T>(rng: Rng, all: readonly T[], id?: (item: T) => string): T;
  /** Whether any of these has been played. */
  knows(ids: readonly string[]): boolean;
  /** The same past, but these come last, the last group at the very end: what others in the room have already. */
  behind(...groups: readonly (readonly string[])[]): Past;
  /** It has just been played. */
  played(id: string): void;
}

/** Remembers in which order things were played, the latest at the end. */
export class Recent {
  private readonly past: string[];

  constructor(past: readonly string[] = [], private readonly changed: (past: readonly string[]) => void = () => undefined) { this.past = [...new Set(past)]; }

  get list(): readonly string[] { return this.past; }

  /** Everything that belongs to one doctor. */
  of(who: string): Past { return this.view(who, []); }

  /** Whatever is in one of the `groups` comes after everything else, the last group at the very end. */
  private view(who: string, groups: readonly (readonly string[])[]): Past {
    const place = (id: string): number => this.past.indexOf(`${who}/${id}`);
    const same = (item: unknown): string => String(item);
    const group = (id: string): number => groups.findLastIndex((ids) => ids.includes(id));
    const known = (id: string): boolean => place(id) >= 0 || group(id) >= 0;
    const order = <T>(rng: Rng, all: readonly T[], id: (item: T) => string = same): T[] => {
      const mixed = rng.shuffle([...all]);
      // Every group on its own, so luck never carries anything past those that are really free.
      return [-1, ...groups.keys()].flatMap((n) => {
        const here = mixed.filter((item) => group(id(item)) === n);
        const played = here.filter((item) => place(id(item)) >= 0).sort((a, b) => place(id(a)) - place(id(b)));
        // Nobody gets ahead by more than a third, so what was played last is never among the first.
        const luck = played.length / 3;
        const rank = new Map(played.map((item, i) => [item, i + rng.range(0, luck)]));
        return [...here.filter((item) => !rank.has(item)), ...played.sort((a, b) => rank.get(a)! - rank.get(b)!)];
      });
    };
    return {
      order,
      // Without a past it is as it always was.
      pick: (rng, all, id = same) => (all.some((item) => known(id(item))) ? order(rng, all, id)[0]! : rng.pick(all)),
      knows: (ids) => ids.some((id) => place(id) >= 0),
      behind: (...more) => this.view(who, more),
      played: (id) => {
        const at = place(id);
        if (at >= 0) this.past.splice(at, 1);
        this.past.push(`${who}/${id}`);
        this.changed(this.past);
      },
    };
  }
}

/** Which of several little games comes after a visit: the very first time the first one, then whatever has waited longest. */
export const nextGame = <T extends string>(past: Past, rng: Rng, games: readonly T[]): T => (past.knows(games.map(gameId)) ? past.pick(rng, games, gameId) : games[0]!);
export const gameId = (game: string): string => `game-${game}`;
