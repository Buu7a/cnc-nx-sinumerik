const CACHE_NAME = 'cnc-nx-sinumerik-hub-v8';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/core/state.js',
  './js/core/theme.js',
  './js/core/sync.js',
  './js/data/nx-cam.js',
  './js/data/sinumerik-panel.js',
  './js/data/sinumerik-cycles.js',
  './js/data/shopmill-turn.js',
  './js/data/machining.js',
  './js/data/machining-advanced.js',
  './js/data/threads.js',
  './js/data/training.js',
  './js/modules/simulator3d.js',
  './js/modules/calculators.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url.includes('api.github.com')) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
