// Served as /sw.js when config.json says "webapp": false. Phones that have our service worker look for a new one whenever they open
// the page, get this, and are rid of it. It has no fetch listener, so from the first moment nothing goes through it.
self.addEventListener('install', function () {
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (names) {
        return Promise.all(
          names.map(function (name) {
            return caches.delete(name);
          })
        );
      })
      .then(function () {
        return self.registration.unregister();
      })
  );
});
