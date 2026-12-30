type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Picks one by chance, but not the same as last time, not even after the page was loaded again. */
export function another<T extends string>(name: string, items: readonly T[], store: () => Store, random: () => number = Math.random): T {
  const key = `wackelzahn.last.${name}`;
  let last: string | null = null;
  try { last = store().getItem(key); } catch { /* Then it may come twice. */ }
  const others = items.filter((item) => item !== last);
  const from = others.length ? others : items;
  const chosen = from[Math.floor(random() * from.length)]!;
  try { store().setItem(key, chosen); } catch { /* as above */ }
  return chosen;
}
