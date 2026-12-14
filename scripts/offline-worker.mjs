// vite.config.ts supplies the exact release's `assets` (path -> integrity) and `revision`.
const scope = self.registration.scope;
const prefix = `arcanaverse-offline:${encodeURIComponent(scope)}:`;
const cacheName = prefix + revision;
const urls = new Map(Object.entries(assets).map(([path, hash]) => [new URL(path, scope).href, hash]));
const index = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  // A missing file, an HTML fallback for a chunk, or a mixed release rejects the whole batch.
  const requests = Array.from(
    urls,
    ([url, integrity]) =>
      new Request(url, {
        integrity,
        cache: 'no-store',
        credentials: 'omit',
        mode: 'same-origin',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
      }),
  );
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(requests))
      .catch(async (error) => {
        await caches.delete(cacheName);
        throw error;
      }),
  );
});

// Leave an update waiting until all tabs using the old shell and its lazy imports have closed.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  // Hash routes select a view, never a separate resource. Keep query strings intact.
  const resource = request.url.split('#', 1)[0];
  const url = request.mode === 'navigate' && resource === scope ? index : resource;
  if (!urls.has(url)) return;
  // Never populate a cache on demand. In particular, never store queries or runtime responses.
  event.respondWith(caches.match(url, { cacheName, ignoreVary: true }).then((hit) => hit || fetch(request)));
});
