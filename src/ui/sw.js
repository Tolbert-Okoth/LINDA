const CACHE_NAME = 'linda-triage-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './manifest.json',
  './icon.svg',
  '../i18n/en.json',
  '../i18n/sw.json',
  '../i18n/i18n.js',
  '../data/imci_thresholds.json',
  '../logic/classifyAge.js',
  '../logic/checkGeneralDangerSigns.js',
  '../logic/classifyDiarrhoea.js',
  '../logic/classifyBreathing.js',
  '../logic/getOrsZincDosing.js',
  '../logic/runTriage.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        return networkResponse;
      }).catch(() => {
        // Fallback for offline if not in cache
        return caches.match('./index.html');
      });
    })
  );
});
