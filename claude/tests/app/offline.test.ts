import { describe, expect, it, vi } from 'vitest';
import { workerCode } from '../../scripts/offline';
import { describeStock, type News, store } from '../../src/app/offline';

type Handler = (event: Record<string, unknown>) => void;

/** Runs the worker with a cache in memory; `net` answers with a text or not at all. */
function worker(files: string[], stored: Record<string, string>, net: (file: string) => string | null) {
  const cache = new Map(Object.entries(stored));
  const handlers: Record<string, Handler> = {};
  const fetched: string[] = [];
  const told: News[] = [];
  const skipWaiting = vi.fn();
  const self = { addEventListener: (name: string, handler: Handler) => { handlers[name] = handler; }, skipWaiting, clients: { matchAll: async () => [{ postMessage: (news: News) => told.push(news) }] } };
  const caches = { open: async () => ({ match: async (file: string) => cache.get(file), put: async (file: string, answer: { text: string }) => { cache.set(file, answer.text); } }) };
  const fetch = async ({ file }: { file: string }) => { fetched.push(file); const text = net(file); return { ok: text !== null, status: text === null ? 404 : 200, text }; };
  class Request { constructor(readonly file: string) {} }
  new Function('self', 'caches', 'fetch', 'Request', 'registration', 'location', workerCode('v1', files))(self, caches, fetch, Request, { scope: '/' }, { origin: '' });
  const send = (name: string, event: Record<string, unknown> = {}): Promise<unknown> => { let work: unknown; handlers[name]!({ ...event, waitUntil: (p: unknown) => { work = p; } }); return Promise.resolve(work); };
  return { cache, fetched, told, skipWaiting, send };
}

describe('the worker', () => {
  it('goes on where an aborted start ended and tells how far it is', async () => {
    const w = worker(['a', 'b', 'c'], { a: 'old' }, () => 'new');
    await w.send('install');
    expect(w.fetched).toEqual(['b', 'c']);
    expect(w.told.at(-1)).toEqual({ done: 3, total: 3 });
    expect(w.skipWaiting).toHaveBeenCalled();
  });

  it('does not take over with a missing file', async () => {
    const w = worker(['a', 'b'], {}, (file) => (file === 'b' ? null : 'new'));
    await expect(w.send('install')).rejects.toThrow('b: 404');
    expect(w.skipWaiting).not.toHaveBeenCalled();
  });

  it('fetches everything again on demand and keeps what cannot be fetched', async () => {
    const w = worker(['a', 'b'], { a: 'old', b: 'old' }, (file) => (file === 'b' ? null : 'new'));
    const port = { postMessage: vi.fn() };
    await w.send('message', { data: { all: true }, ports: [port] });
    expect(w.fetched).toEqual(['a', 'b']);
    expect(port.postMessage).toHaveBeenLastCalledWith({ failed: true });
    expect(w.cache.get('b')).toBe('old');
  });
});

describe('storing', () => {
  const answering = (...news: News[]) => ({ postMessage: (_: unknown, [port]: MessagePort[]) => news.forEach((n) => port!.postMessage(n)) }) as unknown as ServiceWorker;

  it('ends with the last file', async () => {
    const steps: number[] = [];
    await store(answering({ done: 1, total: 2 }, { done: 2, total: 2 }), false, (done) => steps.push(done));
    expect(steps).toEqual([1, 2]);
  });

  it('fails if a file is missing or nobody answers', async () => {
    await expect(store(answering({ done: 1, total: 2 }, { failed: true }), true, () => {})).rejects.toThrow('stored');
    await expect(store(answering(), true, () => {}, 10)).rejects.toThrow('silent');
  });

  it('is only called ready when it is', () => {
    expect(describeStock({ kind: 'saving', done: 24, total: 25 }).note).toContain('96 %');
    expect(describeStock({ kind: 'ready' }).note).toContain('Bereit für offline');
    for (const kind of ['failed', 'impossible'] as const) expect(describeStock({ kind }).note).not.toMatch(/^✓|^Bereit/);
  });
});
