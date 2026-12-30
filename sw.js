/* Offline support.
   Shows the saved copy at once, then fetches a fresh copy for the next visit.
   So after you publish a change, a returning visitor sees it on the second load. */
var CACHE = "anaemia-site-v1";
var FILES = ["./", "index.html", "style.css", "content.js", "script.js"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf("anaemia-site-") === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(request, { ignoreSearch: true }).then(function (saved) {
      var fresh = fetch(request.url, { cache: "no-cache" }).then(function (response) {
        if (response.ok && !response.redirected) {
          return cache.put(request.url.split(/[?#]/)[0], response.clone()).then(function () { return response; });
        }
        return response;
      });
      if (!saved) return fresh;
      event.waitUntil(fresh.catch(function () { /* offline: the saved copy is used */ }));
      return saved;
    });
  }));
});
