// Service worker: offline-first cache for the whole game.
// The build name, kept equal to BUILD in js/version.js by `node tools/set-version.mjs` (run it
// before every deploy; tools/deploy.sh refuses otherwise). It lives in this file, not only in the
// `?v=` main.js registers it with, so the first visit after a deploy (still running the old
// cached page) already gets a changed sw.js: it installs, drops the old cache and reloads the page.
const VERSION = 'kto-v27';
// Files are precached under the URL the page asks for: index.html, the CSS and the manifest
// refer to them with `?v=<VERSION>`; the page itself and the JS modules (which import each other
// without a query) stay plain, except main.js, which index.html loads with `?v=`.
const versioned = (u) => u === './js/main.js' || !(u === './' || /\.(js|html)$/.test(u));
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/main.js',
  './js/game.js',
  './js/map.js',
  './js/config.js',
  './js/assets.js',
  './js/data/enemies.js',
  './js/data/heroes.js',
  './js/data/sounds.js',
  './js/data/asset-manifest.js',
  './js/lasso.js',
  './js/share.js',
  './js/audio.js',
  './js/i18n.js',
  './js/perks.js',
  './js/version.js',
  './manifest.webmanifest',
  './icons/logo.webp',
  './icons/studio-logo.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/fonts/baloo-da-2-bengali.woff2',
  './assets/fonts/baloo-da-2-latin.woff2',
];

// Install: fetch every file fresh from the network (cache: 'reload'), never from the
// browser's HTTP cache (the host keeps images 7 days), so a new VERSION is never filled
// with old files.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(versioned(u) ? `${u}?v=${VERSION}` : u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

// Activate: drop old caches, take over open pages, and if this replaced an older version,
// reload those pages so players get the new release right away (this also works for pages
// still running old code, which can't listen for updates themselves).
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== VERSION);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (!old.length) return; // first install: nothing stale on screen
    const wins = await self.clients.matchAll({ type: 'window' });
    await Promise.all(wins.map((w) => w.navigate(w.url).catch(() => {})));
  })());
});

// Stale-while-revalidate: serve from cache instantly, refresh in background. The refresh
// skips the HTTP cache too (no-cache = revalidate with the server).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate'
    ? new Request(e.request.url, { cache: 'no-cache' })
    : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      // Pages are matched without their query (?c= / ?play= links); files by their exact URL,
      // so `?v=<new build>` never gets an old file.
      const cached = await cache.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
      const network = fetch(fresh)
        .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
