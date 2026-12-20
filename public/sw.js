const CACHE_PREFIX = 'sky-dive-web-';
const CACHE_NAME = CACHE_PREFIX + 'v__APP_VERSION__';
const SCOPE = new URL(self.registration.scope);
// Filled by build.mjs with every file emitted into dist/ (except this worker itself).
const PRECACHE_ASSETS = [];
const CORE = [
  SCOPE.href,
  new URL('index.html', SCOPE).href,
  new URL('manifest.webmanifest', SCOPE).href,
  new URL('icon.svg', SCOPE).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const precache = [...new Set([...CORE, ...PRECACHE_ASSETS.map(path => new URL(path, SCOPE).href)])];
    await cache.addAll(precache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept camera/model CDN requests or unrelated sites.
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) ||
          (await cache.match(new URL('index.html', SCOPE).href));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type !== 'opaque') {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
