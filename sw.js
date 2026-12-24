// Offline support: cache the app files, update in the background.
const CACHE = 'tidy-v6';
const FILES = ['./', 'index.html', 'setup.html', 'css/app.css', 'manifest.webmanifest', 'js/app.js', 'js/store.js', 'js/photos.js', 'js/util.js',
  'js/templates.js', 'js/facing.js', 'js/furniture-models.js', 'js/clutter.js', 'js/layout.js', 'js/units.js', 'js/suggest.js', 'js/share.js', 'js/reset.js', 'js/rewards.js', 'js/decor.js', 'js/views/decorate.js', 'js/setup.js', 'js/views/load-setup.js',
  'js/three-view.js', 'js/views/tonight.js', 'js/views/progress.js', 'js/views/find.js', 'js/views/space.js', 'js/views/settings.js',
  'vendor/three-bundle.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
