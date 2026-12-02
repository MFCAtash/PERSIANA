/* PERSIANA · minimal, privacy-first offline cache (ADR-0001: static site).
   Only same-origin GET requests are cached. No third-party, no analytics, no runtime config.
   Network-first everywhere: a rebuilt site can never serve stale HTML/CSS/JS chunks,
   while the cache still provides a full offline fallback. */
const CACHE = 'persiana-v5';
const SHELL = [
  '/fa/', '/en/',
  '/fa/offline/', '/en/offline/',
  '/fonts/fonts.css', '/fonts/nastaliq.css',
  '/favicon.svg', '/apple-touch-icon.png',
  '/manifest.json', '/sw.js',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (self.registration.navigationPreload ? self.registration.navigationPreload.enable().catch(() => undefined) : Promise.resolve())
      .then(() => caches.keys())
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function navigationFallback(url) {
  const cache = await caches.open(CACHE);
  const offline = await cache.match('/fa/offline/') ?? await cache.match('/en/offline/');
  return offline ?? cache.match('/fa/') ?? new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        const preloaded = request.mode === 'navigate' ? await event.preloadResponse : null;
        const response = preloaded ?? await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return response;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') return navigationFallback(url);
        return Response.error();
      }
    })(),
  );
});
