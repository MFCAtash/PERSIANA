/* PERSIANA · minimal, privacy-first offline cache (ADR-0001: static site).
   Only same-origin GET requests are cached. No third-party, no analytics, no runtime config.

   Strategies (CACHE name carries the version, so a new deploy drops old caches):
   · navigations (HTML): network-first (with navigation preload), so a rebuilt
     site never serves stale HTML while still working offline.
   · immutable hashed assets (/_next/static/*): cache-first.
   · fonts and media renditions: stale-while-revalidate (cached instantly,
     refreshed in the background) — their file names are not content-hashed,
     but a rebuild rewrites them; next visit picks up the new ones.
   · anything else: network-first, cached for offline use. */
const CACHE = 'persiana-v6';
const SHELL = [
  '/fa/', '/en/',
  '/fa/offline/', '/en/offline/',
  '/fonts/fonts.css', '/fonts/nastaliq.css',
  '/favicon.svg', '/apple-touch-icon.png',
  '/manifest.json', '/sw.js',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png',
];
const IMMUTABLE = /^\/_next\/static\//;
const STALE_REFRESH = /^\/(fonts|media)\//;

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

async function cachePut(request, response) {
  if (!response || !response.ok) return;
  const copy = response.clone();
  try {
    const cache = await caches.open(CACHE);
    await cache.put(request, copy);
  } catch {
    /* best-effort only */
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        if (request.mode === 'navigate') {
          const preloaded = await event.preloadResponse;
          const response = preloaded ?? await fetch(request);
          if (response.ok) await cachePut(request, response);
          return response;
        }
        if (IMMUTABLE.test(url.pathname)) {
          // Content-hashed: immutable for this deployment generation.
          const cached = await caches.match(request);
          if (cached) return cached;
          const response = await fetch(request);
          if (response.ok) await cachePut(request, response);
          return response;
        }
        if (STALE_REFRESH.test(url.pathname)) {
          // Fonts/media: serve the cache instantly and refresh in the background.
          const cached = await caches.match(request);
          if (cached) {
            void fetch(request)
              .then((response) => {
                if (response && response.ok) return cachePut(request, response);
              })
              .catch(() => undefined);
            return cached;
          }
          const response = await fetch(request);
          if (response.ok) await cachePut(request, response);
          return response;
        }
        // Anything else: network-first (never serve stale HTML/CSS/JS), cached for offline.
        const response = await fetch(request);
        if (response.ok) await cachePut(request, response);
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
