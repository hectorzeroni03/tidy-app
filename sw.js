// Offline support. Every version of the app is kept as one complete set of files, and a page only ever gets files from
// a single set. Mixing sets breaks the app, so bump CACHE with every change, or the change never reaches anyone.
const CACHE = 'tidy-v8';
const FILES = ['./', 'index.html', 'setup.html', 'css/app.css', 'manifest.webmanifest', 'js/app.js', 'js/update.js', 'js/store.js', 'js/photos.js', 'js/util.js',
  'js/templates.js', 'js/facing.js', 'js/furniture-models.js', 'js/clutter.js', 'js/layout.js', 'js/units.js', 'js/suggest.js', 'js/share.js', 'js/reset.js', 'js/rewards.js', 'js/decor.js', 'js/views/decorate.js', 'js/setup.js', 'js/views/load-setup.js',
  'js/three-view.js', 'js/views/tonight.js', 'js/views/progress.js', 'js/views/find.js', 'js/views/space.js', 'js/views/settings.js',
  'vendor/three-bundle.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
// Up to v6 a new version took over while the old page was still open, and those pages cannot ask for an update themselves.
const OLD_STYLE = /^tidy-v[1-6]$/;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async (f) => {
    // The version in the address gets past copies that the web host may still have of the last version.
    const res = await fetch(new Request(`${f}?${CACHE}`, { cache: 'reload' }));
    if (!res.ok) throw new Error(`${f}: ${res.status}`);
    await cache.put(f, res);
  }));
  if ((await caches.keys()).some((k) => OLD_STYLE.test(k))) await self.skipWaiting();
})()));
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); }); // sent by js/update.js
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k !== CACHE);
  await Promise.all(old.map((k) => caches.delete(k)));
  if (!old.some((k) => OLD_STYLE.test(k))) return;
  await self.clients.claim();
  // Reload the open pages. Not awaited, because they only load once this worker is active.
  self.clients.matchAll({ type: 'window' }).then((pages) => pages.forEach((p) => p.navigate(p.url).catch(() => {})));
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }))
    .then((hit) => hit || fetch(e.request)));
});
