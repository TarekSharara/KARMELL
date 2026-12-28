// Offline cache for the app files. Change VERSION after editing index.html so phones pick up the update.
const VERSION = 'karmell-v13';
const FILES = ['./', 'index.html', 'suppliers.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('karmell-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // never cache GitHub API
  // network first (to get updates), fall back to cache when offline
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      const copy = r.clone();
      // other apps on this site may clear the cache, so refill it if files are missing
      if (r.ok) e.waitUntil(caches.open(VERSION).then(async c => {
        await c.put(e.request, copy);
        if ((await c.keys()).length < FILES.length) await c.addAll(FILES);
      }).catch(() => {}));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
