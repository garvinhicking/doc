import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** The worker itself. `FILES` and `CACHE` are written in front of it. */
const WORKER = `
// Servers often answer with "Vary: Origin", but the files are the same for everybody.
const ANY = { ignoreVary: true };
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('wackelzahn-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // The page comes fresh from the net if there is one, everything else has its version in the name.
  if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => (await caches.match('./', ANY)) ?? Response.error()));
  else event.respondWith(caches.match(request, ANY).then((hit) => hit ?? fetch(request)));
});
`;

/** Writes a service worker that knows every built file. */
export function offline(): Plugin {
  let out = 'dist';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { out = config.build.outDir; },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => join(f.parentPath, f.name))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(file));
      const names = files.map((file) => `./${file.slice(out.length + 1).replaceAll('\\', '/')}`.replace(/\/index\.html$/, '/'));
      writeFileSync(join(out, 'sw.js'), `const CACHE = 'wackelzahn-${hash.digest('hex').slice(0, 12)}';\nconst FILES = ${JSON.stringify(names)};\n${WORKER}`);
    },
  };
}
