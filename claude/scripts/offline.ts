import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** The worker itself. `FILES` and `CACHE` are written in front of it. */
const WORKER = `
// Servers often answer with "Vary: Origin", but the files are the same for everybody.
const ANY = { ignoreVary: true };
// Several versions may live in different folders of one server.
const MINE = 'wackelzahn ' + registration.scope + ' ';
const NAME = MINE + CACHE;
const stored = async (request) => (await caches.open(NAME)).match(request, ANY);
// A bad connection must not be worse than none: after three seconds or an error page the stored game starts.
const page = async (request) => {
  const answer = await fetch(request, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  return answer && answer.ok ? answer : (await stored('./')) ?? answer ?? Response.error();
};
// Fetches every file, or only the missing ones. An old copy goes only when the new one is there.
const save = async (all, tell) => {
  const cache = await caches.open(NAME);
  let done = 0;
  await Promise.all(FILES.map(async (file) => {
    if (all || !(await cache.match(file, ANY))) {
      const answer = await fetch(new Request(file, { cache: 'reload' }));
      if (!answer.ok) throw new Error(file + ': ' + answer.status);
      await cache.put(file, answer);
    }
    tell({ done: ++done, total: FILES.length });
  }));
};
const tellAll = async (news) => { for (const client of await self.clients.matchAll({ includeUncontrolled: true })) client.postMessage(news); };
self.addEventListener('install', (event) => {
  event.waitUntil(save(false, tellAll).then(() => self.skipWaiting()));
});
self.addEventListener('message', (event) => {
  const [port] = event.ports;
  if (port) event.waitUntil(save(event.data.all, (news) => port.postMessage(news)).catch(() => port.postMessage({ failed: true })));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(MINE) && key !== NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // The page comes fresh from the net if there is one, everything else has its version in the name.
  if (request.mode === 'navigate') event.respondWith(page(request));
  else event.respondWith(stored(request).then((hit) => hit ?? fetch(request)));
});
`;

export const workerCode = (cache: string, files: readonly string[]): string => `const CACHE = '${cache}';\nconst FILES = ${JSON.stringify(files)};\n${WORKER}`;

/** Writes a service worker that knows every built file. */
export function offline(): Plugin {
  let out = 'dist';
  let failed = false;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { out = config.build.outDir; },
    buildEnd(error) { failed = error !== undefined; },
    closeBundle() {
      // Nothing was built, and the reason must stay readable.
      if (failed) return;
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => join(f.parentPath, f.name))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(file));
      const names = files.map((file) => `./${file.slice(out.length + 1).replaceAll('\\', '/')}`.replace(/\/index\.html$/, '/'));
      writeFileSync(join(out, 'sw.js'), workerCode(hash.digest('hex').slice(0, 12), names));
    },
  };
}
