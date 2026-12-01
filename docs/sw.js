// Carnet VI 40a393129d — cache hors ligne (aucune donnée envoyée).
const CACHE = 'carnet-vi-40a393129d';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './img/cat-alvan.webp', './img/cat-dunk.webp', './img/cat-final.webp', './img/cat-friends.webp', './img/cat-gang.webp', './img/cat-heist.webp', './img/cat-kyle.webp', './img/cat-leisure.webp', './img/cat-money.webp', './img/cat-moses.webp', './img/cat-motel.webp', './img/cat-range.webp', './img/cat-secrets.webp', './img/cat-story.webp', './img/cat-urgent.webp', './img/cat-yago.webp', './img/hero-ch2.webp', './img/hero-ch3.webp'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match('./index.html'))));
});
