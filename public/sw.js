// The service worker: what an installed Couchbox shows when the server can't be reached. That's all it does.
// It keeps no copy of the game's own pages. They can't do anything without the server, and an old one that meets a newer server would
// be the very thing the pages reload themselves to avoid. So an update is never held back: the network is always asked, and only
// without an answer there's offline.html. Everything else (scripts, maps, photos, the TV's page) goes by it untouched, and sockets always do.
// The server puts the version above this, so each update makes browsers fetch these again.
// To get rid of it: "webapp": false in config.json, see sw-off.js.
var CACHE = 'couchbox-offline',
  // "?kept" keeps them apart from the ones the game's page asks for.
  KEPT = [
    '/offline.html',
    '/play.css?kept',
    '/common.css?kept',
    '/common.js?kept',
    '/lang-tl.js?kept',
    '/lang-zh.js?kept',
    '/offline.js?kept',
  ],
  PATIENCE = 15000; // for the page itself, which is small. A server that doesn't answer for longer isn't there

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return cache.addAll(KEPT); // all of them, or none
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});
function kept(path) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(path);
  });
}
function page(request) {
  return new Promise(function (done) {
    function without(answer) {
      kept('/offline.html').then(
        function (copy) {
          done(copy || answer || Response.error());
        },
        done.bind(null, answer || Response.error())
      );
    }
    // Stopped, not just left behind: Chrome lets the next try wait for the one before.
    var stop = new AbortController(),
      timer = setTimeout(function () {
        stop.abort();
      }, PATIENCE);
    // Its address and not the request itself, which can't be stopped in every browser. A redirect is the browser's to follow.
    fetch(request.url, { signal: stop.signal, credentials: 'same-origin', redirect: 'manual' }).then(
      function (answer) {
        clearTimeout(timer);
        // A proxy says these while the server behind it is away.
        if (answer.status >= 502 && answer.status <= 504) without(answer);
        else done(answer);
      },
      function () {
        clearTimeout(timer);
        without();
      }
    );
  });
}
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url),
    path = url.pathname + url.search;
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate' && url.pathname === '/') e.respondWith(page(e.request));
  else if (KEPT.indexOf(path) > 0)
    e.respondWith(
      kept(path).then(function (copy) {
        return copy || fetch(e.request);
      })
    );
});
