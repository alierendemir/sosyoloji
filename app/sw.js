/* Çevrimdışı çalışma için önbellek. Aynı adreste Türkü Defteri de yayınlandığı için yalnızca "sosyoloji-" ile başlayan eski önbellekler silinir. Önce ağdan güncel dosya istenir, internet yoksa önbellekteki kopya kullanılır. İçerik güncellendiğinde SURUM değerini artır. */
var SURUM = "sosyoloji-v15";
var DOSYALAR = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "oyunlar.js",
  "kurulum.js",
  "kutuphane.js",
  "yonetim.js",
  "ogren.js",
  "aed-uygulamalar.js",
  "aed-sayac.js",
  "data/kutuphane/katalog.json",
  "gizlilik.html",
  "manifest.webmanifest",
  "data/kuramcilar.js",
  "data/kavramlar.js",
  "data/makaleler.js",
  "data/rehber.js",
  "data/haftalik.js",
  "data/paketler.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (anahtarlar) {
    return Promise.all(anahtarlar.filter(function (k) { return k.indexOf("sosyoloji-") === 0 && k !== SURUM; }).map(function (k) { return caches.delete(k); }));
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
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); });
  }));
});
