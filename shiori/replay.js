// 📷 写真でふりかえる（2026-12-11 本人の希望：YAMAP の3Dリプレイのように、写真を選ぶだけで、地図の上を進みながら写真が出てくる物）
// ・写真はこの端末の中（IndexedDB）にだけ置く。サーバーには送らない（本人が「自分だけでいい」と決めた）。元の写真は変えない
// ・写真の中の「撮った時刻」と「場所」を読んで、時刻の順につなぐ。場所がない写真は、前後の写真の時刻から間の場所を出す
// ・地図は Leaflet（さんぽっどキャストの物を使う）＋国土地理院の空中写真。地図を CSS で傾けて立体風に見せる
// ・「飛ぶ」動き（map.flyTo）の間、先頭の印はいつも地図の真ん中。真ん中の場所を線に足していく
// index.html の関数（S・esc・toast・label・days・parts・stamps・who・close_）を使うので、index.html のあとに読み込む
(function () {
  'use strict';
  var GSI = 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg', Z = 17;
  var box = null, list = [], urls = {}, play = null, pick = null, ad = null;

  // ===== 端末の中の置き場所 =====
  var dbp = null;
  function db() {
    return dbp || (dbp = new Promise(function (ok, ng) {
      var r = indexedDB.open('mt1-shiori-replay', 2);
      r.onupgradeneeded = function () { ['photos', 'inbox', 'video'].forEach(function (n) { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); }); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); dbp = null; }; r.result.onclose = function () { dbp = null; }; ok(r.result); };
      r.onerror = function () { dbp = null; ng(r.error); };
    }));
  }
  function tx(mode, f, st) {
    st = st || 'photos';
    return db().then(function (d) {
      return new Promise(function (ok, ng) {
        var t = d.transaction(st, mode), q = f(t.objectStore(st));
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
    var x = buf.byteLength > 400000 ? exif0(buf.slice(0, 400000)) : null;
    return x && (x.t || x.lat !== null) ? x : exif0(buf);
  }
  function exif0(buf) {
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
  // 1回だけ縮めて、小さい見本はその縮めた絵から作る（大きい写真を2回縮めないので速い）
  function jpg(c, q) { return new Promise(function (ok, ng) { c.toBlob(function (b) { if (b) ok(b); else ng(new Error('blob')); }, 'image/jpeg', q); }); }
  function fit(src, w, h, max) {
    var k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  async function shrink(img) {
    var c = fit(img, img.naturalWidth || img.width, img.naturalHeight || img.height, 1280), t = fit(c, c.width, c.height, 240), b = await Promise.all([jpg(c, 0.82), jpg(t, 0.75)]);
    c.width = c.height = t.width = t.height = 0;
    return b;
  }
  function hash(buf) { var u = new Uint8Array(buf), h = 5381, st = Math.max(1, Math.floor(u.length / 20000)); for (var i = 0; i < u.length; i += st) h = (h * 33 ^ u[i]) >>> 0; return u.length + '-' + h.toString(36); }
  async function shrinkMain(f) {
    var u = URL.createObjectURL(f), img = new Image();
    try { img.src = u; await img.decode(); return await shrink(img); } finally { URL.revokeObjectURL(u); }
  }
  // 写真を縮める仕事を、裏の係（Worker）3人に分ける。iPhone のシミュレーターで、1枚ずつの約4割の時間。できなければ、ふつうの方法（shrinkMain）
  var WSRC = 'onmessage=async function(e){try{var b=await createImageBitmap(e.data,{resizeWidth:1280,resizeQuality:"high",imageOrientation:"from-image"});' +
    'var m=function(s,max){var k=Math.min(1,max/Math.max(s.width,s.height)),c=new OffscreenCanvas(Math.max(1,Math.round(s.width*k)),Math.max(1,Math.round(s.height*k)));c.getContext("2d").drawImage(s,0,0,c.width,c.height);return c};' +
    'var c=m(b,1280),t=m(c,240);b.close();postMessage(await Promise.all([c.convertToBlob({type:"image/jpeg",quality:.82}),t.convertToBlob({type:"image/jpeg",quality:.75})]))}catch(x){postMessage(null)}}';
  var free = [], made = 0;
  function small(f) {
    var w = free.pop();
    if (!w && made < 3 && window.Worker && window.OffscreenCanvas) { try { w = new Worker(URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' }))); made++; } catch (e) { made = 3; } }
    if (!w) return shrinkMain(f);
    return new Promise(function (ok) {
      var to = setTimeout(function () { w.terminate(); made--; ok(null); }, 20000);
      w.onmessage = function (e) { clearTimeout(to); free.push(w); ok(e.data); };
      w.onerror = function () { clearTimeout(to); ok(null); };
      w.postMessage(f);
    }).then(function (r) { return r || shrinkMain(f); });
  }
  async function readOne(f, trip) {
    var buf = await f.arrayBuffer(), id = trip + '|' + hash(buf);
    if (await tx('readonly', function (s) { return s.count(id); })) return 'same';
    var x = exif(buf), b = await (f.size > 200000 ? small(f) : shrinkMain(f)), p = { id: id, trip: trip, t: x.t, lat: x.lat, lng: x.lng, full: b[0], thumb: b[1] };
    await put(p);
    if (S && S.trip.id === trip && !list.some(function (y) { return y.id === id; })) list.push(p);
    return p;
  }
  // 選んだ写真を受け取る。まず元の写真を inbox にしまい（途中で閉じられても続きができる）、3枚ずつ並べて小さくする
  function add(files) {
    if (!files.length) return;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    var trip = S.trip.id, its = files.map(function (f, i) { return { id: Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 7), trip: trip, f: f }; });
    its.forEach(function (it) { it.kept = tx('readwrite', function (s) { return s.put({ id: it.id, trip: trip, f: it.f }); }, 'inbox').catch(function () {}); });
    take(its);
  }
  function take(its) {
    if (ad) { ad.q = ad.q.concat(its); ad.all += its.length; return ad.end; }
    var job = ad = { q: its.slice(), all: its.length, did: 0, n: 0, same: 0, bad: 0, noPlace: 0, noTime: 0, full: false, t0: Date.now() };
    var tell = function () { bar('photo', { text: '📷 写真を入れています ' + job.did + ' / ' + job.all + '枚', pct: job.did / job.all }); };
    var run = async function () {
      while (job.q.length && !job.full) {
        var it = job.q.shift();
        try {
          var r = await readOne(it.f, it.trip);
          if (r === 'same') job.same++; else { job.n++; if (r.lat === null) job.noPlace++; if (!r.t) job.noTime++; }
        } catch (e) { if (e && e.name === 'QuotaExceededError') job.full = true; else job.bad++; }
        if (it.kept) await it.kept;
        await tx('readwrite', function (s) { return s.delete(it.id); }, 'inbox').catch(function () {});
        job.did++; tell();
        if (Date.now() - (job.drew || 0) > 1200) { job.drew = Date.now(); list.sort(byTime); rehome(); }
      }
    };
    flag(); stayOn(); tell();
    job.end = Promise.all([run(), run(), run()]).then(async function () {
      if (job.full) { var rest = job.q; await Promise.all(rest.map(function (it) { return it.kept; })); await tx('readwrite', function (s) { rest.forEach(function (it) { s.delete(it.id); }); }, 'inbox').catch(function () {}); }
      ad = null; list.sort(byTime); flag(); stayOn();
      var m = [job.n + '枚を入れました'];
      if (job.n) m.push('場所が読めた写真 ' + (job.n - job.noPlace) + '枚' + (job.noPlace ? '、読めなかった写真 ' + job.noPlace + '枚' : ''));
      if (job.noTime) m.push('時刻が読めなかった写真 ' + job.noTime + '枚（押して決めてください）');
      if (job.same) m.push('もう入っている写真 ' + job.same + '枚');
      if (job.bad) m.push('開けなかった写真 ' + job.bad + '枚');
      if (job.full) m.push('端末の空きが足りないので、途中でやめました');
      note = m.join('。') + '。'; took = Date.now() - job.t0;
      var done = { text: job.full ? 'スマホの空きが足りません' : '📷 写真 ' + job.n + '枚を入れました', x: function () { bar('photo'); } };
      bar('photo', done); setTimeout(function () { if (bars.photo === done) bar('photo'); }, 5000);
      rehome();
    });
    return job.end;
  }
  var note = '', took = 0;
  // 一覧を開いているときだけ、今の位置のまま描き直す
  function rehome() { var g = q('.pg'); if (!g || pick || play || !q('[data-fk=close]')) return; var y = g.scrollTop; home(); q('.pg').scrollTop = y; if (note && !ad) say(note); }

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
    '#fk label{font-size:13px;color:#6c6c70;display:block;margin:0 4px 10px}' +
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
    '#fk .ctl .sv{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 60px);max-width:340px;margin:0 auto;width:auto;display:none}#fk .ctl.end .sv{display:flex}#fk .info.off{display:none}' +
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
      (ok.length && canVideo() ? '<button type="button" class="bt" data-fk="video">🎬 動画にして保存する</button>' : '') + '<button type="button" class="bt' + (ok.length ? '' : ' pr') + '" data-fk="pick">＋ 写真を選ぶ</button>' +
      (ok.length ? '<div class="seg3">' + [[0.65, 'ゆっくり'], [1, 'ふつう'], [1.7, 'はやい']].map(function (x) { return '<button type="button" data-fk="speed" data-n="' + x[0] + '" class="' + (x[0] === speed ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') +
      '<p class="st">' + (list.length ? '写真 ' + list.length + '枚。押すと、時刻や場所を直したり、外したりできます。' : '旅の写真をまとめて選ぶと、撮った時刻と場所から、地図の上を進むふりかえりを自動で作ります。写真はこのスマホの中にだけ置きます。') + '</p>' +
      (rest.length ? '<h3>時刻が分からない写真</h3><div class="gr">' + rest.map(th).join('') + '</div>' : '') +
      ds.map(function (d) { return '<h3>' + label(d) + '</h3><div class="gr">' + ok.filter(function (p) { return p.t.slice(0, 10) === d; }).map(th).join('') + '</div>'; }).join('') +
      (list.length ? '<p class="st" style="margin-top:18px">動画は音なしです。作っている間も、しおりのほかの画面を見られます。別のアプリに移ると止まり、しおりに戻ると続きから作ります。</p><button type="button" class="bt rm" data-fk="all">写真を全部外す</button>' : '') + '</div></div>';
    findVideo();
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
  var fin = null;
  function choose() {
    if (!fin) {
      fin = document.createElement('input'); fin.type = 'file'; fin.multiple = true; fin.hidden = true;
      // iPhone では heic も書いておく（元の形のまま受け取れると、選んだあとの待ち時間が短い）
      fin.accept = /iPhone|iPad/.test(navigator.userAgent) ? 'image/heic,image/heif,image/jpeg,image/png,image/*' : 'image/*';
      fin.onchange = function () { var fs = [].slice.call(fin.files); fin.value = ''; note = ''; add(fs); };
      document.body.appendChild(fin);
    }
    fin.click();
  }
  function change(ev) {
    var x = ev.target;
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
    if (!a) return;
    if (a === 'close') close();
    else if (a === 'pick') choose();
    else if (a === 'video') { if (el.dataset.ok) saveVideo(); else { note = ''; makeVideo(); } }
    else if (a === 'home') home();
    else if (a === 'speed') { speed = +el.dataset.n; try { localStorage.setItem('shioriReplaySpeed', String(speed)); } catch (e) {} [].forEach.call(box.querySelectorAll('.seg3 button'), function (b) { b.classList.toggle('on', b === el); }); findVideo(); }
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
      '<div class="ctl"><button type="button" class="rd x" data-fk="home" aria-label="終わる">✕</button><div class="mid"><button type="button" class="rd" data-fk="prev" aria-label="前の写真">⏮&#xFE0E;</button><button type="button" class="rd go" data-fk="go" aria-label="再生・止める">❚❚</button><button type="button" class="rd" data-fk="next" aria-label="次の写真">⏭&#xFE0E;</button></div>' + (canVideo() ? '<button type="button" class="bt pr sv" data-fk="video">🎬 動画にして保存する</button>' : '') + '</div>';
    var m = L.map(q('.gm'), { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0, fadeAnimation: true }).setView([pts[0].la, pts[0].ln], Z);
    L.tileLayer(GSI, { maxZoom: 18, keepBuffer: 4, updateWhenIdle: false, updateWhenZooming: true }).addTo(m);
    play = { map: m, pts: pts, i: 0, on: true, end: false, tm: 0, say: {}, line: [], km: [0], step: null };
    for (var i = 1; i < pts.length; i++) play.km[i] = (pts[i].d === pts[i - 1].d ? play.km[i - 1] : 0) + (pts[i].d === pts[i - 1].d ? dist(pts[i - 1], pts[i]) : 0);
    m.on('move zoom', function () { if (!play) return; if (play.fly) moving(); else draw(); });
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (play) play.lock = l; else l.release(); }, function () {}); } catch (e) {}
    findVideo(); dayCard(0);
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
  function ctl(on) { q('.ctl').classList.toggle('on', on); q('.ctl').classList.toggle('end', play.end); q('.info').classList.toggle('off', play.end); q('.go').textContent = play.end ? '↻' : play.on ? '❚❚' : '▶︎'; }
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


  // ===== 上のバー（写真の取り込み・動画づくりの進み具合。ふりかえりを閉じても、しおりの画面の上に出続ける） =====
  var bars = {};
  var BCSS = '#fkbar{position:fixed;left:0;right:0;top:0;z-index:99992;padding-top:env(safe-area-inset-top,0px);background:#007aff;color:#fff;font:600 14px/1.3 -apple-system,"Hiragino Sans",sans-serif}' +
    '#fkbar .rw{position:relative;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 6px 0 16px;max-width:720px;margin:0 auto}#fkbar .rw span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#fkbar .rw u{position:absolute;left:16px;right:16px;bottom:3px;height:3px;border-radius:2px;background:rgba(255,255,255,.3);overflow:hidden}#fkbar .rw u i{display:block;height:100%;background:#fff;width:0}' +
    '#fkbar button{min-height:34px;border-radius:17px;padding:0 14px;background:#fff;color:#007aff;font-weight:700;font-size:14px}#fkbar button.bx{min-width:40px;min-height:40px;padding:0;background:none;color:#fff;font-size:16px}' +
    'html.fkb #app{top:var(--fkb)!important}html.fkb #fk{top:var(--fkb)}html.fkb #fk .pg{padding-top:10px}html.fkb #fk .clk{top:14px}html.fkb #fk .ctl .x{top:12px}';
  // o = { text, pct（0〜1。なければ線を出さない）, go: [ボタンの字, 押したとき], x: ×を押したとき }。o が空なら消す
  function bar(k, o) {
    if (o) bars[k] = o; else delete bars[k];
    var el = document.getElementById('fkbar'), ks = Object.keys(bars), h = document.documentElement;
    if (!ks.length) { if (el) el.remove(); h.classList.remove('fkb'); return; }
    if (!el) {
      if (!document.getElementById('fkbcss')) { var st = document.createElement('style'); st.id = 'fkbcss'; st.textContent = BCSS; document.head.appendChild(st); }
      el = document.createElement('div'); el.id = 'fkbar'; document.body.appendChild(el);
    }
    var shape = JSON.stringify(ks.map(function (n) { var b = bars[n]; return [n, b.go && b.go[0], !!b.x, b.pct === undefined]; }));
    if (el.dataset.shape !== shape) {
      el.dataset.shape = shape; el.textContent = '';
      ks.forEach(function (n) {
        var b = bars[n], r = document.createElement('div'); r.className = 'rw'; r.dataset.k = n;
        r.innerHTML = '<span></span>' + (b.go ? '<button type="button" class="bg">' + esc(b.go[0]) + '</button>' : '') + (b.x ? '<button type="button" class="bx" aria-label="閉じる">✕</button>' : '') + (b.pct === undefined ? '' : '<u><i></i></u>');
        if (b.go) r.querySelector('.bg').onclick = function () { bars[n].go[1](); };
        if (b.x) r.querySelector('.bx').onclick = function () { bars[n].x(); };
        el.appendChild(r);
      });
      h.style.setProperty('--fkb', el.offsetHeight + 'px'); h.classList.add('fkb');
    }
    ks.forEach(function (n) { var r = el.querySelector('[data-k="' + n + '"]'); r.querySelector('span').textContent = bars[n].text; var i = r.querySelector('u i'); if (i) i.style.width = Math.round(bars[n].pct * 100) + '%'; });
  }
  // 画面を開き直したとき、途中の仕事があるかどうかの印（index.html が見て、このファイルを読み込む）
  function flag() { try { if (ad || vd) localStorage.setItem('shioriReplayJob', '1'); else localStorage.removeItem('shioriReplayJob'); } catch (e) {} }
  var awake = null;
  function stayOn() { try { if ((ad || vd) && !awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { awake = l; l.addEventListener('release', function () { awake = null; }); if (!ad && !vd) l.release(); }, function () {}); else if (!ad && !vd && awake) awake.release().catch(function () {}); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) stayOn(); });

  // ===== 動画づくり =====
  // 画面を録るのではなく、1コマずつ描いて VideoEncoder に渡すので、再生の時間より速い。写真が止まっている間は描き直さず、コマも減らす
  // 場面（写真1枚ぶん）ごとに端末へしまう。閉じられても、次に開いたときに、できている場面の続きから作る
  // 地図は国土地理院の画像を WebGL で傾けて描く（再生の画面の CSS と同じ傾き・同じ奥行き）
  var W = 720, H = 1280, VZ = Z + Math.log2(W / 375), vd = null, mp4 = null;
  var TH = 46 * Math.PI / 180, CO = Math.cos(TH), SI = Math.sin(TH), PD = 1.25 * H, OY = 0.3 * H, CY = 0.62 * H;
  function canVideo() { return !!(window.VideoEncoder && window.VideoFrame && window.createImageBitmap); }
  function mx(ln) { return (ln + 180) / 360; }
  function my(la) { var s = Math.sin(la * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }
  function vsig(pts) {
    var ev = S.events.map(function (e) { return [e.day, e.start, e.title, stamps(e)]; }), s = JSON.stringify([2, speed, S.trip.title, S.trip.start, pts.map(function (x) { return [x.p.id, x.p.t, x.la, x.ln]; }), ev]), h = 5381;
    for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '-' + s.length;
  }
  function breathe() { return new Promise(function (ok) { var c = new MessageChannel(); c.port1.onmessage = function () { c.port1.close(); ok(); }; c.port2.postMessage(0); }); }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function seen() { return document.hidden ? new Promise(function (ok) { var f = function () { if (!document.hidden) { document.removeEventListener('visibilitychange', f); ok(); } }; document.addEventListener('visibilitychange', f); }) : Promise.resolve(); }

  // ---- 描く道具（地図・絵・エンコーダー）。裏に回って壊れたら、まるごと作り直す ----
  function tools(job) {
    var T = { tex: new Map(), bad: null, out: [], desc: null }, gc = document.createElement('canvas'), cv = document.createElement('canvas');
    gc.width = cv.width = W; gc.height = cv.height = H;
    var gl = gc.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }), g = cv.getContext('2d', { alpha: false });
    if (!gl) throw new Error('webgl');
    gc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); T.bad = new Error('gl'); });
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;uniform vec4 q;uniform vec4 k;uniform vec4 m;varying vec2 v;void main(){v=a;vec2 p=q.xy+a*q.zw;float w=1.-p.y*k.x;float ys=m.y*w+m.z+p.y*k.y;gl_Position=vec4(p.x*2./m.x,w-ys*2./m.w,0.,w);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, 'a'), uq = gl.getUniformLocation(pr, 'q');
    gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    gl.uniform4f(gl.getUniformLocation(pr, 'k'), SI / PD, CO, 0, 0); gl.uniform4f(gl.getUniformLocation(pr, 'm'), W, OY, CY - OY, H);
    gl.viewport(0, 0, W, H); gl.clearColor(0.2, 0.27, 0.18, 1);
    T.gl = gl; T.cv = cv; T.g = g;
    // 見えている地図のマス目
    function view(c, f) {
      var L = Math.max(2, Math.min(18, Math.round(c.z))), n = Math.pow(2, L), px = 256 * Math.pow(2, c.z - L), x0 = c.x * n, y0 = c.y * n;
      for (var y = Math.floor(y0 - 1.2 * H / px); y <= Math.floor(y0 + 0.36 * H / px); y++) {
        var top = (y - y0) * px, half = W / 2 * (1 - Math.min(0, top) * SI / PD) + 4;
        for (var x = Math.floor(x0 - half / px); x <= Math.floor(x0 + half / px); x++) if (y >= 0 && y < n && x >= 0 && x < n) f(L + '/' + x + '/' + y, (x - x0) * px, top, px);
      }
    }
    T.view = view;
    function one(k) {
      var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, 12000);
      return fetch(GSI.replace('{z}/{x}/{y}', k), { signal: ac.signal }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { return b && createImageBitmap(b); }).then(function (im) {
        clearTimeout(to);
        if (T.bad || !im) { T.tex.set(k, null); return; }
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); im.close();
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        T.tex.set(k, t);
      }, function () { clearTimeout(to); T.tex.delete(k); });
    }
    // これから映る地図を先に読む（8つずつ）。古い物は片づける
    T.need = async function (cams) {
      var want = new Set();
      cams.forEach(function (c) { view(c, function (k) { want.add(k); }); });
      if (T.tex.size + want.size > 320) T.tex.forEach(function (t, k) { if (!want.has(k) && T.tex.size > 120) { if (t) gl.deleteTexture(t); T.tex.delete(k); } });
      for (var round = 0; round < 2; round++) {
        var a = Array.from(want).filter(function (k) { return !T.tex.has(k); });
        var run = async function () { while (a.length) { if (job.stop) return; await one(a.pop()); } };
        await Promise.all([run(), run(), run(), run(), run(), run(), run(), run()]);
      }
    };
    var sa = g.createLinearGradient(0, 0, 0, H * 0.3), sz = g.createLinearGradient(0, H * 0.74, 0, H);
    sa.addColorStop(0, 'rgba(10,18,10,.92)'); sa.addColorStop(0.2, 'rgba(10,18,10,.92)'); sa.addColorStop(1, 'rgba(10,18,10,0)');
    sz.addColorStop(0, 'rgba(10,18,10,0)'); sz.addColorStop(0.7, 'rgba(10,18,10,.85)'); sz.addColorStop(1, 'rgba(10,18,10,.85)');
    var F = '-apple-system,"Hiragino Sans",sans-serif';
    function text(s, x, y, size, w, al2, max) {
      g.font = w + ' ' + size + 'px ' + F; g.textAlign = al2; g.fillStyle = '#fff'; s = String(s || '');
      if (max && g.measureText(s).width > max) { var a = Array.from(s); while (a.length && g.measureText(a.join('') + '…').width > max) a.pop(); s = a.join('') + '…'; }
      g.fillText(s, x, y);
    }
    function wrap(s, max) { var out = [], l = ''; Array.from(s).forEach(function (c) { if (g.measureText(l + c).width > max) { out.push(l); l = c; } else l += c; }); if (l) out.push(l); return out; }
    function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
    function route(c, pts) {
      if (pts.length < 2) return;
      var n = 256 * Math.pow(2, c.z), a = pts.map(function (p) { return [(p[0] - c.x) * n, (p[1] - c.y) * n]; }), lim = 0.8 * PD / SI;
      g.beginPath();
      for (var i = 1; i < a.length; i++) {
        var p = a[i - 1], q2 = a[i];
        if (p[1] > lim && q2[1] > lim) continue;
        var cut = function (u, v) { if (u[1] <= lim) return u; var r = (lim - v[1]) / (u[1] - v[1]); return [v[0] + (u[0] - v[0]) * r, lim]; };
        [cut(p, q2), cut(q2, p)].forEach(function (u, j) { var w = 1 - u[1] * SI / PD, X = W / 2 + u[0] / w, Y = OY + (CY - OY + u[1] * CO) / w; if (j) g.lineTo(X, Y); else g.moveTo(X, Y); });
      }
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#34e0ff'; g.stroke();
    }
    T.draw = function (f) {
      if (T.bad) throw T.bad;
      gl.clear(gl.COLOR_BUFFER_BIT);
      view(f.cam, function (k, x, y, px) { var t = T.tex.get(k); if (!t) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform4f(uq, x, y, px, px); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      g.globalAlpha = 1; g.drawImage(gc, 0, 0);
      route(f.cam, f.line);
      g.fillStyle = sa; g.fillRect(0, 0, W, H * 0.3); g.fillStyle = sz; g.fillRect(0, H * 0.74, W, H * 0.26);
      if (!f.end) { g.beginPath(); g.arc(W / 2, CY, 23, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(W / 2, CY, 15, 0, 7); g.fillStyle = '#0a84ff'; g.fill(); }
      if (!f.end) {
        text(f.date, W / 2, 62, 27, 400, 'center'); text(f.time, W / 2, 124, 60, 700, 'center');
        text(f.ev, 36, H - 136, 32, 700, 'left', W - 72);
        text('経過時間', 36, H - 92, 23, 400, 'left'); text(f.el, 36, H - 48, 40, 700, 'left');
        text('進んだ距離（おおよそ）', W / 2 + 10, H - 92, 23, 400, 'left'); text(f.km, W / 2 + 10, H - 48, 40, 700, 'left');
      }
      g.globalAlpha = 0.8; text('地図：国土地理院', W - 20, H - 14, 19, 400, 'right'); g.globalAlpha = 1;
      if (f.ph && f.pa > 0) {
        var k2 = Math.min(W * 0.76 / f.ph.width, H * 0.4 / f.ph.height), w2 = Math.round(f.ph.width * k2), h2 = Math.round(f.ph.height * k2), ls = [];
        g.font = '400 28px ' + F;
        (f.cap || []).forEach(function (s) { ls = ls.concat(wrap(s, w2 - 24)); });
        var ch = ls.length ? ls.length * 38 + 18 : 0, s2 = 0.2 + 0.8 * f.pa, bw = w2 + 16, bh = h2 + 16 + ch;
        g.save(); g.globalAlpha = Math.min(1, f.pa); g.translate(W / 2, CY - 42); g.scale(s2, s2);
        g.fillStyle = '#fff'; rr(-bw / 2, -bh - 16, bw, bh, 34); g.fill(); g.beginPath(); g.moveTo(-18, -17); g.lineTo(18, -17); g.lineTo(0, 0); g.fill();
        g.save(); rr(-w2 / 2, -bh - 8, w2, h2, 28); g.clip(); g.drawImage(f.ph, -w2 / 2, -bh - 8, w2, h2); g.restore();
        g.fillStyle = '#1c1c1e'; g.textAlign = 'left'; g.font = '400 28px ' + F; ls.forEach(function (l, i) { g.fillText(l, -w2 / 2 + 12, -bh - 8 + h2 + 34 + i * 38); });
        g.restore();
      }
      if (f.card && f.ca > 0) { g.globalAlpha = f.ca; g.fillStyle = f.end ? 'rgba(10,18,10,.4)' : 'rgba(10,18,10,.72)'; g.fillRect(0, 0, W, H); text(f.card[0], W / 2, H / 2 - 12, 62, 700, 'center', W - 60); text(f.card[1], W / 2, H / 2 + 46, 33, 400, 'center', W - 60); g.globalAlpha = 1; }
    };
    var enc = new VideoEncoder({
      output: function (ch, meta) {
        if (meta && meta.decoderConfig && meta.decoderConfig.description) { var d = meta.decoderConfig.description; T.desc = d.buffer ? new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)) : new Uint8Array(d.slice(0)); }
        var b = new Uint8Array(ch.byteLength); ch.copyTo(b); T.out.push({ b: b, key: ch.type === 'key', t: ch.timestamp });
      },
      error: function (e) { T.bad = e || new Error('encoder'); }
    });
    enc.configure(job.conf);
    T.ts = 0; T.enc = enc;
    T.emit = async function (ticks, key) {
      while (enc.encodeQueueSize > 8 && !T.bad) await sleep(3);
      if (T.bad) throw T.bad;
      var us = Math.round(ticks / 90 * 1000), fr = new VideoFrame(cv, { timestamp: T.ts, duration: us });
      T.ts += us;
      try { enc.encode(fr, { keyFrame: key }); } finally { fr.close(); }
      var now = performance.now();
      if (now - (T.last || 0) > 24) { await breathe(); T.last = performance.now(); }   // 画面の操作が重くならないように、こまめにゆずる
    };
    T.end = function () { T.bad = T.bad || new Error('end'); try { if (enc.state !== 'closed') enc.close(); } catch (e) {} T.tex.clear(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); gc.width = cv.width = 1; };
    return T;
  }
  // 2つの場所の間の飛び方（遠いときは、いったん引いてから寄る）
  function fly(a, b) {
    var w0 = H / Math.pow(2, a.z), w1 = H / Math.pow(2, b.z), dx = (b.x - a.x) * 256, dy = (b.y - a.y) * 256, d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
    if (d < w0 * 1e-4) return function (t) { return { x: a.x, y: a.y, z: a.z + (b.z - a.z) * t }; };
    var r = Math.SQRT2, b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (4 * w0 * d), b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (4 * w1 * d), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), L = (r1 - r0) / r;
    return function (t) {
      var s = t * L, u = w0 / (2 * d) * (Math.cosh(r0) * Math.tanh(r * s + r0) - Math.sinh(r0)), w = w0 * Math.cosh(r0) / Math.cosh(r * s + r0);
      return { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), z: Math.log2(H / w), u: u };
    };
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  function elTxt(m) { m = Math.max(0, Math.round(m / 60)); return (m >= 60 ? Math.floor(m / 60) + '時間' : '') + (m % 60) + '分'; }
  function kmTxt(n) { return n >= 10000 ? Math.round(n / 1000) + 'km' : n >= 1000 ? (n / 1000).toFixed(1) + 'km' : Math.round(n / 10) * 10 + 'm'; }

  // 1場面（i 枚目の写真。i が枚数と同じなら最後の全体の画面）を描く
  async function scene(T, J, i) {
    var pts = J.pts, n = pts.length, F1 = 3000, first = true;
    var put1 = async function (f, ticks, still) { if (!still) T.draw(f); if (J.job.stop) throw new Error('stop'); await T.emit(ticks, first); first = false; };
    var roll = async function (sec, mk) { var k = Math.max(1, Math.round(sec * 30 / J.speed)); for (var j = 1; j <= k; j++) await put1(mk(j / k), F1); };
    var hold = async function (sec) { var k = Math.max(1, Math.round(sec * 10 / J.speed)); for (var j = 0; j < k; j++) await put1(null, F1 * 3, true); };
    var cam = function (p) { return { x: mx(p.ln), y: my(p.la), z: VZ }; };
    if (i === n) {
      var xs = pts.map(function (p) { return mx(p.ln); }), ys = pts.map(function (p) { return my(p.la); }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var zz = Math.min(VZ - 1, Math.log2(0.75 * W / 256 / Math.max(x1 - x0, 1e-9)), Math.log2(0.5 * H / 256 / Math.max(y1 - y0, 1e-9)));
      var path = fly(cam(pts[n - 1]), { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(3, zz) }), all = pts.map(function (p) { return [mx(p.ln), my(p.la)]; });
      await T.need([0, .25, .5, .75, .9, 1].map(path));
      var fin = function (t, ca) { return { cam: path(ease(t)), line: all, end: true, card: [J.title, '写真 ' + n + '枚' + (J.went ? '・💮 ' + J.went + 'か所' : '')], ca: ca }; };
      await roll(2, function (t) { return fin(t, 0); }); await hold(0.4); await roll(0.4, function (t) { return fin(1, t); }); await hold(2.8);
      return;
    }
    var x = pts[i], prev = pts[i - 1], same = prev && prev.d === x.d, day = pts.filter(function (p) { return p.d === x.d; }), f0 = day[0], e = eventAt(x.d, x.p.t);
    var done = pts.slice(0, i + 1).filter(function (p) { return p.d === x.d; }).map(function (p) { return [mx(p.ln), my(p.la)]; });
    var km = 0; for (var j = 1; j < day.length && day[j - 1] !== x; j++) km += dist(day[j - 1], day[j]);
    var st = function (c, s, dk, line, ev) { return { cam: c, line: line, date: label(x.d), time: hm(new Date(s * 1000).toISOString()), el: elTxt(s - f0.s), km: kmTxt(dk), ev: ev ? ev.title : '' }; };
    var here = function (o) { return Object.assign(st(cam(x), x.s, km, done, e), o); };
    var ph = await createImageBitmap(x.p.full), cap = [];
    if (e && e.id && J.capAt[e.id] === i) { var mp = stamps(e); cap = Object.keys(mp).filter(function (k) { return mp[k].star || mp[k].say; }).map(function (k) { return k + ' ' + new Array((mp[k].star || 0) + 1).join('★') + ' ' + mp[k].say; }); }
    try {
      if (!same) {
        await T.need([cam(x)]);
        var num = days().indexOf(x.d), card = [num >= 0 ? (num + 1) + '日目' : J.title, label(x.d)];
        await put1(here({ card: card, ca: 1 }), F1); await hold(1.6); await roll(0.5, function (t) { return here({ card: card, ca: 1 - t }); }); await hold(0.2);
      } else {
        var D = dist(prev, x);
        if (D >= 12) {
          var way = fly(cam(prev), cam(x)), pe = eventAt(prev.d, prev.p.t), old = done.slice(0, -1), cams = [];
          for (j = 0; j <= 20; j++) cams.push(way(j / 20));
          await T.need(cams);
          await roll(Math.max(1.1, Math.min(4.5, 0.9 + Math.log(D / 12) * 0.42)), function (t) { var c = way(ease(t)), u = Math.max(0, Math.min(1, c.u === undefined ? t : c.u)); return st(c, prev.s + (x.s - prev.s) * u, km - D + D * u, old.concat([[c.x, c.y]]), pe); });
        } else await T.need([cam(x)]);
      }
      await roll(0.35, function (t) { var q1 = 1 - t; return here({ ph: ph, cap: cap, pa: 1 + 1.4 * q1 * q1 * -q1 + 0.4 * q1 * q1 }); });
      T.draw(here({ ph: ph, cap: cap, pa: 1 }));
      await hold(cap.length ? 3.6 : 2.4);
      await roll(0.25, function (t) { return here({ ph: ph, cap: cap, pa: 1 - t }); });
    } finally { ph.close(); }
  }

  // ---- MP4 の形にまとめる ----
  function mux(desc, scs) {
    function u32(n) { return [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255]; }
    function u16(n) { return [n >> 8 & 255, n & 255]; }
    function str(s) { return s.split('').map(function (c) { return c.charCodeAt(0); }); }
    function cat(a) { var n = 0; a.forEach(function (x) { n += x.length; }); var o = new Uint8Array(n), p = 0; a.forEach(function (x) { o.set(x, p); p += x.length; }); return o; }
    function bx(t) { var b = cat([].slice.call(arguments, 1)); return cat([u32(b.length + 8), str(t), b]); }
    var Z4 = [0, 0, 0, 0], sm = [], tot = 0, bytes = 0;
    scs.forEach(function (s) { s.s.forEach(function (x) { sm.push(x); tot += x[1]; bytes += x[0]; }); });
    var MX = [].concat(u32(65536), Z4, Z4, Z4, u32(65536), Z4, Z4, Z4, u32(0x40000000));
    var runs = []; sm.forEach(function (x) { var l = runs[runs.length - 1]; if (l && l[1] === x[1]) l[0]++; else runs.push([1, x[1]]); });
    var keys = []; sm.forEach(function (x, i) { if (x[2]) keys.push(i + 1); });
    var flat = function (a) { return [].concat.apply([], a); };
    function moov(base) {
      var off = base, co = scs.map(function (s) { var o = off; s.s.forEach(function (x) { off += x[0]; }); return o; });
      var avc1 = bx('avc1', Z4, [0, 0, 0, 1], Z4, Z4, Z4, Z4, u16(W), u16(H), u32(0x480000), u32(0x480000), Z4, [0, 1], new Uint8Array(32), [0, 24, 255, 255], bx('avcC', desc), bx('colr', str('nclx'), [0, 1, 0, 1, 0, 1, 0]));
      var stbl = bx('stbl', bx('stsd', Z4, u32(1), avc1), bx('stts', Z4, u32(runs.length), flat(runs.map(function (r) { return u32(r[0]).concat(u32(r[1])); }))), bx('stss', Z4, u32(keys.length), flat(keys.map(u32))),
        bx('stsc', Z4, u32(scs.length), flat(scs.map(function (s, i) { return u32(i + 1).concat(u32(s.s.length), u32(1)); }))), bx('stsz', Z4, Z4, u32(sm.length), flat(sm.map(function (x) { return u32(x[0]); }))), bx('stco', Z4, u32(co.length), flat(co.map(u32))));
      var mdia = bx('mdia', bx('mdhd', Z4, Z4, Z4, u32(90000), u32(tot), [0x55, 0xc4, 0, 0]), bx('hdlr', Z4, Z4, str('vide'), new Uint8Array(12), str('Video'), [0]), bx('minf', bx('vmhd', [0, 0, 0, 1], new Uint8Array(8)), bx('dinf', bx('dref', Z4, u32(1), bx('url ', [0, 0, 0, 1]))), stbl));
      return bx('moov', bx('mvhd', Z4, Z4, Z4, u32(90000), u32(tot), u32(65536), [1, 0, 0, 0], new Uint8Array(8), MX, new Uint8Array(24), u32(2)),
        bx('trak', bx('tkhd', [0, 0, 0, 3], Z4, Z4, u32(1), Z4, u32(tot), new Uint8Array(16), MX, u32(W * 65536), u32(H * 65536)), mdia));
    }
    var ft = bx('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), m = moov(0), head = ft.length + m.length + 8;
    m = moov(head);
    return new Blob([ft, m, cat([u32(bytes + 8), str('mdat')])].concat(scs.map(function (s) { return s.data; })), { type: 'video/mp4' });
  }

  // ---- 全体の流れ ----
  async function makeVideo() {
    if (vd) return;
    if (!canVideo()) { toast('このスマホでは作れません。iPhone の「画面収録」を使ってください'); return; }
    var job = vd = { trip: S.trip.id, stop: false, t0: Date.now() }, err = null;
    var tell = function (t, p) { bar('video', { text: t, pct: p, x: function () { if (confirm('動画づくりをやめますか？')) job.stop = true; } }); };
    tell('🎬 動画の準備をしています', 0); flag(); stayOn(); drawBtn();
    var T = null, saved = false;
    try {
      var pts = placed().map(function (x) { return Object.assign({}, x); }), sg = vsig(pts), n = pts.length, J = { job: job, pts: pts, speed: speed, title: S.trip.title, went: S.events.filter(function (e) { return Object.keys(stamps(e)).length; }).length, capAt: {} };
      if (!n) throw new Error('stop');
      pts.forEach(function (x, i) { var e = eventAt(x.d, x.p.t); if (e && e.id && J.capAt[e.id] === undefined) J.capAt[e.id] = i; });
      job.conf = { width: W, height: H, bitrate: 5000000, framerate: 30, latencyMode: 'realtime', avc: { format: 'avc' } };
      for (var cs = ['avc1.42E01F', 'avc1.42001F', 'avc1.4D401F', 'avc1.42E028'], c = 0, ok = false; c < cs.length && !ok; c++) { job.conf.codec = cs[c]; try { ok = (await VideoEncoder.isConfigSupported(job.conf)).supported; } catch (e) {} }
      if (!ok) throw new Error('この端末では動画を作れません');
      var pre = job.trip + '|' + sg + '|', kept = {}, desc = null;
      var olds = await tx('readonly', function (s) { return s.getAllKeys(); }, 'video');
      var drop = olds.filter(function (k) { return k.indexOf(job.trip + '|') === 0 && k.indexOf(pre) !== 0; });
      if (drop.length) await tx('readwrite', function (s) { drop.forEach(function (k) { s.delete(k); }); }, 'video');
      mp4 = null;
      for (c = 0; c <= n; c++) if (olds.indexOf(pre + c) >= 0) { var r = await tx('readonly', function (s) { return s.get(pre + c); }, 'video'); kept[c] = r; desc = desc || r.desc; }
      try { localStorage.setItem('shioriReplayVideo', JSON.stringify([job.trip, sg])); } catch (e) {}
      for (var i = 0, tries = 0; i <= n;) {
        tell('🎬 動画を作っています ' + Math.round(i / (n + 1) * 100) + '%', i / (n + 1));
        if (kept[i]) { i++; continue; }
        await seen();
        if (job.stop) throw new Error('stop');
        try {
          if (!T) T = tools(job);
          T.out = [];
          var ticks = [], em = T.emit0 || (T.emit0 = T.emit);
          T.emit = function (tk, key) { ticks.push(tk); return em(tk, key); };
          await scene(T, J, i);
          await T.enc.flush();
          if (T.bad) throw T.bad;
          if (T.out.length !== ticks.length || !T.out[0].key) throw new Error('frames');
          if (desc && T.desc && !(desc.length === T.desc.length && desc.every(function (v, a) { return v === T.desc[a]; }))) { kept = {}; desc = T.desc; if (++tries > 4) throw new Error('desc'); i = 0; continue; }
          desc = desc || T.desc;
          if (!desc) throw new Error('desc');
          var rec = { id: pre + i, desc: desc, data: await new Blob(T.out.map(function (x) { return x.b; })).arrayBuffer(), s: T.out.map(function (x, a) { return [x.b.length, ticks[a], x.key ? 1 : 0]; }) };
          await tx('readwrite', function (s) { return s.put(rec); }, 'video');
          kept[i] = rec; i++; tries = 0;
        } catch (e) {
          if (e.message === 'stop') throw e;
          err = e; if (T) T.end(); T = null;
          if (!document.hidden && ++tries > 4) throw e;
          await sleep(400);
        }
      }
      tell('🎬 動画をまとめています', 1);
      var list2 = []; for (c = 0; c <= n; c++) list2.push(kept[c]);
      var blob = mux(desc, list2), fin = { id: job.trip + '|' + sg + '|mp4', sig: sg, blob: blob };
      await tx('readwrite', function (s) { for (var z = 0; z <= n; z++) s.delete(pre + z); return s.put(fin); }, 'video');
      mp4 = { trip: job.trip, sig: sg, blob: blob, sec: (Date.now() - job.t0) / 1000 }; saved = true;
    } catch (e) {
      err = e; if (e.message !== 'stop') console.warn('動画', e);
    }
    if (T) T.end();
    vd = null; try { localStorage.removeItem('shioriReplayVideo'); } catch (e) {}
    flag(); stayOn();
    if (saved) bar('video', { text: '🎬 動画ができました', go: ['保存する', saveVideo], x: function () { bar('video'); } });
    else if (job.stop || err && err.message === 'stop') bar('video');
    else bar('video', { text: err && err.name === 'QuotaExceededError' ? 'スマホの空きが足りません' : '動画を作れませんでした', go: ['もう一度', function () { if (S.trip.id === job.trip) makeVideo(); }], x: function () { bar('video'); } });
    drawBtn();
  }
  function drawBtn() { var b = q('[data-fk=video]'); if (!b) return; var ok = mp4 && mp4.trip === S.trip.id && mp4.sig === vsig(placed()); b.disabled = !!vd; b.textContent = vd ? '🎬 動画を作っています…' : ok ? '🎬 できた動画を保存する' : '🎬 動画にして保存する'; b.dataset.ok = ok && !vd ? '1' : ''; }
  async function findVideo() {
    var trip = S.trip.id, id = trip + '|' + vsig(placed()) + '|mp4';
    try { var r = await tx('readonly', function (s) { return s.get(id); }, 'video'); if (r && S.trip.id === trip) mp4 = { trip: trip, sig: r.sig, blob: r.blob }; } catch (e) {}
    drawBtn();
  }
  function saveVideo() {
    if (!mp4) return;
    var f = new File([mp4.blob], 'furikaeri.mp4', { type: 'video/mp4' });
    if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f] }).then(function () { bar('video'); }, function (e) { if (e.name !== 'AbortError') toast('保存の画面を開けませんでした。もう一度押してください'); });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = S.trip.title + 'のふりかえり.mp4'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); bar('video');
  }
  // 画面を開き直したとき：途中の写真と動画の続きをする
  async function resume() {
    for (var i = 0; i < 60 && !(window.S && S.trip); i++) await sleep(500);
    if (!S || !S.trip) return;
    try { await load(); } catch (e) { return; }
    try {
      var left = await tx('readonly', function (s) { return s.getAll(); }, 'inbox');
      if (left.length && !ad) await take(left);
      var v = JSON.parse(localStorage.getItem('shioriReplayVideo') || 'null');
      if (v && v[0] === S.trip.id && !vd) return makeVideo();
    } catch (e) {}
    if (!vd && !localStorage.getItem('shioriReplayVideo')) flag();
  }

  window.REPLAY = { open: open, resume: resume, _: { add: add, makeVideo: makeVideo, get mp4() { return mp4; }, get vd() { return vd; }, get took() { return took; }, exif: exif, placed: placed, get list() { return list; }, get play() { return play; } } };
})();
