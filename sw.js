/* まとめアプリ（試作）：画面のファイルを端末に覚えておき、次に開くときはそれをすぐ出す。
   同時に裏で新しい版を取りに行き、次に開いたときから新しい版になる（stale-while-revalidate）。
   開いたアプリの分だけ覚える（最初から6つ全部は読み込まない）。データ（Apps Script への通信）は扱わない。
   本番の6アプリと同じ katekg.github.io にあるので、名前が matome- で始まるキャッシュだけを触る。 */
var CACHE = 'matome-v1';
var SHELL = ['./', 'index.html', 'shim.js', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (f) { return new Request(f, { cache: 'reload' }); })).catch(function () { });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf('matome-') === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/version\.txt$/.test(url.pathname)) return;                       // 版の確認は、いつも直接取りに行く
  var key = new Request(url.origin + url.pathname);
  if (url.searchParams.has('v') || url.searchParams.has('t')) {         // 「更新する」で開き直したとき：新しい版を取りに行き、覚え直す
    e.respondWith(fetch(req.url, { cache: 'no-store' }).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
      return r;
    }).catch(function () { return caches.open(CACHE).then(function (c) { return c.match(key); }); }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var net = fetch(req.url, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) c.put(key, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(function () { })); return hit; }
      return net;
    });
  }));
});
