/**
 * Deterministic PRNG based on Mulberry32.
 * All random decisions inside the headless core MUST go through this interface
 * so tests and replays are 100% deterministic.
 */
export interface Prng {
  readonly seed: number;
  /** Returns a float in [0, 1). */
  next(): number;
  /** Returns a float in [min, max). */
  floatRange(min: number, max: number): number;
  /** Returns an integer in [min, max] (inclusive). */
  intRange(min: number, max: number): number;
  /** Returns true with the given probability in [0, 1]. */
  chance(probability: number): boolean;
  /** Picks one element from a non-empty readonly array. */
  pick<T>(items: readonly T[]): T;
  /** Picks up to count unique elements without mutating the input array. */
  sample<T>(items: readonly T[], count: number): T[];
  /** Returns a new shuffled copy of the input array using Fisher-Yates. */
  shuffle<T>(items: readonly T[]): T[];
  /** Derives a deterministic child PRNG stream distinct from the parent for any salt. */
  fork(salt: number): Prng;
}

export function createPrng(seed: number): Prng {
  const normalizedSeed = seed >>> 0;
  let state = normalizedSeed;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const floatRange = (min: number, max: number): number => {
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
      throw new RangeError(`floatRange max (${max}) must be >= min (${min})`);
    }
    return min + next() * (max - min);
  };

  const intRange = (min: number, max: number): number => {
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
      throw new RangeError(`intRange max (${max}) must be >= min (${min})`);
    }
    const low = Math.ceil(min);
    const high = Math.floor(max);
    if (high < low) {
      throw new RangeError(
        `intRange [${min}, ${max}] contains no integer values`,
      );
    }
    return low + Math.floor(next() * (high - low + 1));
  };

  const chance = (probability: number): boolean => {
    if (probability <= 0) return false;
    if (probability >= 1) return true;
    return next() < probability;
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new RangeError('Cannot pick from an empty array');
    }
    const index = Math.floor(next() * items.length);
    return items[index] as T;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = copy[i] as T;
      copy[i] = copy[j] as T;
      copy[j] = tmp;
    }
    return copy;
  };

  const sample = <T>(items: readonly T[], count: number): T[] => {
    if (count <= 0 || items.length === 0) return [];
    return shuffle(items).slice(0, Math.min(count, items.length));
  };

  const fork = (salt: number): Prng => {
    // Always mix with a non-zero golden-ratio offset so fork(0) diverges from parent.
    const saltMixed = Math.imul(((salt | 0) + 1) >>> 0, 0x9e3779b1) >>> 0;
    const mixed = (normalizedSeed ^ saltMixed ^ 0x85ebca6b) >>> 0;
    return createPrng(mixed);
  };

  return {
    seed: normalizedSeed,
    next,
    floatRange,
    intRange,
    chance,
    pick,
    sample,
    shuffle,
    fork,
  };
}
