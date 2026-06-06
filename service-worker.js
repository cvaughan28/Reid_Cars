/* Car Spotter service worker — caches the app so it opens offline.
   Fetch strategy:
   - Navigation requests (the HTML page itself): network-first, fall back
     to cache when offline. Every online visit gets the latest UI.
   - Static assets (manifest, icons): cache-first for fast loads. These
     rarely change; bump CACHE below when you ship a breaking change. */
const CACHE = 'car-spotter-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') {
    // network-first: try fresh, store on success, fall back to cache offline
    e.respondWith(
      fetch(e.request)
        .then(resp => {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
          return resp;
        })
        .catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
    );
  } else {
    // cache-first for everything else (manifest, icons)
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).catch(() => caches.match('./index.html')))
    );
  }
});
