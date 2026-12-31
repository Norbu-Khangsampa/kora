// Opens instantly from the phone, online or not. All files are cached together,
// so they always match each other. RAISE THIS NUMBER with every release: that is
// how phones learn there is a new version. They show it the next time Kora opens.
const CACHE = 'kora-1';

const PRECACHE = [
  './',
  'index.html',
  'css/app.css',
  'js/content.js',
  'js/core.js',
  'js/store.js',
  'js/scene.js',
  'js/chart.js',
  'js/app.js',
  'fonts/mukta-latin-400-normal.woff2',
  'fonts/mukta-latin-500-normal.woff2',
  'fonts/mukta-latin-700-normal.woff2',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map((path) => new Request(path, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

// Other apps share this web address, so only Kora's own old caches are removed.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((key) => key.startsWith('kora-') && key !== CACHE);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate' && request.url.endsWith('.ics')) return; // calendar reminders
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const wanted = request.mode === 'navigate' ? 'index.html' : request;
    return (await cache.match(wanted, { ignoreSearch: true })) || fetch(request);
  })());
});
