/** What children choose. The rules of the first two are the same, but `simple` only shows what is needed right now. */
export const DIFFICULTIES = ['simple', 'easy', 'tricky'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const rulesOf = (difficulty: Difficulty): 'easy' | 'tricky' => (difficulty === 'tricky' ? 'tricky' : 'easy');

/** What lies ready with `simple`: the tool in the hand, so it can be put away and keeps its place, and the one of the next step. */
export const laidOut = <T extends string>(needed: T | null | undefined, active: T | null): T[] => [...new Set([active, needed].filter((t): t is T => Boolean(t)))];
