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
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(NAME).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
      writeFileSync(join(out, 'sw.js'), `const CACHE = '${hash.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(names)};\n${WORKER}`);
    },
  };
}
