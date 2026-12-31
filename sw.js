/* Service worker SIMAJAR: hanya menyimpan berkas tampilan. Data sekolah (Apps Script) tidak pernah disimpan di sini.
 * Naikkan VERSI setiap kali berkas tampilan diperbarui. */
var VERSI = 'simajar-2.0.0';
var ASET = ['./', './index.html', './css/style.css?v=2.0.0', './manifest.json', './icons/icon-192.png', './icons/icon-512.png']
  .concat(['config', 'ikon', 'inti', 'app', 'pdf', 'excel', 'guru', 'admin', 'admin-data', 'notif', 'mulai'].map(function (n) { return './js/' + n + '.js?v=2.0.0'; }));
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('simajar-') === 0 && k !== VERSI && k !== 'simajar-huruf'; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(caches.open('simajar-huruf').then(function (c) { return c.match(r).then(function (h) { return h || fetch(r).then(function (n) { if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n; }); }); })); return; }
  if (u.origin !== location.origin) return;                                              // termasuk script.google.com: selalu lewat jaringan
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (n) { var k = n.clone(); if (n.ok) caches.open(VERSI).then(function (c) { c.put('./index.html', k); }); return n; }).catch(function () { return caches.match('./index.html'); })); return; }
  if (/\/js\/config\.js$/.test(u.pathname)) { e.respondWith(fetch(r).then(function (n) { var k = n.clone(); if (n.ok) caches.open(VERSI).then(function (c) { c.put(r, k); }); return n; }).catch(function () { return caches.match(r); })); return; }   // alamat server selalu yang terbaru
  e.respondWith(caches.match(r).then(function (h) { var n = fetch(r).then(function (b) { if (b.ok) { var k = b.clone(); caches.open(VERSI).then(function (c) { c.put(r, k); }); } return b; }); if (h) { n.catch(function () { }); return h; } return n; }));
});
