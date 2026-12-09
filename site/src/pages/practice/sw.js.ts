import type { APIRoute } from 'astro';

export const prerender = true;

export const GET: APIRoute = () => {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const practiceScope = `${base}practice/`;

  const body = `/* Scoped Practice Center Service Worker — serves /practice/ offline cache only. */
const CACHE_NAME = 'ptl-practice-offline-v1';
const BASE_PATH = ${JSON.stringify(base)};
const PRACTICE_SCOPE = ${JSON.stringify(practiceScope)};
const ASTRO_PREFIX = BASE_PATH + '_astro/';
const FONTS_PREFIX = BASE_PATH + 'fonts/';
const FAVICON_PATH = BASE_PATH + 'favicon.svg';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('ptl-practice-offline-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;
  const inPractice = p.startsWith(PRACTICE_SCOPE);
  const inAssets = p.startsWith(ASTRO_PREFIX) || p.startsWith(FONTS_PREFIX) || p === FAVICON_PATH;

  if (req.mode === 'navigate') {
    if (!inPractice) return;
  } else if (!inPractice && !inAssets) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const net = await fetch(req);
        if (net && net.ok && (inPractice || inAssets)) {
          const cachedAlready = await cache.match(url.pathname, { ignoreSearch: true });
          if (cachedAlready) {
            void cache.put(url.pathname, net.clone());
          }
        }
        return net;
      } catch {
        const direct = await cache.match(req, { ignoreSearch: true });
        if (direct) return direct;
        const exactPath = await cache.match(url.pathname, { ignoreSearch: true });
        if (exactPath) return exactPath;
        if (!url.pathname.endsWith('/')) {
          const bySlash = await cache.match(url.pathname + '/', { ignoreSearch: true });
          if (bySlash) return bySlash;
        }
        return new Response('Offline and not cached for offline Practice Center study.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })(),
  );
});
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
};
