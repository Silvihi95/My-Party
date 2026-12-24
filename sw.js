const CACHE = "my-party-11-hits";
const ASSETS = [
  "Spielanleitung.pdf",
  "adventure/catalog.js",
  "adventure/escape-online.js",
  "adventure/escape-state.js",
  "adventure/escape.html",
  "adventure/escape-classic.html",
  "adventure/escape.js",
  "adventure/explore.css",
  "adventure/explore.js",
  "adventure/explore-audio.js",
  "adventure/explore-data.js",
  "adventure/explore-detail.js",
  "adventure/explore-locks.js",
  "adventure/explore-model.js",
  "adventure/explore-online.js",
  "adventure/home.js",
  "adventure/mystery.html",
  "adventure/night.html",
  "adventure/night.js",
  "adventure/play.html",
  "adventure/play.js",
  "adventure/prompts.js",
  "adventure/rooms.js",
  "adventure/theme.css",
  "app.js",
  "arcade/catalog.js",
  "css/shared.css",
  "css/style.css",
  "data/decks.js",
  "games/bomb/index.html",
  "games/my-karaoke/index.html",
  "games/my-karaoke/songs.js",
  "games/my-karaoke/zip.min.js",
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
  "games/my-hits/lounge.js",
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
// Artwork is cached as it is viewed, keeping the initial installation small.
const ARTWORK = /^assets\/(?:adventure\/[a-z0-9-]+\.jpg|arcade\/(?:(?:kart|ski|snowboard|minigolf|bowling|airhockey|adventure|winterrace)\.webp|winter-[a-z0-9-]+\.jpg))$/;
const ARCADE = /^arcade\/(?:index\.html|(?:arcade|winter|schladming)\.css|(?:lib\/)?[a-z0-9-]+\.js)$/;
const SCHLADMING = /^assets\/schladming\/(?:geografie\.json|hoehen\.bin|quellen\.html|[a-z]+\.jpg)$/;
// Spoken remarks are loaded and cached individually on playback.
const ARCADE_VOICE = /^assets\/arcade-voices\/(?:kart|ski|snowboard|minigolf|bowling|airhockey|adventure|winterrace)-[a-z]+\.mp3$/;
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
  if (!ASSETS.includes(target) && !ARTWORK.test(target) && !ARCADE.test(target) && !ARCADE_VOICE.test(target) && !SCHLADMING.test(target)) return;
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
