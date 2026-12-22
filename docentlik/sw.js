/* Çevrimdışı çalışma için önbellek. Bu dosya yalnızca dosya önbelleğiyle ilgilenir, kullanıcının localStorage içindeki kayıtlarına hiç dokunmaz.
   Yalnızca "docentlik-" ile başlayan eski önbellekler silinir.
   Önce ağdan güncel dosya istenir, internet yoksa önbellekteki kopya kullanılır. Dosyalar değiştiğinde SURUM değerini artır. */
var SURUM = "docentlik-v4";
var DOSYALAR = [
  "./",
  "index.html",
  "styles.css",
  "js/app.js",
  "js/motor.js",
  "js/iceaktar.js",
  "js/atif.js",
  "js/depo.js",
  "gizlilik.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (anahtarlar) {
    return Promise.all(anahtarlar.filter(function (k) { return k.indexOf("docentlik-") === 0 && k !== SURUM; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(function (yanit) {
    if (yanit && yanit.ok) {
      var kopya = yanit.clone();
      caches.open(SURUM).then(function (c) { c.put(e.request, kopya); });
    }
    return yanit;
  }).catch(function () {
    return caches.match(e.request).then(function (k) { return k || caches.match("index.html"); });
  }));
});
