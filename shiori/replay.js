// 📷 写真でふりかえる（2026-12-11 本人の希望：YAMAP の3Dリプレイのように、写真を選ぶだけで、地図の上を進みながら写真が出てくる物）
// ・写真はこの端末の中（IndexedDB）にだけ置く。サーバーには送らない（本人が「自分だけでいい」と決めた）。元の写真は変えない
// ・写真の中の「撮った時刻」と「場所」を読んで、時刻の順につなぐ。場所がない写真は、前後の写真の時刻から間の場所を出す
// ・地図は Leaflet（さんぽっどキャストの物を使う）＋国土地理院の空中写真。地図を CSS で傾けて立体風に見せる
// ・「飛ぶ」動き（map.flyTo）の間、先頭の印はいつも地図の真ん中。真ん中の場所を線に足していく
// index.html の関数（S・esc・toast・label・days・parts・stamps・who・close_）を使うので、index.html のあとに読み込む
(function () {
  'use strict';
  var GSI = 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg', Z = 17;
  var box = null, list = [], urls = {}, play = null, pick = null, work = false;

  // ===== 端末の中の置き場所 =====
  var dbp = null;
  function db() {
    return dbp || (dbp = new Promise(function (ok, ng) {
      var r = indexedDB.open('mt1-shiori-replay', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('photos', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { dbp = null; ng(r.error); };
    }));
  }
  function tx(mode, f) {
    return db().then(function (d) {
      return new Promise(function (ok, ng) {
        var t = d.transaction('photos', mode), q = f(t.objectStore('photos'));
        t.oncomplete = function () { ok(q && q.result); };
        t.onerror = t.onabort = function () { ng(t.error || new Error('保存できませんでした')); };
      });
    });
  }
  function put(p) { return tx('readwrite', function (s) { return s.put(p); }); }
  function load() { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { list = (a || []).filter(function (p) { return p.trip === S.trip.id; }).sort(byTime); }); }
  function byTime(a, b) { return a.t === b.t ? (a.id < b.id ? -1 : 1) : !a.t ? 1 : !b.t ? -1 : a.t < b.t ? -1 : 1; }
  function url(p, k) { var n = p.id + k; return urls[n] || (urls[n] = URL.createObjectURL(p[k])); }
  function freeUrls() { Object.keys(urls).forEach(function (n) { URL.revokeObjectURL(urls[n]); }); urls = {}; }

  // ===== 写真から時刻と場所を読む（JPEG・HEIC のどちらも「Exif」の印を探す） =====
  function exif(buf) {
    var u = new Uint8Array(buf), v = new DataView(buf), out = { t: '', lat: null, lng: null };
    for (var i = 0; i < u.length - 20; i++) {
      if (u[i] !== 69 || u[i + 1] !== 120 || u[i + 2] !== 105 || u[i + 3] !== 102 || u[i + 4] || u[i + 5]) continue;
      var o = i + 6, le = u[o] === 73 && u[o + 1] === 73;
      if (!le && !(u[o] === 77 && u[o + 1] === 77)) continue;
      try { if (v.getUint16(o + 2, le) !== 42) continue; return tiff(v, o, le, out); } catch (e) { return out; }
    }
    return out;
  }
  function tiff(v, o, le, out) {
    function ifd(at) {
      var m = {}, n = v.getUint16(o + at, le);
      for (var i = 0; i < n; i++) { var p = o + at + 2 + i * 12; m[v.getUint16(p, le)] = { c: v.getUint32(p + 4, le), p: p + 8 }; }
      return m;
    }
    function num(x) { return v.getUint32(x.p, le); }
    function str(x) { var a = x.c > 4 ? o + num(x) : x.p, s = ''; for (var i = 0; i < x.c && v.getUint8(a + i); i++) s += String.fromCharCode(v.getUint8(a + i)); return s; }
    function dms(x) { var a = o + num(x), r = 0; for (var i = 0; i < 3; i++) r += v.getUint32(a + i * 8, le) / (v.getUint32(a + i * 8 + 4, le) || 1) / Math.pow(60, i); return r; }
    var m = ifd(v.getUint32(o + 4, le)), sub = m[0x8769] ? ifd(num(m[0x8769])) : {}, d = sub[0x9003] || m[0x132];
    var k = d && str(d).match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (k && +k[1] > 1980) out.t = k[1] + '-' + k[2] + '-' + k[3] + 'T' + k[4] + ':' + k[5] + ':' + k[6];
    if (m[0x8825]) {
      var g = ifd(num(m[0x8825]));
      if (g[2] && g[4]) {
        var la = dms(g[2]) * (g[1] && /S/.test(str(g[1])) ? -1 : 1), ln = dms(g[4]) * (g[3] && /W/.test(str(g[3])) ? -1 : 1);
        if (isFinite(la) && isFinite(ln) && Math.abs(la) <= 85 && Math.abs(ln) <= 180 && (la || ln)) { out.lat = la; out.lng = ln; }
      }
    }
    return out;
  }
  function shrink(img, max, q) {
    var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise(function (ok, ng) { c.toBlob(function (b) { c.width = c.height = 0; if (b) ok(b); else ng(new Error('blob')); }, 'image/jpeg', q); });
  }
  function hash(buf) { var u = new Uint8Array(buf), h = 5381, st = Math.max(1, Math.floor(u.length / 20000)); for (var i = 0; i < u.length; i += st) h = (h * 33 ^ u[i]) >>> 0; return u.length + '-' + h.toString(36); }
  function readOne(f, trip) {
    return f.arrayBuffer().then(function (buf) {
      var id = trip + '|' + hash(buf);
      if (list.some(function (p) { return p.id === id; })) return 'same';
      var x = exif(buf), u = URL.createObjectURL(f), img = new Image();
      img.src = u;
      return img.decode().then(function () { return Promise.all([shrink(img, 1280, 0.82), shrink(img, 240, 0.75)]); }).then(function (b) {
        URL.revokeObjectURL(u);
        var p = { id: id, trip: trip, t: x.t, lat: x.lat, lng: x.lng, full: b[0], thumb: b[1] };
        return put(p).then(function () { list.push(p); return p; });
      }, function (e) { URL.revokeObjectURL(u); throw e; });
    });
  }
  async function add(files) {
    if (work || !files.length) return;
    work = true;
    var trip = S.trip.id, n = 0, same = 0, bad = 0, noPlace = 0, noTime = 0, full = false;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    for (var i = 0; i < files.length; i++) {
      say('写真を読んでいます… ' + (i + 1) + ' / ' + files.length);
      try {
        var r = await readOne(files[i], trip);
        if (r === 'same') same++; else { n++; if (r.lat === null) noPlace++; if (!r.t) noTime++; }
      } catch (e) { if (e && e.name === 'QuotaExceededError') { full = true; break; } bad++; }
    }
    work = false; list.sort(byTime);
    var m = [n + '枚を入れました'];
    if (n) m.push('場所が読めた写真 ' + (n - noPlace) + '枚' + (noPlace ? '、読めなかった写真 ' + noPlace + '枚' : ''));
    if (noTime) m.push('時刻が読めなかった写真 ' + noTime + '枚（押して決めてください）');
    if (same) m.push('もう入っている写真 ' + same + '枚');
    if (bad) m.push('開けなかった写真 ' + bad + '枚');
    if (full) m.push('端末の空きが足りないので、途中でやめました');
    if (box) { home(); say(m.join('。') + '。'); }
  }

  // ===== 場所を決める =====
  function base() { return S.trip.id === 'htb2612' ? [33.0857, 129.7882] : [35.681, 139.767]; }
  function secs(t) { return Date.parse(t + 'Z') / 1000; }
  // 時刻のある写真に、場所（la・ln）を付けて返す。場所のない写真は、同じ日の前後の写真の間（時刻の割合）。同じ日になければ、いちばん近い写真の場所
  function placed() {
    var a = list.filter(function (p) { return p.t; }).map(function (p) { return { p: p, s: secs(p.t), d: p.t.slice(0, 10), la: p.lat, ln: p.lng, sure: p.lat !== null }; });
    var known = a.filter(function (x) { return x.sure; });
    a.forEach(function (x) {
      if (x.sure) return;
      var same = known.filter(function (k) { return k.d === x.d; }), from = same.filter(function (k) { return k.s <= x.s; }).pop(), to = same.filter(function (k) { return k.s > x.s; })[0];
      if (from && to) { var r = (x.s - from.s) / (to.s - from.s); x.la = from.la + (to.la - from.la) * r; x.ln = from.ln + (to.ln - from.ln) * r; return; }
      var near = from || to || known.slice().sort(function (p, q) { return Math.abs(p.s - x.s) - Math.abs(q.s - x.s); })[0], b = base();
      x.la = near ? near.la : b[0]; x.ln = near ? near.ln : b[1];
    });
    return a;
  }
  function dist(a, b) {
    var k = Math.PI / 180, x = (b.ln - a.ln) * k * Math.cos((a.la + b.la) / 2 * k), y = (b.la - a.la) * k;
    return Math.sqrt(x * x + y * y) * 6371000;
  }
  function eventAt(d, t) {
    var hm = t.slice(11, 16), es = S.events.filter(function (e) { return e.day === d; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    return es.filter(function (e) { return e.start <= hm; }).pop() || null;
  }

  // ===== 画面 =====
  var CSS = '#fk{position:fixed;inset:0;z-index:99990;background:#f2f2f7;color:#1c1c1e;overflow:hidden;font-family:-apple-system,"Hiragino Sans",sans-serif}' +
    '#fk .pg{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px calc(env(safe-area-inset-bottom,0px) + 24px)}' +
    '#fk .in{max-width:720px;margin:0 auto;height:auto;display:block;padding:0}' +
    '#fk .hd{display:flex;align-items:center;gap:10px;margin-bottom:12px}#fk .hd b{font-size:22px;font-weight:700}' +
    '#fk .rd{width:40px;height:40px;flex:none;border-radius:50%;background:#fff;color:#1c1c1e;font-size:22px;line-height:1;display:grid;place-items:center;padding:0}' +
    '#fk .bt{display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:24px;background:#fff;color:#007aff;font-size:16px;font-weight:700;padding:0 18px;width:100%;margin:0 0 10px;cursor:pointer}' +
    '#fk .bt.pr{background:#007aff;color:#fff}#fk .bt.rm{color:#d70015}#fk .bt[disabled]{opacity:.4}' +
    '#fk .st{font-size:14px;line-height:1.6;color:#6c6c70;margin:2px 4px 12px}' +
    '#fk h3{font-size:15px;margin:16px 4px 8px}' +
    '#fk .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:6px}' +
    '#fk .th{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;padding:0;background:#ddd;display:block;width:100%}' +
    '#fk .th img{width:100%;height:100%;object-fit:cover;display:block}' +
    '#fk .th i{position:absolute;left:0;right:0;bottom:0;font:600 11px/18px -apple-system,sans-serif;color:#fff;background:rgba(0,0,0,.5);text-align:center}' +
    '#fk .seg3{display:flex;background:#e3e3e8;border-radius:20px;padding:3px;margin:0 0 10px;overflow:visible}#fk .seg3 button{flex:1;min-height:34px;border-radius:17px;font-size:14px;color:#1c1c1e;background:none;padding:0}#fk .seg3 .on{background:#fff;font-weight:700}' +
    '#fk .big{display:block;max-width:100%;max-height:44vh;margin:0 auto 12px;border-radius:14px}' +
    '#fk label{font-size:13px;color:#6c6c70;display:block;margin:0 4px 10px}#fk .bt input[type=file]{display:none}' +
    '#fk select,#fk input.tm{display:block;width:100%;font-size:16px;padding:11px 12px;margin-top:4px;background:#fff;border-radius:12px;color:#1c1c1e;box-sizing:border-box}' +
    '#fk .map{position:absolute;inset:0;background:#33452f}#fk .cross{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:4px solid #fff;border-radius:50%;background:#007aff;z-index:900;pointer-events:none;box-shadow:0 1px 6px rgba(0,0,0,.5)}' +
    '#fk .ft{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:910;display:flex;gap:10px}#fk .ft .bt{margin:0}' +
    /* 再生の画面 */
    '#fk .pl{position:absolute;inset:0;overflow:hidden;background:#1d2b1c;perspective:125vh;perspective-origin:50% 30%}' +
    '#fk .pl .tilt{position:absolute;left:-60%;width:220%;top:-58%;height:240%;transform:rotateX(46deg);transform-origin:50% 50%}' +
    '#fk .tilt>div,#fk .tilt>svg{position:absolute;inset:0;width:100%;height:100%}#fk .tilt>div{z-index:0}#fk .tilt>svg{z-index:2;pointer-events:none}#fk .tilt path{fill:none;stroke:#34e0ff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.6))}#fk .pl .leaflet-container{background:#33452f}#fk .pl .leaflet-control-container{display:none}' +
    '#fk .shade{position:absolute;left:0;right:0;pointer-events:none;z-index:2}#fk .shade.a{top:0;height:30%;background:linear-gradient(rgba(10,18,10,.92) 20%,transparent)}#fk .shade.z{bottom:0;height:26%;background:linear-gradient(transparent,rgba(10,18,10,.85) 70%)}' +
    '#fk .clk{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);left:0;right:0;text-align:center;color:#fff;z-index:3;pointer-events:none}#fk .clk span{font-size:14px}#fk .clk b{display:block;font:700 30px/1.2 -apple-system,sans-serif;font-variant-numeric:tabular-nums}' +
    '#fk .info{position:absolute;left:18px;right:18px;bottom:calc(env(safe-area-inset-bottom,0px) + 34px);color:#fff;z-index:3;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;pointer-events:none;max-width:640px;margin:0 auto}#fk .info .ev{grid-column:1/-1;font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fk .info small{display:block;font-size:12px;opacity:.85}#fk .info b{font-size:21px;font-variant-numeric:tabular-nums}' +
    '#fk .head{position:absolute;left:50%;top:62%;width:24px;height:24px;margin:-12px;z-index:3;border:4px solid #fff;border-radius:50%;background:#0a84ff;box-shadow:0 2px 8px rgba(0,0,0,.6);pointer-events:none}' +
    '#fk .ph{position:absolute;left:50%;bottom:calc(38% + 22px);z-index:4;max-width:78vw;transform:translateX(-50%) scale(.2);transform-origin:50% 100%;opacity:0;transition:transform .35s cubic-bezier(.2,1.2,.4,1),opacity .25s;pointer-events:none;background:#fff;border-radius:18px;padding:4px}#fk .ph.on{transform:translateX(-50%) scale(1);opacity:1}' +
    '#fk .ph img{display:block;max-width:min(74vw,520px);max-height:40vh;border-radius:15px;min-width:60px;min-height:60px}#fk .ph p{font-size:14px;line-height:1.4;margin:0;padding:6px 8px 3px;max-width:min(74vw,520px);color:#1c1c1e;overflow-wrap:anywhere}#fk .ph:after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-9px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}' +
    '#fk .day{position:absolute;inset:0;z-index:5;display:grid;place-content:center;text-align:center;color:#fff;background:rgba(10,18,10,.72);opacity:0;transition:opacity .4s;pointer-events:none}#fk .day.on{opacity:1}#fk .day b{font-size:32px;line-height:1.4}#fk .day span{font-size:17px}' +
    '#fk .ctl{position:absolute;inset:0;z-index:6;opacity:0;transition:opacity .2s}#fk .ctl.on{opacity:1}#fk .ctl:not(.on) button{pointer-events:none}' +
    '#fk .ctl .x{position:absolute;left:14px;top:calc(env(safe-area-inset-top,0px) + 12px)}#fk .ctl .mid{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 148px);display:flex;gap:22px;justify-content:center;align-items:center}#fk .ctl .mid .rd{width:52px;height:52px;font-size:18px}#fk .ctl .mid .go{width:68px;height:68px;background:#007aff;color:#fff;font-size:24px}' +
    '#fk .src{position:absolute;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:3;font-size:10px;color:#fff;opacity:.8;pointer-events:none}';

  function q(s) { return box && box.querySelector(s); }
  function say(m) { var x = q('.st'); if (x) x.textContent = m; }
  function close() { stop(); freeUrls(); if (box) box.remove(); box = null; pick = null; }
  function hm(t) { return t ? (+t.slice(11, 13)) + ':' + t.slice(14, 16) : ''; }
  function open() {
    if (!S) return;
    if (box) close();
    close_();
    if (!document.getElementById('fkcss')) { var st = document.createElement('style'); st.id = 'fkcss'; st.textContent = CSS; document.head.appendChild(st); }
    box = document.createElement('div'); box.id = 'fk'; document.body.appendChild(box);
    box.onclick = click; box.onchange = change;
    box.innerHTML = '<div class="pg"><p class="st">読み込み中…</p></div>';
    load().then(function () { if (box) home(); }, function () { if (box) { list = []; home(); say('この端末に写真を置けませんでした。ふつうの画面（プライベートではない画面）で開いてください。'); } });
  }
  var speed = 1;
  try { speed = +(localStorage.getItem('shioriReplaySpeed') || 1); } catch (e) {}
  function home() {
    stop(); pick = null;
    var ok = list.filter(function (p) { return p.t; }), rest = list.filter(function (p) { return !p.t; }), ds = [];
    ok.forEach(function (p) { var d = p.t.slice(0, 10); if (ds.indexOf(d) < 0) ds.push(d); });
    var th = function (p) { return '<button type="button" class="th" data-fk="one" data-id="' + esc(p.id) + '"><img src="' + url(p, 'thumb') + '" alt=""><i>' + (p.t ? hm(p.t) + (p.lat === null ? '・場所なし' : '') : '時刻なし') + '</i></button>'; };
    box.innerHTML = '<div class="pg"><div class="in"><div class="hd"><button type="button" class="rd" data-fk="close" aria-label="閉じる">‹</button><b>写真でふりかえる</b></div>' +
      (ok.length ? '<button type="button" class="bt pr" data-fk="play">▶︎ 再生する</button>' : '') +
      '<label class="bt' + (ok.length ? '' : ' pr') + '" style="color:' + (ok.length ? '#007aff' : '#fff') + '">＋ 写真を選ぶ<input type="file" accept="image/*" multiple></label>' +
      (ok.length ? '<div class="seg3">' + [[0.65, 'ゆっくり'], [1, 'ふつう'], [1.7, 'はやい']].map(function (x) { return '<button type="button" data-fk="speed" data-n="' + x[0] + '" class="' + (x[0] === speed ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') +
      '<p class="st">' + (list.length ? '写真 ' + list.length + '枚。押すと、時刻や場所を直したり、外したりできます。' : '旅の写真をまとめて選ぶと、撮った時刻と場所から、地図の上を進むふりかえりを自動で作ります。写真はこのスマホの中にだけ置きます。') + '</p>' +
      (rest.length ? '<h3>時刻が分からない写真</h3><div class="gr">' + rest.map(th).join('') + '</div>' : '') +
      ds.map(function (d) { return '<h3>' + label(d) + '</h3><div class="gr">' + ok.filter(function (p) { return p.t.slice(0, 10) === d; }).map(th).join('') + '</div>'; }).join('') +
      (list.length ? '<p class="st" style="margin-top:18px">動画にしたいときは、iPhone の「画面収録」を始めてから再生してください。</p><button type="button" class="bt rm" data-fk="all">写真を全部外す</button>' : '') + '</div></div>';
  }
  function byPid(id) { return list.filter(function (p) { return p.id === id; })[0]; }
  function one(p) {
    pick = p;
    var evs = S.events.slice().sort(function (a, b) { return a.day + a.start < b.day + b.start ? -1 : 1; });
    box.innerHTML = '<div class="pg"><div class="in"><div class="hd"><button type="button" class="rd" data-fk="home" aria-label="戻る">‹</button><b>写真を直す</b></div><img class="big" src="' + url(p, 'full') + '" alt="">' +
      '<p class="st">' + (p.lat === null ? '場所は、前後の写真から決めています。' : '場所：決まっています。') + '</p>' +
      '<label>撮った時刻<input class="tm" type="datetime-local" value="' + esc(p.t.slice(0, 16)) + '"></label>' +
      '<label>予定から時刻を決める<select><option value="">予定を選ぶ</option>' + evs.map(function (e) { return '<option value="' + esc(e.day + 'T' + e.start + ':00') + '">' + esc(label(e.day) + ' ' + e.start + ' ' + parts(e.title).name) + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="bt" data-fk="place">地図で場所を決める</button><button type="button" class="bt rm" data-fk="del">この写真を外す</button></div></div>';
  }
  function keep(p) { return put(p).then(function () { list.sort(byTime); }, function () { toast('保存できませんでした'); }); }
  function change(ev) {
    var x = ev.target;
    if (x.type === 'file') { var fs = [].slice.call(x.files); x.value = ''; add(fs); return; }
    if (!pick) return;
    var v = x.value;
    if (!v) return;
    pick.t = v.length === 16 ? v + ':00' : v;
    keep(pick).then(function () { if (x.tagName === 'SELECT' && box && pick) q('input.tm').value = pick.t.slice(0, 16); toast('時刻を直しました'); });
  }
  function leaflet() {
    if (window.L) return Promise.resolve();
    return new Promise(function (ok, ng) {
      var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = '../sanpo/leaflet/leaflet.css'; document.head.appendChild(c);
      var s = document.createElement('script'); s.src = '../sanpo/leaflet/leaflet.js'; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('map')); }; document.head.appendChild(s);
    });
  }
  function place(p) {
    var x = placed().filter(function (y) { return y.p === p; })[0], b = x ? [x.la, x.ln] : p.lat !== null ? [p.lat, p.lng] : base();
    leaflet().then(function () {
      if (!box) return;
      box.innerHTML = '<div class="map"></div><div class="cross"></div><div class="ft"><button type="button" class="bt" data-fk="one" data-id="' + esc(p.id) + '">やめる</button><button type="button" class="bt pr" data-fk="here">ここにする</button></div>';
      var m = L.map(q('.map'), { zoomControl: false }).setView(b, Z);
      L.tileLayer(GSI, { maxZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>' }).addTo(m);
      pick = p; pick_map = m;
    }, function () { toast('電波がないため、地図を出せませんでした'); });
  }
  var pick_map = null;
  function click(ev) {
    var el = ev.target.closest('[data-fk]'), a = el && el.dataset.fk;
    if (play && !a) { if (play.on) pause(); else resume(); return; }
    if (!a || work) return;
    if (a === 'close') close();
    else if (a === 'home') home();
    else if (a === 'speed') { speed = +el.dataset.n; try { localStorage.setItem('shioriReplaySpeed', String(speed)); } catch (e) {} [].forEach.call(box.querySelectorAll('.seg3 button'), function (b) { b.classList.toggle('on', b === el); }); }
    else if (a === 'one') { var p = byPid(el.dataset.id); if (p) one(p); }
    else if (a === 'place') place(pick);
    else if (a === 'here') { var c = pick_map.getCenter(); pick.lat = c.lat; pick.lng = c.lng; var z = pick; keep(z).then(function () { if (box) { one(z); toast('場所を決めました'); } }); }
    else if (a === 'del') {
      if (!confirm('この写真をふりかえりから外しますか？（iPhone の写真アプリの写真は消えません）')) return;
      var id = pick.id; tx('readwrite', function (s) { return s.delete(id); }).then(function () { list = list.filter(function (p) { return p.id !== id; }); if (box) home(); }, function () { toast('外せませんでした'); });
    } else if (a === 'all') {
      if (!confirm('この旅のふりかえりから、写真 ' + list.length + '枚を全部外しますか？（iPhone の写真アプリの写真は消えません）')) return;
      tx('readwrite', function (s) { list.forEach(function (p) { s.delete(p.id); }); }).then(function () { list = []; freeUrls(); if (box) home(); }, function () { toast('外せませんでした'); });
    } else if (a === 'play') start();
    else if (a === 'go') { if (play.end) start(); else if (play.on) pause(); else resume(); }
    else if (a === 'prev') jump(-1);
    else if (a === 'next') jump(1);
  }

  // ===== 再生 =====
  function stop() {
    if (!play) return;
    clearTimeout(play.tm);
    try { play.map.remove(); } catch (e) {}
    if (play.lock) play.lock.release().catch(function () {});
    play = null;
  }
  function start() {
    var pts = placed();
    if (!pts.length) return;
    leaflet().then(function () { if (box) begin(pts); }, function () { toast('電波がないため、地図を出せませんでした'); });
  }
  function begin(pts) {
    stop(); pick = null;
    box.innerHTML = '<div class="pl"><div class="tilt"><div class="gm"></div><svg><path/></svg></div></div><div class="shade a"></div><div class="shade z"></div><div class="clk"><span></span><b></b></div><div class="head"></div><div class="ph"></div>' +
      '<div class="info"><div class="ev"></div><div><small>経過時間</small><b class="el"></b></div><div><small>進んだ距離（おおよそ）</small><b class="km"></b></div></div><div class="src">地図：国土地理院</div><div class="day"></div>' +
      '<div class="ctl"><button type="button" class="rd x" data-fk="home" aria-label="終わる">✕</button><div class="mid"><button type="button" class="rd" data-fk="prev" aria-label="前の写真">⏮&#xFE0E;</button><button type="button" class="rd go" data-fk="go" aria-label="再生・止める">❚❚</button><button type="button" class="rd" data-fk="next" aria-label="次の写真">⏭&#xFE0E;</button></div></div>';
    var m = L.map(q('.gm'), { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0, fadeAnimation: true }).setView([pts[0].la, pts[0].ln], Z);
    L.tileLayer(GSI, { maxZoom: 18, keepBuffer: 4, updateWhenIdle: false, updateWhenZooming: true }).addTo(m);
    play = { map: m, pts: pts, i: 0, on: true, end: false, tm: 0, say: {}, line: [], km: [0], step: null };
    for (var i = 1; i < pts.length; i++) play.km[i] = (pts[i].d === pts[i - 1].d ? play.km[i - 1] : 0) + (pts[i].d === pts[i - 1].d ? dist(pts[i - 1], pts[i]) : 0);
    m.on('move zoom', function () { if (!play) return; if (play.fly) moving(); else draw(); });
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (play) play.lock = l; else l.release(); }, function () {}); } catch (e) {}
    dayCard(0);
  }
  function wait(ms, f) { clearTimeout(play.tm); play.step = f; play.tm = setTimeout(f, ms / speed); }
  function clockAt(s, d) { var x = new Date(s * 1000), t = x.toISOString(); q('.clk span').textContent = label(d); q('.clk b').textContent = hm(t); }
  function elapsed(s, d) { var f = play.pts.filter(function (p) { return p.d === d; })[0], n = Math.max(0, Math.round((s - f.s) / 60)); q('.el').textContent = (n >= 60 ? Math.floor(n / 60) + '時間' : '') + (n % 60) + '分'; }
  function kmText(n) { q('.km').textContent = n >= 10000 ? Math.round(n / 1000) + 'km' : n >= 1000 ? (n / 1000).toFixed(1) + 'km' : Math.round(n / 10) * 10 + 'm'; }
  function status(i) {
    var x = play.pts[i], e = eventAt(x.d, x.p.t);
    clockAt(x.s, x.d); elapsed(x.s, x.d); kmText(play.km[i]); q('.ev').textContent = e ? e.title : '';
  }
  // 線は、地図と同じ面に自分で描く（Leaflet の線は、飛んでいる間は描き直されず、先頭の印から遅れるため）。head＝飛んでいる間の先頭
  function draw(head) {
    var a = play.line.concat(head ? [head] : []), m = play.map;
    q('.tilt path').setAttribute('d', a.length > 1 ? 'M' + a.map(function (x) { var c = m.latLngToContainerPoint(x); return c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join('L') : '');
  }
  // その日の i 番目までの線
  function trail(i) { var x = play.pts[i]; play.line = play.pts.slice(0, i + 1).filter(function (p) { return p.d === x.d; }).map(function (p) { return [p.la, p.ln]; }); draw(); }
  function dayCard(i) {
    var x = play.pts[i], n = days().indexOf(x.d);
    play.i = i; play.fly = false; q('.ph').classList.remove('on');
    play.map.stop(); play.map.setView([x.la, x.ln], Z, { animate: false });
    trail(i); status(i);
    q('.day').innerHTML = '<b>' + (n >= 0 ? (n + 1) + '日目' : esc(S.trip.title)) + '</b><span>' + esc(label(x.d)) + '</span>'; q('.day').classList.add('on');
    wait(1900, function () { q('.day').classList.remove('on'); wait(500, function () { show(i); }); });
  }
  function show(i) {
    var x = play.pts[i], e = eventAt(x.d, x.p.t), ph = q('.ph'), t = '';
    play.i = i; play.fly = false; trail(i); status(i);
    if (e && e.id && !play.say[e.id]) {   // はんこの★とひと言は、その予定の最初の写真に付ける
      var mp = stamps(e);
      t = Object.keys(mp).map(function (k) { return mp[k].star || mp[k].say ? esc(k + ' ' + new Array((mp[k].star || 0) + 1).join('★') + ' ' + mp[k].say) : ''; }).filter(Boolean).join('<br>');
      if (t) play.say[e.id] = 1;
    }
    ph.innerHTML = '<img src="' + url(x.p, 'full') + '" alt="">' + (t ? '<p>' + t + '</p>' : '');
    if (play.pts[i + 1]) new Image().src = url(play.pts[i + 1].p, 'full');
    var im = ph.firstChild, mine = play, up = function () { if (play !== mine || play.i !== i) return; ph.classList.add('on'); if (play.on) wait(t ? 3800 : 2600, function () { next(i); }); else play.step = function () { next(i); }; };
    (im.decode ? im.decode() : Promise.resolve()).then(up, up);
  }
  function next(i) {
    var a = play.pts[i], b = play.pts[i + 1];
    if (!b) return finish();
    q('.ph').classList.remove('on');
    if (a.d !== b.d) return wait(350, function () { dayCard(i + 1); });
    var d = dist(a, b);
    if (d < 12) return wait(300, function () { show(i + 1); });
    wait(300, function () {
      play.i = i + 1; play.fly = { a: a, b: b, d: d, i: i + 1 };
      var sec = Math.max(1.1, Math.min(4.5, 0.9 + Math.log(d / 12) * 0.42)) / speed, mine = play;
      var end = function () { if (play !== mine || !play.fly || play.fly.i !== i + 1) return; if (!play.on) { play.step = end; return; } land(); clearTimeout(play.tm); play.map.setView([b.la, b.ln], Z, { animate: false }); show(i + 1); };
      land(); play.onEnd = end; play.map.on('moveend', end);
      play.step = end; play.tm = setTimeout(function () { play && play.fly && play.map.stop(); end(); }, sec * 1000 + 900);   // 動きが止まったときの保険
      play.map.flyTo([b.la, b.ln], Z, { duration: sec, easeLinearity: 0.5 });
    });
  }
  function land() { if (play.onEnd) play.map.off('moveend', play.onEnd); play.onEnd = null; }
  function moving() {
    var f = play.fly, c = play.map.getCenter(), p = { la: c.lat, ln: c.lng }, r = Math.min(1, dist(f.a, p) / f.d), s = f.a.s + (f.b.s - f.a.s) * r;
    draw(c);
    clockAt(s, f.a.d); elapsed(s, f.a.d); kmText(play.km[f.i - 1] + f.d * r);
  }
  function ctl(on) { q('.ctl').classList.toggle('on', on); q('.go').textContent = play.end ? '↻' : play.on ? '❚❚' : '▶︎'; }
  function pause() {
    if (play.end) return;
    play.on = false; clearTimeout(play.tm);
    if (play.fly) { var i = play.fly.i, p = play.pts[i]; play.fly = false; land(); play.map.stop(); play.map.setView([p.la, p.ln], Z, { animate: false }); play.step = function () { show(i); }; show(i); }
    ctl(true);
  }
  function resume() { if (play.end) return; play.on = true; ctl(false); if (play.step) wait(250, play.step); }
  function jump(n) {
    var i = Math.max(0, Math.min(play.pts.length - 1, (play.end ? play.pts.length : play.i) + n));
    clearTimeout(play.tm); play.end = false; play.on = false; play.fly = false; land(); play.map.stop(); q('.day').classList.remove('on'); q('.head').style.display = '';
    play.map.setView([play.pts[i].la, play.pts[i].ln], Z, { animate: false }); show(i); ctl(true);
  }
  function finish() {
    play.end = true; play.on = false; play.fly = false;
    q('.ph').classList.remove('on'); q('.head').style.display = 'none';
    var ll = play.pts.map(function (p) { return [p.la, p.ln]; }), ws = S.events.filter(function (e) { return Object.keys(stamps(e)).length; }).length;
    play.line = ll; draw();
    var b = L.latLngBounds(ll).pad(1.2);
    play.map.flyToBounds(b, { maxZoom: 16, duration: 2 / speed });
    q('.day').innerHTML = '<b>' + esc(S.trip.title) + '</b><span>写真 ' + play.pts.length + '枚' + (ws ? '・💮 ' + ws + 'か所' : '') + '</span>'; q('.day').style.background = 'rgba(10,18,10,.35)';
    play.tm = setTimeout(function () { if (play) { q('.day').classList.add('on'); ctl(true); } }, 2200 / speed);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && play && play.on) pause(); });

  window.REPLAY = { open: open, _: { exif: exif, placed: placed, get list() { return list; }, get play() { return play; } } };
})();
