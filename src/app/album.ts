import type { ProblemId } from '../core/content';

/** What is kept of a patient. The names of the players are left out on purpose. */
export interface AlbumEntry {
  id: string;
  time: number;
  name: string;
  problems: readonly ProblemId[];
  background: number;
  image: Blob;
}

const STORE = 'photos';
const SWITCH = 'wackelzahn.keep';
export const ALBUM_LIMIT = 100;

const done = <T>(request: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const finished = (tx: IDBTransaction): Promise<void> => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = tx.onabort = () => reject(tx.error);
});

/** Photos on this device. Every method may fail if the browser refuses storage. */
export class Album {
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.db ??= (async () => {
      const request = indexedDB.open('wackelzahn', 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
      return done(request);
    })();
    // Try again next time instead of remembering the failure.
    this.db.catch(() => { this.db = null; });
    return this.db;
  }

  get keeping(): boolean {
    try {
      return localStorage.getItem(SWITCH) === 'yes';
    } catch {
      return false;
    }
  }

  set keeping(keep: boolean) {
    if (keep) localStorage.setItem(SWITCH, 'yes');
    else localStorage.removeItem(SWITCH);
  }

  /** Same id, same photo: adding twice is harmless. The oldest ones make room. */
  async add(entry: AlbumEntry): Promise<void> {
    const tx = (await this.open()).transaction(STORE, 'readwrite');
    const end = finished(tx);
    const store = tx.objectStore(STORE);
    store.put(entry);
    const all = (await done(store.count())) > ALBUM_LIMIT ? await done(store.getAll() as IDBRequest<AlbumEntry[]>) : [];
    for (const old of all.sort((a, b) => b.time - a.time).slice(ALBUM_LIMIT)) store.delete(old.id);
    await end;
  }

  /** Newest first. */
  async list(): Promise<AlbumEntry[]> {
    const store = (await this.open()).transaction(STORE).objectStore(STORE);
    return (await done(store.getAll() as IDBRequest<AlbumEntry[]>)).sort((a, b) => b.time - a.time);
  }

  async count(): Promise<number> {
    return done((await this.open()).transaction(STORE).objectStore(STORE).count());
  }

  async clear(): Promise<void> {
    const tx = (await this.open()).transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    await finished(tx);
  }
}
