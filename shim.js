/* 生活改善帳（6つのアプリを1つにまとめたアプリ）— 各アプリの画面の最初に読む共通の部品。
   1. 通信先をまとめたサーバーに向け、どのアプリからの通信かの印（app）を付ける
   2. この端末の保存場所（localStorage・キャッシュ）をこのアプリ用に分ける（元の6アプリと同じ katekg.github.io にあるので、混ざらないように）
   3. 合言葉は6アプリで1つを共有する。誰として開いているか（🧑🏻／👩🏼）を覚える
   4. 入口に戻るボタンを、スマホ／パソコン切り替えアイコンの横に出す
   各アプリの画面のコードは、本番のものをそのまま使う。 */
(function () {
  'use strict';
  var cur = document.currentScript;
  var APP = (cur && cur.getAttribute('data-app')) || 'home';
  var ROOT = cur ? cur.src.replace(/shim\.js.*$/, '') : './';
  var API = 'https://script.google.com/macros/s/AKfycbyh6XAWBGTHyFzrJsyDwvudGmvQUwKUL2Leb9HTE5vggZA9ZC5SvG3cs4RuDQbTSd9VxA/exec';
  var NS = 'mt1:', P = NS + APP + ':';
  var RS;
  try { RS = window.localStorage; } catch (e) { RS = null; }
  // アプリごとの「合言葉の保存名」。json は JSON の文字列として保存するアプリ
  var KEYNAMES = { hibiKey: 'json', shioriKey: 'raw', snKey: 'raw', sakuhinKey: 'raw', kkKey: 'raw', kdKey: 'raw' };

  function stop(msg) {
    document.documentElement.innerHTML = '<body style="font:16px -apple-system,sans-serif;padding:60px 24px;line-height:1.7">' + msg + '<p><a href="' + ROOT + '">入口に戻る</a></p></body>';
    throw new Error('matome shim: ' + msg);
  }
  if (!RS) stop('この端末では保存場所を使えないため、このアプリを開けません。');

  var core = {
    key: function () { return RS.getItem(NS + 'key') || ''; },
    setKey: function (k) { if (k) RS.setItem(NS + 'key', k); else RS.removeItem(NS + 'key'); RS.removeItem(NS + 'who'); paint(); },
    who: function () { return RS.getItem(NS + 'who') || ''; },
    app: APP, root: ROOT, api: API, times: []
  };

  // ---- 保存場所をこのアプリ用に分ける ----
  var store = {
    getItem: function (k) {
      k = String(k);
      if (KEYNAMES[k]) { var s = core.key(); return s ? (KEYNAMES[k] === 'json' ? JSON.stringify(s) : s) : null; }
      var v = RS.getItem(P + k);
      if (v === null && k === 'shioriWho') return core.who() || null;
      return v;
    },
    setItem: function (k, v) {
      k = String(k); v = String(v);
      if (KEYNAMES[k]) { var s = v; if (KEYNAMES[k] === 'json') { try { s = JSON.parse(v); } catch (e) { } } core.setKey(String(s || '')); askWho(); return; }
      RS.setItem(P + k, v);
    },
    removeItem: function (k) { k = String(k); if (KEYNAMES[k]) { core.setKey(''); return; } RS.removeItem(P + k); },
    clear: function () { ownKeys().forEach(function (k) { RS.removeItem(P + k); }); },
    key: function (i) { var a = ownKeys(); return i < a.length ? a[i] : null; }
  };
  function ownKeys() { var a = []; for (var i = 0; i < RS.length; i++) { var k = RS.key(i); if (k && k.indexOf(P) === 0) a.push(k.slice(P.length)); } return a; }
  var fake = new Proxy(store, {
    get: function (t, k) { if (k === 'length') return ownKeys().length; if (k in t) return t[k]; if (typeof k !== 'string') return undefined; var v = t.getItem(k); return v === null ? undefined : v; },
    set: function (t, k, v) { t.setItem(k, v); return true; },
    deleteProperty: function (t, k) { t.removeItem(k); return true; },
    has: function (t, k) { return k in t || t.getItem(k) !== null; },
    ownKeys: function () { return ownKeys(); },
    getOwnPropertyDescriptor: function (t, k) { var v = t.getItem(k); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; }
  });
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return fake; } }); } catch (e) { }
  if (window.localStorage !== fake) stop('保存場所を分けられなかったため、開くのをやめました。');

  // キャッシュ：このアプリ用（名前が matome- で始まるもの）だけを見せる
  var CACHE = 'matome-v1';
  try {
    var rc = window.caches;
    if (rc) {
      var fc = {
        keys: function () { return rc.keys().then(function (ks) { return ks.filter(function (k) { return k.indexOf('matome-') === 0; }); }); },
        delete: function (n) { return rc.delete(String(n).indexOf('matome-') === 0 ? n : CACHE); },
        open: function () { return rc.open(CACHE); },
        has: function (n) { return rc.has(String(n).indexOf('matome-') === 0 ? n : CACHE); },
        match: function (r, o) { return rc.open(CACHE).then(function (c) { return c.match(r, o); }); }
      };
      Object.defineProperty(window, 'caches', { configurable: true, get: function () { return fc; } });
    }
  } catch (e) { }

  // service worker：アプリごとのものは登録せず、まとめアプリの1つだけを登録する
  try {
    if ('serviceWorker' in navigator) {
      var sw = navigator.serviceWorker, reg = sw.register.bind(sw);
      sw.register = function () { return location.protocol === 'https:' ? reg(ROOT + 'sw.js', { scope: ROOT }) : Promise.reject(new Error('local')); };
      if (location.protocol === 'https:') window.addEventListener('load', function () { sw.register().catch(function () { }); });
    }
  } catch (e) { }

  // ---- 通信先をまとめたサーバーに向ける ----
  var rf = window.fetch.bind(window);
  function post(app, fn, args) {
    return rf(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: app, fn: fn, key: core.key(), args: args || [] }) }).then(function (r) { return r.json(); });
  }
  window.fetch = function (u, o) {
    try {
      if (typeof u === 'string' && u.indexOf('https://script.google.com/macros/s/') === 0 && o && typeof o.body === 'string') {
        var b = JSON.parse(o.body), t0 = performance.now(), fn = b.fn;
        b.app = APP;
        var o2 = {}; for (var k in o) o2[k] = o[k]; o2.body = JSON.stringify(b);
        return rf(API, o2).then(function (r) { core.times.push({ fn: fn, ms: Math.round(performance.now() - t0), at: Math.round(t0) }); return r; });
      }
    } catch (e) { }
    return rf(u, o);
  };

  // ---- 誰として開いているか ----
  var asking = false;
  function askWho() {
    if (asking || !core.key() || core.who()) return;
    asking = true;
    post('core', 'who').then(function (j) { asking = false; if (j && j.ok && j.r && j.r.who) { RS.setItem(NS + 'who', j.r.who); paint(); } }, function () { asking = false; });
  }
  core.askWho = askWho; core.post = post;
  core.setWho = function (w) { if (w) RS.setItem(NS + 'who', w); paint(); };

  // ---- 入口に戻るボタン（誰かの印つき）。スマホ／パソコン切り替えアイコン（.layb）の横に置く ----
  var HOME_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>';
  var btn = null, t0 = Date.now();
  function make() {
    var a = document.createElement('a');
    a.id = 'mtHome'; a.href = ROOT; a.title = 'アプリを切り替える'; a.setAttribute('aria-label', 'アプリを切り替える');
    a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openSheet(); });
    a.style.cssText = 'flex:none;display:inline-flex;align-items:center;gap:3px;height:26px;padding:0 7px;margin-right:6px;border-radius:9px;corner-shape:squircle;background:rgba(127,127,127,.14);color:inherit;text-decoration:none;font:600 13px/1 -apple-system,sans-serif;vertical-align:middle;-webkit-tap-highlight-color:transparent';
    return a;
  }
  var APPS = [['hibi', '日々記録帳'], ['kondate', '献立買物帳'], ['kakeibo', '家計予算帳'], ['sakuhin', '作品鑑賞帳'], ['squat', 'スクワットニュース'], ['shiori', '旅のしおり']];
  function narrow() { return window.innerWidth < 600; }
  // スマホ幅では場所を取らないよう、顔の印だけの小さいボタンにする（誰かまだ分からない間は四角4つの絵）
  function paint() {
    if (!btn) return;
    var w = core.who(), small = narrow() && w;
    btn.innerHTML = small ? '<span style="font-size:15px">' + w + '</span>' : HOME_SVG + '<span>' + (w || '') + '</span>';
    btn.style.padding = small ? '0 4px' : '0 7px';
    if (!btn.style.position) btn.style.marginRight = small ? '3px' : '6px';
  }
  // アプリ切り替えの一覧（入口に戻らずに、別のアプリへ1回で移れる）。背景を押すと閉じる
  function closeSheet() { var x = document.getElementById('mtSheet'); if (x) x.remove(); }
  function openSheet() {
    if (document.getElementById('mtSheet')) return;
    var pc = !narrow(), w = document.createElement('div'); w.id = 'mtSheet';
    w.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.36);display:flex;justify-content:center;align-items:' + (pc ? 'center' : 'flex-end') + ';font:14px/1.4 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;-webkit-tap-highlight-color:transparent';
    var h = '<div role="dialog" aria-label="アプリを切り替える" style="background:#fff;color:#222;width:100%;max-width:' + (pc ? '380px' : '480px') + ';box-sizing:border-box;border-radius:' + (pc ? '24px' : '24px 24px 0 0') + ';corner-shape:squircle;padding:16px 14px calc(env(safe-area-inset-bottom, 0px) + 16px);box-shadow:0 8px 40px rgba(0,0,0,.25)">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin:0 4px 12px"><b style="font-size:15px">アプリを切り替える</b><span style="font-size:12px;color:#666">' + (core.who() ? core.who() + ' として開いています' : '') + '</span></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">';
    APPS.forEach(function (a) {
      var on = a[0] === APP;
      h += '<a href="' + ROOT + a[0] + '/" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px;border-radius:16px;corner-shape:squircle;text-decoration:none;color:#222;font-size:11px;font-weight:600;text-align:center;background:' + (on ? '#eef1f6' : 'transparent') + '"><img src="' + ROOT + a[0] + '/icon-192.png" alt="" width="52" height="52" style="border-radius:13px;corner-shape:squircle;display:block"><span>' + a[1] + '</span></a>';
    });
    h += '</div><a href="' + ROOT + '" style="display:block;margin-top:12px;padding:11px;border-radius:14px;corner-shape:squircle;background:#f1f1f3;color:#222;text-align:center;text-decoration:none;font-weight:600">入口の画面へ</a></div>';
    w.innerHTML = h;
    w.addEventListener('click', function (e) { if (e.target === w) closeSheet(); });
    document.body.appendChild(w);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  core.openSheet = openSheet;
  function place() {
    if (APP === 'home' || !document.body) return;
    if (!btn) { btn = make(); paint(); }
    var lay = document.querySelector('.layb');
    var box = lay && (lay.closest('.lay') || lay.parentNode);
    if (box && box.parentNode) {
      if (btn.nextSibling !== box) box.parentNode.insertBefore(btn, box);
      // 切り替えアイコンが画面の隅に固定されているアプリ（家計のスマホ版）では、重ならないようにそのすぐ右に置く
      var pos = getComputedStyle(box).position, st = btn.style;
      if (pos === 'absolute' || pos === 'fixed') {   // 上の段に空きがないので、画面の左下（下のタブの少し上）に浮かせる
        st.position = 'fixed'; st.left = '10px'; st.top = 'auto'; st.bottom = 'calc(env(safe-area-inset-bottom, 0px) + 84px)'; st.zIndex = '50'; st.marginRight = '0';
        st.background = 'rgba(255,255,255,.92)'; st.boxShadow = '0 1px 6px rgba(0,0,0,.18)'; st.color = '#333';
      }
      else if (st.position) { st.position = ''; st.top = ''; st.left = ''; st.bottom = ''; st.zIndex = ''; st.marginRight = '6px'; st.background = 'rgba(127,127,127,.14)'; st.boxShadow = ''; st.color = 'inherit'; }
    } else if (!btn.isConnected && Date.now() - t0 > 2500) {
      btn.dataset.float = '1';
      btn.style.position = 'fixed'; btn.style.zIndex = '99990'; btn.style.left = '8px'; btn.style.top = 'calc(env(safe-area-inset-top, 0px) + 6px)';
      document.body.appendChild(btn);
    }
  }
  // アプリごとの小さな見た目の直し（戻るボタンを足したぶん、スマホ幅で上の段に入りきらない所）
  var FIXCSS = {
    sakuhin: '@media (max-width:599px){.subrow{flex-wrap:wrap;row-gap:4px}.subrow>.sub{flex:1 0 100%;white-space:nowrap}}',
    shiori: '@media (max-width:599px){header .icon{width:29px}header .stamp{margin-left:-2px;margin-right:-2px}}'
  };
  function start() {
    if (FIXCSS[APP]) { var stl = document.createElement('style'); stl.textContent = FIXCSS[APP]; document.head.appendChild(stl); }
    place();
    try { new MutationObserver(function () { place(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    setTimeout(place, 2600);
    window.addEventListener('resize', function () { paint(); place(); }); document.addEventListener('click', function () { setTimeout(place, 0); }, true);
    askWho();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  window.MATOME = core;
})();
