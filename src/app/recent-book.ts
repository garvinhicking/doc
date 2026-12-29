import { Recent } from '../core/recent';

const KEY = 'wackelzahn.recent';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** More than there is to play; whatever is older counts as never played. */
const MOST = 600;

/** What was played last, kept on this device. `store` may throw when the browser refuses storage; then it lasts until the page is closed. */
export function loadRecent(store: () => Store): Recent {
  let past: string[] = [];
  try {
    const raw: unknown = JSON.parse(store().getItem(KEY) ?? '[]');
    if (Array.isArray(raw)) past = raw.filter((id): id is string => typeof id === 'string').slice(-MOST);
  } catch {
    // Unreadable is as good as never played.
  }
  return new Recent(past, (list) => {
    try {
      store().setItem(KEY, JSON.stringify(list.slice(-MOST)));
    } catch {
      // Lasts until the page is closed.
    }
  });
}
