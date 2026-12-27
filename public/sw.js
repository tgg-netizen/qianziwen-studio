const CACHE = 'qzw-star-v3';
const SHELL = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.json',
  '/og-cover.jpg',
  '/fonts/lxgw-wenkai-qzw.woff2',
  '/audio/recitation.cues.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Let MP3 range requests go straight to network/browser cache cleanly
  if (url.pathname.endsWith('.mp3')) return;
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request)
          .then((res) => {
            if (
              res.ok &&
              (url.pathname.startsWith('/assets/') ||
                url.pathname.startsWith('/fonts/') ||
                url.pathname === '/')
            ) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => caches.match('/index.html'))
    )
  );
});
