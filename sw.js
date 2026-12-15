const CACHE_NAME = 'pb-bubble-land-v1';
const ASSETS = ['./', './index.html', './manifest.json', './logo.jpg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('script.google.com')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});