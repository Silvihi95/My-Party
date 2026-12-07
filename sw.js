const CACHE = "my-party-4-94b6ee0129";
const ASSETS = [
  "Spielanleitung.pdf",
  "app.js",
  "css/shared.css",
  "css/style.css",
  "data/decks.js",
  "games/bomb/index.html",
  "games/city/index.html",
  "games/draw/index.html",
  "games/extra.css",
  "games/extra.js",
  "games/flash/index.html",
  "games/lie/index.html",
  "games/match/index.html",
  "games/mime/index.html",
  "games/my-drinks/game.js",
  "games/my-drinks/index.html",
  "games/my-drinks/style.css",
  "games/my-guess/index.html",
  "games/my-higher/game.js",
  "games/my-higher/index.html",
  "games/my-higher/style.css",
  "games/my-hits/bridge.js",
  "games/my-hits/game.js",
  "games/my-hits/index.html",
  "games/my-hits/style.css",
  "games/my-imposter/game.js",
  "games/my-imposter/index.html",
  "games/my-imposter/style.css",
  "games/my-quiz/game.js",
  "games/my-quiz/index.html",
  "games/my-quiz/style.css",
  "games/my-words/game.js",
  "games/my-words/index.html",
  "games/my-words/style.css",
  "games/party.js",
  "games/top/index.html",
  "icon-192.png",
  "icon-512.png",
  "index.html",
  "js/catalog.js",
  "js/championship.js",
  "js/core.js",
  "js/drawing.js",
  "js/firebase-config.js",
  "js/flash.js",
  "js/room-store.js",
  "js/rounds.js",
  "js/ui.js",
  "lobby.html",
  "lobby.js",
  "manifest.json",
  "stats.html",
  "stats.js",
  "tournament.html",
  "tournament.js",
  "vendor/firebase.js",
  "vendor/qrcode.js"
];
const scope = new URL(self.registration.scope);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, scope), {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('my-party-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (!['navigate','same-origin','cors','no-cors'].includes(request.mode)) return;
  const relative = url.pathname.slice(scope.pathname.length);
  const target = relative === '' || relative.endsWith('/') ? relative + 'index.html' : relative;
  if (!ASSETS.includes(target)) return;
  const key = new URL(target,scope);
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request,{cache:'no-cache'});
      if (response.ok && response.type !== 'opaque') await cache.put(key,response.clone());
      if (response.status < 500) return response;
    } catch { /* Der installierte App-Cache übernimmt. */ }
    return await cache.match(key) || Response.error();
  })());
});
