/* 生活改善帳（6つのアプリを1つにまとめたアプリ）— 各アプリの画面の最初に読む共通の部品。
   1. 通信先をまとめたサーバーに向け、どのアプリからの通信かの印（app）を付ける
   2. この端末の保存場所（localStorage・キャッシュ）をこのアプリ用に分ける（元の6アプリと同じ katekg.github.io にあるので、混ざらないように）
   3. 合言葉は6アプリで1つを共有する。誰として開いているか（🧑🏻／👩🏼）を覚える
   4. 入口に戻るボタンを、スマホ／パソコン切り替えアイコンの横に出す
   各アプリの画面のコードは、本番のものをそのまま使う。 */
(function () {
  'use strict';
  // 2026-12-14（本人の希望・iPhone 17の画面写真）: 画面の上に黒い島がある機種（iPhone 15・17）は、時計の所の下にiPhoneがかけるうすいかすみが、上のタブの段の上半分まで届く。
  //   この2機種だけ、上の安全な場所（--mtsat）を34px深く見せて、タブの段と各アプリの中身をかすみより下に下げる。全アプリの CSS は env(safe-area-inset-top) の代わりに var(--mtsat) を使う
  try { (function () { var w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height); var di = (/iPhone/.test(navigator.userAgent) && (w + 'x' + h === '393x852' || w + 'x' + h === '402x874')) || window.localStorage.getItem('mtDItest') === '1'; var pr = document.createElement('div'); pr.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden'; document.documentElement.appendChild(pr); var tl = pr.offsetHeight > 0; pr.remove(); if (tl) document.documentElement.classList.add('mtTL'); document.documentElement.style.setProperty('--mtsat', 'max(env(safe-area-inset-top,0px), 1px)'); document.documentElement.style.setProperty('--mtsatx', '0px'); if (di) { document.documentElement.classList.add('mtDI'); var st = document.createElement('style'); st.textContent = 'html.mtDI.mtTL #mtTop nav:not(#_):not(#_):not(#_){background:linear-gradient(#fff 0,#fdfdfe 8px,#fafafb 16px,#f9f9fa 22px,#f7f7f9 28px)!important}'; (document.head || document.documentElement).appendChild(st); } })(); } catch (e) { }
  var cur = document.currentScript;
  var APP = (cur && cur.getAttribute('data-app')) || 'home';
  // data-face：見せ方だけ別のアプリにする印（例：消耗品帳は、データとサーバーは家計予算帳のまま、柱・切り替え・使い方では別のアプリとして出す）
  var FACE = (cur && cur.getAttribute('data-face')) || APP;
  var ROOT = cur ? cur.src.replace(/shim\.js.*$/, '') : './';
  // ---- 字の形をUDのゴシック体にそろえる（入口と全アプリ共通・2026-12-08 ユーザー決定）----
  // Google Fonts の「BIZ UDPGothic」（モリサワ・無料）を、ここから1回だけ読み込む。読み込めない間・読み込めないときは、今までの字（端末の字）で出る（display=swap）。
  // 画面を出すのを待たせないよう、スタイルシートは「印刷用」として読み始め、読めたら画面用に切り替える。字のファイルは sw.js が端末に覚える（2回目からは電波が弱くてもすぐ出る）。
  // 数字だけは等幅の「BIZ UDGothic」にする（BIZ UDPGothic は「1」だけ幅が細く、金額のけたが縦にそろわないため）。数字10文字ぶんだけを読み込む（text=）。
  // 字を変えたくない所ができたら、その要素に class="mt-nofont" を付ける
  // 2026-12-17（本人「ウェブ版をアプリ版の見た目と同じに」）: ライフブックと同じ iPhone の字（端末の字）にした。字のファイルを読まないので、開くのも速くなる
  var FONT = '-apple-system,BlinkMacSystemFont,"Hiragino Sans","Hiragino Kaku Gothic ProN",sans-serif';
  try {
    var hd = document.head || document.documentElement;
    var fst = document.createElement('style'); fst.textContent = '*:not(.mt-nofont){font-family:' + FONT + '!important}html{font-variant-numeric:tabular-nums}'
      // アプリを開くとき・移るとき、一瞬白くならずに前の画面からふわっと変わる（対応している端末だけ。iPhoneは iOS 18.2 から）。動きを減らす設定の人には出さない
      // 2026-12-13（本人の希望・Safariのタブの切り替えの動画）: 前のアプリの画面を上に重ねたまま0.3秒でうすくし、下で新しいアプリの画面が出てくる（白い間をはさまない）
      + '@view-transition{navigation:auto}::view-transition-group(root){animation-duration:.3s}::view-transition-old(root){z-index:1;mix-blend-mode:normal;animation:mtVOut .3s cubic-bezier(.4,0,.6,1) both}::view-transition-new(root){mix-blend-mode:normal;animation:none}@keyframes mtVOut{from{opacity:1}to{opacity:0}}'
      // 上のアプリのタブは、移る間もふわっと消えずに、そのまま残す（2026-12-12 本人の希望）
      + 'html:not(.mtVT)::view-transition-old(mt-nav),html:not(.mtVT)::view-transition-new(mt-nav){animation:none}html:not(.mtVT)::view-transition-old(mt-nav){display:none}' + 'html:not(.pc) #mtTop{view-transition-name:mt-top}::view-transition-old(mt-top),::view-transition-new(mt-top){animation:none}::view-transition-old(mt-top){display:none}'; hd.appendChild(fst);
  } catch (e) { }
  // ---- 細い画面ではパソコン版を効かせない（入口と全アプリ共通・2026-12-08）----
  // iPhone でパソコン版の印を押してしまうと、横に並べる作りが入りきらず、字や枠が重なっていた。
  // 各アプリは <html> に pc の印を付けてパソコン版にするので、幅が PCMIN 未満の間はその印を付けさせない（＝スマホ版の形のまま）。
  // 選んだ「パソコン版」は覚えたままなので、広い画面で開けばパソコン版になる。細い間は上に小さく知らせ、「スマホ版にする」で選び直せる
  /* 2026-12-09: パソコン版は左にアプリの一覧（196px）が付き、各アプリの横並びは中身900px以上が前提。窓が700〜1100pxだと中身がつぶれた（献立・日々記録帳）ので、1100px未満はスマホ版の形にする。入口は一覧が無いので700のまま */
  var PCMIN = APP === 'home' ? 700 : 1100, pcWant = false, pcBarOff = false, pcBarGone = false, pcBarT = 0;
  try { pcBarOff = window.sessionStorage.getItem('mtPcBarOff') === '1'; } catch (e) { }
  function pcNarrow() { return window.innerWidth < PCMIN; }
  // 2026-12-09: 細い画面では切り替えの印ごと隠すことにしたので、「スマホ版の形で出しています」の帯は出さない（残っていたら消すだけ）
  function pcBar() { var b0 = document.getElementById('mtPcBar'); if (b0) b0.remove(); }
  document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('.layb[data-lay="pc"]')) { pcBarGone = false; setTimeout(pcBar, 0); } }, true);
  try {
    var CL = document.documentElement.classList, clT = CL.toggle, clA = CL.add;
    CL.toggle = function (n, f) {
      if (n !== 'pc') return arguments.length > 1 ? clT.call(CL, n, f) : clT.call(CL, n);
      pcWant = arguments.length > 1 ? !!f : !CL.contains('pc');
      setTimeout(pcBar, 0);
      return clT.call(CL, 'pc', pcWant && !pcNarrow());
    };
    CL.add = function () {
      var a = [].slice.call(arguments), i = a.indexOf('pc');
      if (i >= 0) { pcWant = true; setTimeout(pcBar, 0); if (pcNarrow()) a.splice(i, 1); }
      if (a.length) clA.apply(CL, a);
    };
    window.addEventListener('resize', function () { setTimeout(pcBar, 0); });
  } catch (e) { }
  var API = 'https://script.google.com/macros/s/AKfycbyh6XAWBGTHyFzrJsyDwvudGmvQUwKUL2Leb9HTE5vggZA9ZC5SvG3cs4RuDQbTSd9VxA/exec';
  var NS = 'mt1:', P = NS + APP + ':';
  var RS;
  try { RS = window.localStorage; } catch (e) { RS = null; }
  // 2026-12-07：日々記録帳・スクワットニュース・作品鑑賞帳は、🧑🏻 と 👩🏼 でデータを別々にする。
  // サーバーが合言葉で見分けて別のタブを読み書きするので、この端末に覚えておく分（前回のデータ・送り待ち）も人ごとに分ける
  var SPLIT = { hibi: 1, squat: 1, sakuhin: 1, sanpo: 1 }, WHO_B = '👩🏼';
  function slotNow() { try { return SPLIT[APP] && RS && RS.getItem(NS + 'who') === WHO_B ? 'B:' : ''; } catch (e) { return ''; } }
  var SLOT = slotNow();
  P += SLOT;
  // 開いている途中で「誰か」が変わったら（合言葉を入れ直した・初めて分かった）、その人の分で開き直す
  function slotCheck() { if (SPLIT[APP] && slotNow() !== SLOT) { try { location.reload(); } catch (e) { } } }
  // アプリごとの「合言葉の保存名」。json は JSON の文字列として保存するアプリ
  var KEYNAMES = { hibiKey: 'json', shioriKey: 'raw', snKey: 'raw', sakuhinKey: 'raw', kkKey: 'raw', kdKey: 'raw' };

  function stop(msg) {
    document.documentElement.innerHTML = '<body style="font:16px -apple-system,sans-serif;padding:60px 24px;line-height:1.7">' + msg + '<p><a href="' + ROOT + '">開き直す</a></p></body>';
    throw new Error('matome shim: ' + msg);
  }
  if (!RS) stop('この端末では保存場所を使えないため、このアプリを開けません。');

  var core = {
    key: function () { return RS.getItem(NS + 'key') || ''; },
    setKey: function (k) { var o = RS.getItem(NS + 'key') || ''; if (o.indexOf('mt1_') === 0 && o !== k) RS.setItem(NS + 'oldkey', o);   // 7日使わず止まった端末の鍵は、合言葉を入れ直すと戻せるので残しておく
      if (k) RS.setItem(NS + 'key', k); else RS.removeItem(NS + 'key'); RS.removeItem(NS + 'who'); paint(); },
    who: function () { return RS.getItem(NS + 'who') || ''; },
    app: APP, face: FACE, root: ROOT, api: API, times: []
  };
  // 入口の「今のおすすめ」用：このアプリを最後に開いた時刻を、人ごとに覚えておく
  try { if (APP !== 'home') RS.setItem(NS + 'seen:' + core.who() + ':' + FACE, String(Date.now())); } catch (e) { }
  core.seen = function (app) { try { return Number(RS.getItem(NS + 'seen:' + core.who() + ':' + app)) || 0; } catch (e) { return 0; } };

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
    // アプリが「鍵がちがう」と言われて鍵を消したとき：合言葉と確認番号を入れる共通の画面へ（2026-12-21 端末の登録）
    removeItem: function (k) { k = String(k); if (KEYNAMES[k]) { core.setKey(''); if (APP !== 'home') location.replace(ROOT + '?key'); return; } RS.removeItem(P + k); },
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
  var CACHE = 'matome-v800';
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

  // ---- 押したらすぐ見た目を変える（6アプリ共通・2026-12-07）----
  // 1. 押せる物を押した瞬間に色を少し暗くする（iPhoneでも必ず効くよう、:active ではなく自前で付ける）
  // 2. 押したことでサーバーとの通信が始まったら、押したボタンを自動で「⟳ 保存中…／読み込み中…」にし、終わるまで二重に押せなくする。
  //    終わったら「✓ 保存しました」を短く出して元に戻す。失敗したら赤く「✕ 失敗しました」を出して元に戻す
  //    アプリが自分でボタンの文字を変えている所（「保存中…」など）には重ねない
  // 新しいボタンを足すとき：通信するボタンは何も書かなくてよい。文字を変えたいときだけ data-busy="反映中…" data-done="✓ 反映しました" を付ける。
  // 通信がすぐ始まらない処理は var done = MATOME.tapBusy();（押したボタンを自動で選ぶ）か MATOME.busy(ボタン, '保存中…'); … done(true か false)。MATOME.wait(約束, '保存中…') でも包める
  // ---- 色（2026-12-11）----
  // TOK_ROOT = 黒い地の上にじかに置く物の色。TOK_SCOPE = 色を塗った枠の中の色。TOK_FILL = 塗りの色（どちらでも同じ）
  // 2026-12-11（2回目）: 塗りがまだまぶしいとのことで、一段暗くした（札 #e8e8ed → #d0d0d5）。色の付いた塗り（黄・赤・青・緑）も同じだけ暗くしてある
  // 2026-12-11（3回目）: 地と札の差が大きいとふちがチカチカするという話を受けて、地を真っ黒からごく暗い灰色 #111114 に、札をもう一段暗く（#d0d0d5 → #c2c2c8）した。試し。戻すなら1つ前のコミット
  // 2026-12-11（4回目）: 地を真っ黒 #000 に戻し、枠を中くらいの灰色 #a8a8ae（白の約66%）にした。地と枠の差を小さくするため。
  //   これより暗くすると、枠の中の黒い字が読みにくくなる（字 #1c1c1e との明るさの比が 7 を下回る）。色の付いた塗りは、灰色と見分けられるよう少し鮮やかにしてある
  // ---- Apple純正アプリ風の明るい見た目（2026-12-12 本人が決定。今はこれがふだんの見た目）----
  //   地＝うすい灰色 #f2f2f7、枠＝白（線なし）、字＝黒、補足＝灰色 #8a8a8e、押せる所と選んだ所＝青 #007aff。題は枠なしの大きい太字。ボタンは正円・カプセル。書体は変えない
  //   前の「黒い地に灰色の枠」に戻したいときは、アドレスの最後に ?look=0 を付けて開く（その端末だけ。?look=a で明るい方へ）
  var LOOK = 'a';
  try { var lq = /[?&]look=([a0])/.exec(location.search); if (lq) { if (lq[1] === '0') RS.setItem(NS + 'look', '0'); else RS.removeItem(NS + 'look'); } if (RS.getItem(NS + 'look') === '0') LOOK = ''; } catch (e) {}
  // 黒い見た目のときに直書きした色を、明るい見た目の色に読み替える
  var LKMAP = { 'a8a8ae': 'fff', '9e9ea4': 'fff', '94949b': 'e9e9ee', 'd6d6db': '8a8a8e', '98989f': '8a8a8e', '88b8a0': '007aff', '2f7a5f': '007aff', '38383c': '8a8a8e', '8e8e93': '8a8a8e', '3a3a3c': 'd1d1d6', '1c1c1e': '000',
    '7d1212': 'ff3b30', '0c4a20': '1f7a36', '5e4000': '9a5b00', '4e4e54': '8a8a8e', '0f4a2c': '1f7a36', '6e2416': 'c2320f', '4f3d00': '8a5a00', '133f69': '0062d6' };
  function lk(t) { return LOOK ? t.replace(/#([0-9a-f]{6})\b/g, function (m, h) { return LKMAP[h] ? '#' + LKMAP[h] : m; }).replace('rgba(168,168,174,.96)', 'rgba(242,242,247,.97)') : t; }
  var TOK_FILL = '--card:#a8a8ae;--surface:#a8a8ae;--soft:#93b3a3;--fill:#88b8a0;--lav:#94949b;--blue2:#88b8a0;--frame-bg:#b0b0b5;--accent-ink:#fff;' +
    '--butter:#bfae5c;--alert-fill:#cf9289;--miso-bg:#cc9f84;--sky:#8fb0d2;--free:#8fb0d2;--b-fill:#8fb0d2;--sp-fill:#bfae5c;--iv-fill:#86ba9f;--r-fill:#c4a09b;--warn2:#ccb06e;--ok2:#84bd95;--bad2:#cc9793;--k-bg-l:66%;';
  var TOK_ROOT = '--bg:#000;--ink:#d6d6db;--sub:#98989f;--muted:#98989f;--line:#3a3a3c;--acc:#4cc38a;--accent:#4cc38a;--blue:#4cc38a;--star:#4cc38a;--alert:#ff6b61;--bad:#ff6b61;--neg:#ff6b61;--ok:#5fd38d;--warn:#f0b44a;' +
    '--butter-ink:#ffd666;--miso:#f0a37e;--sky-ink:#7fbcff;--free-ink:#7fbcff;--b-ink:#7fbcff;--b-strong:#5aa5ee;--fill-ink:#8fe3bd;--iv-ink:#8fe3bd;--r-ink:#ff9d94;--faint:#6e6e73;--mut2:#98989f;--ink2:#d6d6db;--sep:#3a3a3c;--leg:#5fc2c7;--frame-line:#48484a;';
  var TOK_SCOPE = '--bg:#98989e;--ink:#1c1c1e;--sub:#38383c;--muted:#38383c;--line:#85858c;--acc:#123d2e;--accent:#123d2e;--blue:#123d2e;--star:#123d2e;--alert:#7a120d;--bad:#7a120d;--neg:#7d1212;--ok:#0b4a1e;--warn:#633b00;' +
    '--butter-ink:#463400;--miso:#6e361b;--sky-ink:#133f69;--free-ink:#133f69;--b-ink:#133f69;--b-strong:#1d5289;--fill-ink:#123f31;--iv-ink:#123f30;--r-ink:#6e352e;--faint:#4a4a50;--mut2:#45454a;--ink2:#1c1c1e;--sep:#85858c;--leg:#1e4a4d;--frame-line:#7a7a81;--k-fg-l:20%;';
  var TOK_DARK = TOK_ROOT;   // 黒っぽい面（お知らせの札など）の中の色
  if (LOOK) {
    TOK_FILL = '--card:#fff;--surface:#fff;--soft:#e3efff;--fill:#dcebff;--lav:#e5e5ea;--blue2:#dcebff;--frame-bg:#fff;--accent-ink:#fff;' +
      '--butter:#fff0c2;--alert-fill:#ffe1de;--miso-bg:#ffe6d6;--sky:#dcebff;--free:#dcebff;--b-fill:#dcebff;--sp-fill:#fff0c2;--iv-fill:#dcf3e3;--r-fill:#ffe1de;--warn2:#ffe9b8;--ok2:#d3f0db;--bad2:#ffd9d6;--k-bg-l:93%;';
    TOK_ROOT = '--bg:#f2f2f7;--ink:#000;--sub:#8a8a8e;--muted:#8a8a8e;--line:#d8d8dc;--acc:#007aff;--accent:#007aff;--blue:#007aff;--star:#007aff;--alert:#ff3b30;--bad:#ff3b30;--neg:#ff3b30;--ok:#1f7a36;--warn:#a85b00;' +
      '--butter-ink:#7a5200;--miso:#a3431a;--sky-ink:#0062d6;--free-ink:#0062d6;--b-ink:#0062d6;--b-strong:#007aff;--fill-ink:#0062d6;--iv-ink:#1f7a36;--r-ink:#b3261e;--faint:#aeaeb2;--mut2:#8a8a8e;--ink2:#000;--sep:#d8d8dc;--leg:#8a8a8e;--frame-line:#d8d8dc;--k-fg-l:30%;';
    TOK_SCOPE = TOK_ROOT;
  }
  // ---- 色の決まり（2026-12-12 本人の希望。家計予算帳で試して、全アプリに広げた） ----
  //   強調は2色だけ：青 #007aff（押す所・選んでいる所）、赤 #ff3b30（今すぐ注意：オーバー・マイナス・期限切れ）。ほかは、背景との明るさの差が小さい「くすみ色」。
  //   からし（#efe9d3 の地・#a99c68 の印）だけは「そろそろ注意」（予定より少なめ・期限が近いなど）専用。ぬるときだけ使い、字は黒。分類には使わない。
  //   字の色：予算より多く稼げた＝緑 #2f8a4e（セージの仲間）、積立・副収入などのプラス＝茶色 #b0651d（ベージュの仲間）。小さな字はくすみ色だと灰色に見えて見分けられないので、
  //   字だけは色みを残し、少し太くする（面はくすみ色、小さな字は見分けられる色。2026-12-12 本人の希望）。セージとベージュはこの意味専用で、分類には使わない（本人の希望）。
  //   ほかのくすみ色には意味を持たせない（分けるためだけ）。色をぬる所は少なく、大きな面は白と灰色。プラスの数字は緑にせず、ふつうの字の色にする。
  //   くすみ色（大きな面／小さな点や線）：ローズ #e3c6c8/#b58e92、ベージュ #e6d0bc/#b89878、からし #e2d8b4/#a99c68、セージ #c9d8c5/#8fa88a、
  //   あおみどり #c2d6d6/#7fa3a3、はいあお #c9d1de/#8c9ab3、ふじねず #d2cbdd/#9a8dae、グレージュ #d9d4cc/#a39c90
  //   元の色で見たいときは、アドレスの最後に ?pal=0（その端末だけ。?pal=1 で戻す）
  var PAL = !!LOOK;
  try { var pq = /[?&]pal=([01])/.exec(location.search); if (pq) { if (pq[1] === '0') RS.setItem(NS + 'pal', '0'); else RS.removeItem(NS + 'pal'); } if (RS.getItem(NS + 'pal') === '0') PAL = false; } catch (e) { }
  if (PAL) {
    TOK_ROOT += '--alert:#ff3b30;--bad:#ff3b30;--neg:#ff3b30;--r-ink:#ff3b30;--ok:#2f8a4e;--iv-ink:#3a3a3c;--warn:#6e6236;' + (FACE === 'kakeibo' ? '--butter-ink:#6b5640;' : '--butter-ink:#4a4228;') + '--miso:#7a5a5e;--sky-ink:#007aff;--free-ink:#007aff;--b-ink:#007aff;--fill-ink:#007aff;';
    TOK_FILL += '--soft:#eceef3;--fill:#eceef3;--blue2:#eceef3;--sky:#eceef3;--free:#eceef3;--b-fill:#eceef3;' + (FACE === 'kakeibo' ? '--butter:#f0e6dc;--sp-fill:#f0e6dc;' : '--butter:#efe9d3;--sp-fill:#efe9d3;') + '--warn2:#efe9d3;--k-sat:22%;--miso-bg:#f0e4da;--iv-fill:#e7eee5;--ok2:#e7eee5;--alert-fill:#ffe5e3;--r-fill:#ffe5e3;--bad2:#ffe5e3;';
    TOK_SCOPE = TOK_ROOT;
  }
  if (FACE === 'hibi') { TOK_ROOT += LOOK ? '--sat:#007aff;' : '--sat:#6aa5e8;'; TOK_SCOPE += LOOK ? '--sat:#007aff;' : '--sat:#1f4f80;'; }   // 日々記録帳の --sat は土曜の青（スクワットの --sat は別物なので、ここだけ）
  function imp(t) { return t.replace(/;/g, '!important;'); }
  var TOK_ACC = TOK_SCOPE.replace('--ink:#1c1c1e;', '--ink:#fff;').replace(/--(sub|muted):#38383c;/g, '--$1:#e6efe9;');   // 濃い色で塗った枠（緑のボタンなど）の中の字は白
  if (LOOK) TOK_ACC = TOK_SCOPE.replace('--ink:#000;', '--ink:#fff;').replace(/--(sub|muted):#8a8a8e;/g, '--$1:#e8f1ff;');
  var TOK_INH = TOK_ROOT.replace(/:[^;]+;/g, ':inherit;');
  // 背景の値を見て、その枠が「明るい面(L)」「暗い面(D)」「透けている・地と同じ(I)」のどれかを決める
  function bgKind(v) {
    v = String(v).replace(/!important/g, '').trim().toLowerCase();
    if (!v) return '';
    if (/^(none|transparent|inherit|initial|unset|currentcolor|0)$/.test(v) || /^var\(--bg\b[^)]*\)$/.test(v)) return 'I';
    if (/gradient\(/.test(v) && /no-repeat/.test(v)) return '';   // 細い線などの飾り
    if (/color-mix\(/.test(v)) return /transparent|var\(--bg\b/.test(v) ? 'I' : 'L';
    var m = v.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|var\(--[a-z0-9-]+|\bwhite\b|\bblack\b/);
    if (!m) return '';
    var c = m[0];
    if (c === 'white') return 'L'; if (c === 'black') return 'D';
    if (c.indexOf('var(') === 0) { var n = c.slice(6); return n === 'bg' ? 'I' : (n === 'pill' ? 'D' : /^(accent|acc|blue|star|ok|alert|bad|leg|miso|warn|neg)$/.test(n) ? 'A' : (/^(line|sep|r|r-xl|r-lg|r-md|r-sm|shadow|sat|pad|h|s|n)$/.test(n) ? '' : 'L')); }
    var r, g, b, a = 1;
    if (c.charAt(0) === '#') { var h = c.slice(1); if (h.length <= 4) h = h.replace(/./g, '$&$&'); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255; }
    else { var q = c.match(/[\d.]+/g) || []; r = +q[0]; g = +q[1]; b = +q[2]; if (q.length > 3) a = +q[3]; }
    if (a < 0.5) return 'I';
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.42 ? 'L' : 'D';
  }
  // 直書きの色がとても明るいときだけ、1割ちょっと暗くした色を返す（値が色1つのときだけ）
  function dim(v) {
    if (LOOK) return '';   // お試しの明るい見た目では、明るい色を暗くしない
    v = String(v).replace(/!important/g, '').trim().toLowerCase(); var r, g, b, m;
    if ((m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/))) { var h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&'); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); }
    else if ((m = v.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/))) { r = +m[1]; g = +m[2]; b = +m[3]; }
    else return '';
    if ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.8) return '';
    return 'rgb(' + Math.round(r * 0.72) + ',' + Math.round(g * 0.72) + ',' + Math.round(b * 0.72) + ')';
  }
  // すべての決まりを読んで、背景を塗っている所に色の入れ直しを足す（同じ選び方・同じ強さで後ろに置くので、背景の決まりと同じ順で効く）
  function scopes() {
    var out = [];
    function walk(rules) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.cssRules && r.conditionText !== undefined) { var n0 = out.length; walk(r.cssRules); if (out.length > n0) { var inner = out.splice(n0).join(''); out.push((r.constructor && /Supports/.test(r.constructor.name) ? '@supports ' : '@media ') + r.conditionText + '{' + inner + '}'); } continue; }
        if (!r.style || !r.selectorText) continue;
        var bc = r.style.getPropertyValue('background-color'), bi = r.style.getPropertyValue('background-image'), bg = r.style.getPropertyValue('background');
        var v = bg || bc || '';
        if (!v && !bi) { if (r.style.getPropertyValue('color') === 'inherit' && !/^(html|body|:root)$/.test(r.selectorText.trim())) out.push(r.selectorText + '{color:var(--ink)' + (r.style.getPropertyPriority('color') ? '!important' : '') + '}'); continue; }
        if (!v && bi) v = bi;
        if (/^:root$|^html$/.test(r.selectorText.trim())) continue;
        var k = bgKind(v); if (!k && bi && bi !== 'none' && bi !== 'initial') k = bgKind(bi); if (!k) continue;
        var pr = (r.style.getPropertyPriority('background') || r.style.getPropertyPriority('background-color')) ? 1 : 0;
        var t = k === 'L' ? TOK_SCOPE : k === 'A' ? TOK_ACC : k === 'D' ? TOK_DARK : TOK_INH;
        out.push(r.selectorText + '{' + (pr ? imp(t) : t) + '}');
        if (k === 'L' && /^(#fff|#ffffff|white|rgb\(255, ?255, ?255\))$/i.test(String(v).trim())) out.push(r.selectorText + '{background-color:var(--surface)' + (pr ? '!important' : '') + '}');   // 真っ白はまぶしいので、札と同じうすい色にする
        else if (k === 'L') { var dk = dim(v); if (dk) out.push(r.selectorText + '{background-color:' + dk + (pr ? '!important' : '') + '}'); }   // 直書きの明るい色も、同じだけ暗くする
        var oc = r.style.getPropertyValue('color');
        if (k !== 'I' && oc === 'inherit') out.push(r.selectorText + '{color:var(--ink)' + (r.style.getPropertyPriority('color') ? '!important' : '') + '}');   // 「親と同じ字の色」と書いてある枠は、親が黒い地だと白っぽい字になってしまう
        if (k !== 'I' && !oc) out.push(':where(' + r.selectorText.replace(/::?(before|after|placeholder|marker)/g, '') + '){color:var(--ink)}');
      }
    }
    for (var s = 0; s < document.styleSheets.length; s++) {
      var sh = document.styleSheets[s]; if (sh.ownerNode && sh.ownerNode.id === 'mtScope') continue;
      try { walk(sh.cssRules); } catch (e) { }
    }
    return out.join('\n');
  }
  var scopeN = -1;
  function paintScopes() {
    try {
      var n = 0, i; for (i = 0; i < document.styleSheets.length; i++) { try { n += document.styleSheets[i].cssRules.length; } catch (e) { } }
      var el = document.getElementById('mtScope'); if (el && n - el.sheet.cssRules.length === scopeN) return;
      if (!el) { el = document.createElement('style'); el.id = 'mtScope'; }
      scopeN = n - (el.sheet ? el.sheet.cssRules.length : 0);
      el.textContent = 'a,button,input,select,textarea,summary{color:var(--ink)}\n' + scopes() + '\n' + lk(BLKCSS + (FIXTOK[FACE] || ''));
      (document.body || document.head).appendChild(el);
    } catch (e) { }
  }
  // 地そのものを塗っている所（アプリが白と直書きしている）は、黒に戻して「黒い地の上の色」にする
  var BLKSEL = { kakeibo: 'html,body,.wrap,html.lifelock,html.lifelock body,html.lifelock #app,html.toplock.mjon,html.toplock.mjon body,html.toplock.mjon #app,html.pgbud,html.pgbud body,html.pgbud #app,html.pgact,html.pgact body,html.pgact #app,.monthnav.mn2.stk,#subnav,html.pgbud .monthnav.mn2.stk,html.pgact .monthnav.mn2.stk,html.mjon.pgbud .monthnav.mn2.stk,html.mjon.pgact .monthnav.mn2.stk,.lifetop', sakuhin: 'body' };
  BLKSEL.shomo = BLKSEL.kakeibo;
  // アプリが自分で色の名前を入れ直している所（黒い地の上にあるもの）
  var FIXTOK = { shiori: '.seg.row:not(#_){' + imp(TOK_SCOPE) + 'color:var(--ink)!important}', squat: '.st:not(.on):not(#_){color:#4a4f55!important}', sakuhin: '.dline:not(.miss):not(.seen):not(#_){background:#9e9ea4!important;' + imp(TOK_SCOPE) + 'color:var(--ink)!important}', kakeibo: '.ios .icard:not(#_){color:var(--ink)!important}.ios .icard .neg:not(#_){color:#7d1212!important}.ios .icard .gr:not(#_){color:#0c4a20!important}.ios .icard .yl:not(#_){color:#5e4000!important}.ios .icard .z:not(#_){color:#4e4e54!important}.cpst.ok:not(#_),.cpst.ok .num:not(#_),b.num.ok:not(#_){color:#0c4a20!important}.cath .t:not(#_){color:var(--ink)!important}.lifet tr.lsec.in th:not(#_),.lifet tr.lsec.in td:not(#_){color:#0f4a2c!important}.lifet tr.lsec.out th:not(#_),.lifet tr.lsec.out td:not(#_){color:#6e2416!important}.lifet tr.lsec.nx th:not(#_),.lifet tr.lsec.nx td:not(#_){color:#4f3d00!important}.pgtag:not(#_){color:#133f69!important}.ios:not(#_){--ink2:#d6d6db!important;--mut2:#98989f!important;--sep:#3a3a3c!important}' };
  FIXTOK.shomo = FIXTOK.kakeibo;
  var BLKCSS = ('html,body' + (BLKSEL[FACE] ? ',' + BLKSEL[FACE] : '')).split(',').map(function (x) { return x + ':not(#_)'; }).join(',') + '{background:' + (LOOK ? '#f2f2f7' : '#000') + '!important;color:var(--ink)!important;' + imp(TOK_ROOT) + '}';
  var UICSS = '[data-mt-press]{box-shadow:inset 0 0 0 999px rgba(0,0,0,.1)!important;filter:brightness(.93)!important;transition:none!important}' +
    '[data-mt-busy]{cursor:progress!important}' +
    'mt-busy{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;gap:.4em;margin:0;padding:0 4px;border-radius:inherit;font:inherit;font-weight:600;line-height:1.1;letter-spacing:0;text-indent:0;white-space:nowrap;overflow:hidden;pointer-events:none;box-shadow:inset 0 0 0 999px rgba(0,0,0,.07);-webkit-text-fill-color:currentColor;opacity:1}' +
    'mt-busy i{flex:none;display:block;box-sizing:border-box;width:1em;height:1em;min-width:12px;min-height:12px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:mtspin .8s linear infinite}' +
    'mt-busy[data-s=ok]{box-shadow:none}mt-busy[data-s=ng]{background:#b3261e!important;color:#fff!important;box-shadow:none}' +
    '@keyframes mtspin{to{transform:rotate(360deg)}}' +
    '#mtPill{position:fixed;left:50%;top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 8px);transform:translateX(-50%);z-index:99998;display:flex;align-items:center;gap:6px;padding:6px 14px;border-radius:99px;background:rgba(40,40,46,.92);color:#fff;font:600 13px/1.2 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25);pointer-events:none;white-space:nowrap}' +
    // 2026-12-09: 押した手ごたえ（全アプリ共通）。押している間だけ少し薄くする。2度押しでの拡大や、押してから動くまでの間をなくす（touch-action）。長押しの灰色の影は消す
    'button,a,summary,[role=button],[role=tab],label{touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '*{-webkit-tap-highlight-color:transparent!important}' +   // 2026-12-13（本人の指摘）: iPhone が押した所に描く四角い灰色（ボタンの丸い枠からはみ出す）を出さない。押した手ごたえは下の「薄くなる」で出す
      'button:not(:disabled):active,a[href]:active,summary:active,[role=button]:active,[role=tab]:active{opacity:.6!important;transition:opacity 0s!important}' +
    // 2026-12-09: 電波がないときの小さい知らせ（全アプリ共通）。つながったら消える
    'html.mt-rail #mtOff{bottom:20px}#mtOff{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:99994;padding:4px 10px;border-radius:999px;background:rgba(60,60,67,.88);color:#fff;font:600 11.5px/1.3 -apple-system,sans-serif;white-space:nowrap;pointer-events:none}' +
    // 2026-12-10: 全アプリを同じテーマにそろえる（もとは献立・家計・消耗品の「うすい藤色の地＋白い札＋ミントの緑」。いちばん大きい3つがすでにこの形だったので、これを基準にした）。
    //   各アプリは色を変数で持っている（--bg/--card/--ink/--sub/--line/--acc/--soft の組と、--bg/--surface/--ink/--muted/--line/--accent/--fill/--lav の組）ので、両方の名前に同じ色を入れる。
    //   注意・警告の色（赤・黄）や、種類を表す色（作品の種類の札、家計の費目の印）は、意味があるので変えない
    // 2026-12-10（2回目）: 見た目を大きく変えた。ねらいは「シンプル・角がなめらかに丸い・押しやすい・見分けやすいが強調しすぎない」。
    //   お手本は iPhone の標準の見た目（Apple の決まり：うすい灰色の地 #f2f2f7 に白い札、線 #e5e5ea、字 #1c1c1e）。家計予算帳の最初の画面がすでにこの形だったので、全アプリをそこに寄せた。
    //   色みのある地（藤色）をやめて、色は「緑1色」だけにする。選んだ印は灰色の丸＋緑の字。うすい緑の塗りは、押せるボタンだけに使う
    // 2026-12-11: 本人の希望で「枠の外の地だけ真っ黒。枠の中はうすい色で塗って、黒い字」にした（黒い地に白い字は目がチカチカする、全部白いのもチカチカする、とのこと）。
    //   地 #000 ／ 札 #e8e8ed（真っ白にしない）／ 札の中の字 #1c1c1e。札の外にじかに置かれた字だけは、うすい灰色 #d6d6db。
    //   仕組み：ここ（:root）には「黒い地の上で読める色」を入れておき、色を塗った枠の中では下の scopes() が「明るい面の上で読める色」に入れ直す
    ':root{' + imp(TOK_FILL) + imp(TOK_ROOT) + '--shadow:none!important;' +
    // 角の丸み（大きめにそろえる）：札 24 ／ 中くらい 16 ／ 小さい部品 12。ボタンは両端が半円（999）
    '--r:16px!important;--r-xl:16px!important;--r-lg:16px!important;--r-md:16px!important;--r-sm:12px!important}' +
    '.btn{border-radius:999px!important}' +
    '#updBar,#update{display:none!important}' +   // 各アプリが自分で出す「新しい版があります」は隠し、共通の帯（#mtUpd）を出す
    /* 2026-12-09: 上いっぱいの帯だと見出し（旅の名前・月の送りなど）が隠れるので、下のタブの少し上に、中身の幅だけの小さい札で出す */ '#mtUpd{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:99996;box-sizing:border-box;max-width:calc(100vw - 16px);white-space:nowrap;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:14px;background:#2c2b3a;color:#fff;font:700 13px/1.3 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22)}' +
    'html.mt-rail #mtUpd{bottom:20px}#mtUpd span{flex:none}#mtUpd button{flex:none;border:0;margin:0;border-radius:10px;padding:7px 12px;font:inherit;background:#fff;color:#2c2b3a;cursor:pointer}#mtUpd .updX{background:transparent;color:#fff;padding:7px 8px}' +
    // 2026-12-08: 顔の印（アプリ切り替え）と、スマホ／パソコン切り替えの印は小さいので、見た目はそのままで「押せる範囲」だけ広げる（指で押す目安の44pxに近づける）
    '#mtHome{position:relative}#mtHome::after{content:"";position:absolute;inset:-9px -3px -9px -10px}' +
    '.layb{position:relative}.layb::after{content:"";position:absolute;inset:-11px 0}' +
    // 2026-12-09: 細い画面（700px未満）ではパソコン版が効かないので、スマホ／パソコン切り替えの印は出さない（入口と全アプリ共通）
    '@media (max-width:' + (PCMIN - 1) + 'px){.lay{display:none!important}}' +
    // 2026-12-09: 「最新の内容を読み込んでいます…」「最新に更新中…」の札は出さず、顔の印の右上で小さい輪を回す（パソコン版の左の列があるときは、今までの札のまま）
    'html:not(.mt-rail) #staleBadge,html:not(.mt-rail) #staleBn{display:none!important}' +
    '#mtHome.mt-ld::before{content:"";position:absolute;right:-4px;top:-4px;width:8px;height:8px;border-radius:50%;border:2px solid #2f7a5f;border-right-color:transparent;background:#fff;animation:mtspin .8s linear infinite}' +
    '#mtHint{position:fixed;left:10px;right:10px;top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 8px);z-index:99997;box-sizing:border-box;max-width:520px;margin:0 auto;padding:9px 14px;border-radius:14px;background:#b3261e;color:#fff;font:600 13px/1.4 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;text-align:center;box-shadow:0 3px 12px rgba(0,0,0,.25);pointer-events:none}' +
    '#mtPill i{display:block;box-sizing:border-box;width:12px;height:12px;border:2px solid #fff;border-right-color:transparent;border-radius:50%;animation:mtspin .8s linear infinite}';
  // アプリが自分で大きな「読み込み中」を出している間は、ボタンには重ねない
  var OWN = { kondate: '#busy:not([hidden])' };
  var CLICKSEL = 'button,a[href],summary,[role=button],[role=tab],[onclick],[data-act],[data-tab],input[type=button],input[type=submit],input[type=checkbox],input[type=radio]';
  function clickable(t) {
    if (!t || t.nodeType !== 1 || !t.closest) return null;
    var el = t.closest(CLICKSEL);
    if (!el) {   // 印のない押せる物（指の形のカーソルが付いている物）
      var n = t, i = 0;
      try { for (; n && n !== document.body && n.nodeType === 1 && i < 6; n = n.parentNode, i++) { if (getComputedStyle(n).cursor === 'pointer') el = n; else if (el) break; } } catch (e) { }
    }
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.id === 'mtSheet') return null;
    return el;
  }
  function ownText(el) { var s = '', c = el.childNodes; for (var i = 0; i < c.length; i++) if (c[i].nodeName !== 'MT-BUSY') s += c[i].textContent; return s; }

  // 押した感触
  var prEl = null, prAt = 0, prTimer = 0, prWait = null, prXY = null;
  function pressOn(el) { if (prEl && prEl !== el) prEl.removeAttribute('data-mt-press'); prEl = el; prAt = performance.now(); el.setAttribute('data-mt-press', ''); }
  function pressOff(now) { var el = prEl; if (!el) return; prEl = null; setTimeout(function () { if (prEl !== el) el.removeAttribute('data-mt-press'); }, now ? 0 : Math.max(0, 150 - (performance.now() - prAt))); }
  function big(el) { var r = el.getBoundingClientRect(); return r.width * r.height > window.innerWidth * window.innerHeight * 0.45; }
  window.addEventListener('pointerdown', function (e) {
    clearTimeout(prTimer); prWait = null;
    var el = clickable(e.target); if (!el || big(el)) return;
    if (el.closest && (el.closest('#mtNav') || (NAVC && NAVC.sel && el.closest(NAVC.sel)) || (NAVC && NAVC.glyph && el.closest(NAVC.glyph)))) return;   // 2026-12-13（本人の指摘）: 上の段のボタンは灰色に塗らない（押した矢印だけが薄くなる、お手本どおりの動きにする）
    if (e.pointerType === 'touch') { prWait = el; prXY = [e.clientX, e.clientY]; prTimer = setTimeout(function () { prWait = null; pressOn(el); }, 50); }   // なぞって動かし始めただけのときは光らせない
    else pressOn(el);
  }, true);
  window.addEventListener('pointermove', function (e) { if (prXY && (prWait || prEl) && e.pointerType === 'touch' && Math.abs(e.clientX - prXY[0]) + Math.abs(e.clientY - prXY[1]) > 12) { clearTimeout(prTimer); prWait = null; pressOff(true); } }, true);
  window.addEventListener('pointerup', function () { clearTimeout(prTimer); if (prWait) { pressOn(prWait); prWait = null; } pressOff(); }, true);
  window.addEventListener('pointercancel', function () { clearTimeout(prTimer); prWait = null; pressOff(true); }, true);
  document.addEventListener('touchstart', function () { }, { passive: true });   // iPhoneで各アプリの :active も効くようにする

  // いま押された物（押したことで始まった通信を、そのボタンに結び付けるため）
  var tap = null;
  function noteTap(el) { if (!el) return; var t = tap = { el: el, txt: ownText(el), live: true, at: 0 }; setTimeout(function () { t.live = false; t.at = performance.now(); }, 0); }
  function curTap() { return tap && (tap.live || performance.now() - tap.at < 80) ? tap : null; }
  window.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (t && t.closest('[data-mt-busy]')) { e.preventDefault(); e.stopImmediatePropagation(); return; }   // 終わるまで二重に押せない
    var el = clickable(t); noteTap(el);
    if (!el) return;
    // 画面を移るリンク（入口のアイコン・アプリ切り替え）と「更新する」は、押した直後から読み込み中にする
    var a = el.closest('a[href]'), upd = el.closest('#mtUpd button:not(.updX)');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && (!a.target || a.target === '_self') && !a.hasAttribute('download')) {
      var h = a.getAttribute('href') || '';
      if (h.charAt(0) !== '#' && a.origin === location.origin && a.id !== 'mtHome') setTimeout(function () { if (!e.defaultPrevented) busy(a, '読み込み中…', { max: 12000 }); }, 0);
    } else if (upd) setTimeout(function () { busy(upd, '更新中…', { max: 8000, txt: tap && tap.el === upd ? tap.txt : null }); }, 0);
  }, true);
  window.addEventListener('submit', function (e) {
    var f = e.target, b = e.submitter || (f && f.querySelector && f.querySelector('button[type=submit],button:not([type]),input[type=submit]'));
    if (b && !(tap && tap.live && tap.el === b)) noteTap(b);
  }, true);
  window.addEventListener('change', function (e) { var t = e.target; if (t && /^(SELECT|INPUT)$/.test(t.tagName) && !(tap && tap.live)) noteTap(t.closest('label') || t); }, true);
  window.addEventListener('pageshow', function (e) { if (e.persisted) jobs.slice().forEach(function (j) { end(j, true); }); });   // 戻るで帰ってきたとき

  // ボタンを「読み込み中」にする
  var jobs = [], pill = null, watch = 0;
  function layers(el) {   // ボタンの地の色（透けている色は、後ろの色と重ねる）
    var out = [], n = el;
    try {
      for (; n && n.nodeType === 1; n = n.parentNode) {
        var c = getComputedStyle(n).backgroundColor, m = /^rgba?\(([^)]+)\)/.exec(c), p = m ? m[1].split(/[,\/\s]+/).filter(Boolean) : null, al = !m ? 1 : (p.length > 3 ? parseFloat(p[3]) : 1);
        if (c === 'transparent' || al === 0) continue;
        if (al >= 1) { out.push(c); return out; }
        out.push('linear-gradient(' + c + ',' + c + ')');
      }
    } catch (e) { }
    out.push('#fff'); return out;
  }
  function setText(j, txt, s) {
    var ov = j.ov; if (!ov) return;
    var mark = s ? '' : '<i></i>';
    ov.setAttribute('data-s', s || '');
    ov.innerHTML = mark + '<span></span>'; ov.lastChild.textContent = txt;
    if (ov.scrollWidth > ov.clientWidth + 1) { ov.style.fontSize = '11px'; if (ov.scrollWidth > ov.clientWidth + 1) { ov.style.fontSize = ''; ov.innerHTML = s ? '<span>' + txt.charAt(0) + '</span>' : mark; } }
  }
  function paintPill() {
    var j = jobs.filter(function (x) { return !x.el && !x.dead && !x.ending; })[0];
    if (!j) { if (pill) { pill.remove(); pill = null; } return; }
    if (!pill) { pill = document.createElement('div'); pill.id = 'mtPill'; pill.setAttribute('role', 'status'); (document.body || document.documentElement).appendChild(pill); }
    pill.innerHTML = '<i></i><span></span>'; pill.lastChild.textContent = j.label;
  }
  function strip(j) {
    var el = j.el; if (!el) return;
    if (j.ov && j.ov.parentNode) j.ov.parentNode.removeChild(j.ov);
    el.removeAttribute('data-mt-busy'); el.removeAttribute('aria-busy');
    if (j.pos != null) el.style.position = j.pos;
    el._mtJob = null; j.el = null; j.ov = null;
  }
  function end(j, quiet) {
    var i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1);
    clearTimeout(j.timer); strip(j); paintPill();
    if (!jobs.length) { clearInterval(watch); watch = 0; }
  }
  function tick() {
    jobs.slice().forEach(function (j) {
      if (j.dead || !j.el) return;
      if (!j.el.isConnected) { j.el = null; j.ov = null; if (j.ending || j.auto) end(j); }             // 画面が描き直されてボタンが消えた → 自動で付けた分はそこで終わり。自分で呼んだ分は上の小さい帯で知らせる
      else if (!j.ending && (ownText(j.el) !== j.txt || !j.ov || j.ov.parentNode !== j.el || ownShown())) { strip(j); j.dead = true; }   // アプリが自分で表示を変えた → 重ねない
    });
    paintPill();
  }
  function ownShown() { try { return !!(OWN[APP] && document.querySelector(OWN[APP])); } catch (e) { return false; } }
  var DONE = [[/保存/, '✓ 保存しました'], [/追加/, '✓ 追加しました'], [/反映/, '✓ 反映しました'], [/消|削除/, '✓ 消しました'], [/記録/, '✓ 記録しました'], [/送/, '✓ 送りました'], [/確かめ/, ''], [/読み込み|更新|開いて/, '']];
  function noop() { }
  function busy(el, label, o) {
    if (typeof el === 'string') { o = label; label = el; el = null; }
    o = o || {};
    var tp = curTap(), txt0 = o.txt;
    if (!el && tp) el = tp.el;
    if (el && tp && tp.el === el && txt0 == null) txt0 = tp.txt;
    if (el && el._mtJob && !el._mtJob.ending) { var jj = el._mtJob; jj.n++; return finisher(jj); }      // 同じボタンで通信が重なったら、全部終わるまで続ける
    if (el && (!el.isConnected || (txt0 != null && ownText(el) !== txt0) || ownShown())) return noop;   // アプリが自分で表示を変えている
    if (el && el._mtJob) end(el._mtJob);
    label = label || (el && el.getAttribute('data-busy')) || '読み込み中…';
    var j = { el: el || null, label: label, n: 1, ok: true, done: o.done, ov: null, pos: null, dead: false, ending: false, auto: !!o.auto };
    if (el) {
      j.done = j.done != null ? j.done : el.getAttribute('data-done');
      if (/^(INPUT|SELECT|TEXTAREA|IMG)$/.test(el.tagName)) j.el = null;   // 中に文字を重ねられない物は、上の小さい帯で知らせる
      else {
        el._mtJob = j; j.txt = ownText(el);
        el.setAttribute('data-mt-busy', ''); el.setAttribute('aria-busy', 'true');
        try { if (getComputedStyle(el).position === 'static') { j.pos = el.style.position; el.style.position = 'relative'; } } catch (e) { }
        var ov = j.ov = document.createElement('mt-busy'), ls = layers(el);
        ov.style.background = ls.slice(0, -1).concat([ls[ls.length - 1]]).join(',');
        try { ov.style.color = getComputedStyle(el).color; } catch (e) { }
        el.appendChild(ov); setText(j, label);
      }
    }
    if (j.done == null) { j.done = ''; for (var i = 0; i < DONE.length; i++) if (DONE[i][0].test(label)) { j.done = DONE[i][1]; break; } }
    jobs.push(j); paintPill();
    if (!watch) watch = setInterval(tick, 200);
    setTimeout(tick, 0); setTimeout(tick, 60);
    j.timer = setTimeout(function () { end(j); }, o.max || 90000);
    return finisher(j);
  }
  function finisher(j) {
    var used = false;
    return function (ok, msg) {
      if (used) return; used = true;
      if (ok === false) { j.ok = false; if (msg) j.ng = msg; } else if (msg) j.done = msg;
      if (--j.n > 0) return;
      if (!j.ok) failHint();
      if (j.dead || !j.el || !j.el.isConnected) return end(j);
      var t = j.ok ? j.done : (j.ng || '✕ 失敗しました');
      if (!t) return end(j);
      j.ending = true; setText(j, t, j.ok ? 'ok' : 'ng');
      clearTimeout(j.timer); j.timer = setTimeout(function () { end(j); }, j.ok ? 800 : 1700);
    };
  }
  // 2026-12-08: 押した操作の通信が失敗したら、「次に何をすればいいか」を上に短く出す（全アプリ共通。電波がないときは言葉を変える）
  var hintT = 0;
  function failHint() {
    var h = document.getElementById('mtHint');
    if (!h) { h = document.createElement('div'); h.id = 'mtHint'; h.setAttribute('role', 'alert'); (document.body || document.documentElement).appendChild(h); }
    h.textContent = navigator.onLine === false ? '電波がないようです。つながったら、もう一度押してください' : 'うまくいきませんでした。少し待って、もう一度押してください';
    clearTimeout(hintT); hintT = setTimeout(function () { h.remove(); }, 4500);
  }
  function wait(p, label, el) { var d = busy(el || null, label); return Promise.resolve(p).then(function (v) { d(true); return v; }, function (e) { d(false); throw e; }); }
  // 通信の名前から、出す言葉を決める
  function labelOf(fn) {
    fn = String(fn || '');
    if (/^(get|load|list|read|photo|who|search|ai|refresh|process|check|find)/i.test(fn)) return fn === 'who' ? '確かめています…' : '読み込み中…';
    if (/^(del|remove)/i.test(fn)) return '消しています…';
    if (/^add/i.test(fn)) return '追加中…';
    return '保存中…';
  }
  // 押した直後に始まった通信なら、押したボタンを読み込み中にする。返す関数に、うまくいったか（true／false）を渡す
  // 押した瞬間に画面を先に変え、サーバーへは裏で送っている保存（待たせない操作）には付けない
  var QUIET = {
    hibi: /^(save|del)$/, shiori: /^saveEvent$/, sakuhin: /^saveDay$/,
    sanpo: /^(rate|signal|ytRate|mark)$/,
    squat: /^(rate|setStar|setRead|readSignal|ignored|saveWorkout|addMarker)$/,
    kondate: /^(saveStock|deleteStock|savePlans|deletePlans|saveSetting|markCooked|saveRecipes|saveEquipment|deleteEquipment)$/
  };
  function autoBusy(fn) {
    var tp = curTap(); if (!tp || (QUIET[APP] && QUIET[APP].test(String(fn)))) return null;
    if (/^(INPUT|SELECT|TEXTAREA|IMG)$/.test(tp.el.tagName)) return null;
    var d = busy(tp.el, tp.el.getAttribute('data-busy') || labelOf(fn), { auto: true });
    return d === noop ? null : d;
  }
  function hotTap(fn) { return !!curTap() && !(QUIET[APP] && QUIET[APP].test(String(fn))); }   // 押した直後に始まった通信か（裏で送る保存は除く）
  function settle(fin, r) { try { r.clone().json().then(function (j) { fin(!(j && j.ok === false)); }, function () { fin(true); }); } catch (e) { fin(true); } }
  // 押したボタンを保存中にする（押した直後でなければ何もしない）。保存の共通関数の最初で呼び、返ってきた関数に結果（true／false）を渡す
  function tapBusy(label) {
    var tp = curTap(); if (!tp) return noop;
    var t = tp.txt || '';
    return busy(tp.el, label || tp.el.getAttribute('data-busy') || (/消す|削除|外す/.test(t) ? '消しています…' : /追加|足す/.test(t) ? '追加中…' : '保存中…'));
  }
  core.busy = busy; core.wait = wait; core.tapBusy = tapBusy;

  // ---- 通信先をまとめたサーバーに向ける ----
  var rf0 = window.fetch.bind(window);
  // 2026-12-14（本人の指摘・画面収録）: 上のタブで別のアプリへ移る瞬間、通信が途中で切られて「うまくいきませんでした」（赤い字）が一瞬出ていた。
  //   ・離れる途中（beforeunload の後）に切れた通信は、失敗にしない（答えを返さず、そのまま待つ）
  //   ・画面が隠れていた間（戻ってきたアプリ）に切れた通信は、見えるようになってから1回だけやり直す
  // iPhone は beforeunload を出さないので、このファイルの中で別のページへ移るときは、移る前に leaving を立てる（(leaving = true, location).replace(...)）
  var leaving = false, hidAt = 0;
  window.addEventListener('beforeunload', function () { leaving = true; });
  window.addEventListener('pagehide', function () { leaving = true; hidAt = Date.now(); });
  window.addEventListener('pageshow', function () { leaving = false; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) hidAt = Date.now(); });
  function rf(u, o) {
    var t0 = Date.now();
    return rf0(u, o).catch(function (e) {
      if (leaving) return new Promise(function () { });
      if (!document.hidden && hidAt < t0 - 50) throw e;
      return new Promise(function (res, rej) {
        var go = function () { rf0(u, o).then(res, rej); };
        if (!document.hidden) { go(); return; }
        var h = function () { if (document.hidden) return; document.removeEventListener('visibilitychange', h); go(); };
        document.addEventListener('visibilitychange', h);
      });
    });
  }
  function post(app, fn, args) {
    var hot = hotTap(fn), fin = autoBusy(fn);
    return rf(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: app, fn: fn, key: core.key(), args: args || [] }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (fin) fin(!(j && j.ok === false)); else if (hot && j && j.ok === false) failHint(); return j; }, function (e) { if (fin) fin(false); else if (hot) failHint(); throw e; });
  }
  window.fetch = function (u, o) {
    try {
      if (typeof u === 'string' && u.indexOf('https://script.google.com/macros/s/') === 0 && o && typeof o.body === 'string') {
        var b = JSON.parse(o.body), t0 = performance.now(), fn = b.fn;
        b.app = APP;
        var o2 = {}; for (var k in o) o2[k] = o[k]; o2.body = JSON.stringify(b);
        var hot = hotTap(fn), fin = autoBusy(fn);
        return rf(API, o2).then(function (r) { core.times.push({ fn: fn, ms: Math.round(performance.now() - t0), at: Math.round(t0) }); if (fin) settle(fin, r); else if (hot) settle(function (ok) { if (!ok) failHint(); }, r); return r; }, function (e) { if (fin) fin(false); else if (hot) failHint(); throw e; });
      }
    } catch (e) { }
    return rf(u, o);
  };

  // ---- 「新しい版があります」の帯（6アプリと入口で共通・2026-12-07）----
  // version.txt がこの SVER と違うとき、またはアプリ自身が新しい版に気づいたとき（自分の帯は隠してある）に、同じ見た目の帯を上に出す。
  // 画面を変えたら、SVER・version.txt・index.html の VER・sw.js の CACHE を同じ番号に上げる
  var SVER = '800', updOff = 0, updLast = 0, updNew = false;
  function ownUpd() { return document.querySelector('#updBar button:not(.updX),#update:not([hidden])'); }
  // 2026-12-09: 開いてからまだ何も触っていないとき（開いた直後・触らずに戻ってきたとき）は、帯を出さずに自動で新しい版にする。
  //   一度でも触ったあと・入力欄を選んでいるとき・通信の途中・直前（2分以内）に自動で入れ替えたばかりのときは、今までどおり帯を出す（入力や調理モードの途中で画面が変わらないように）
  var touched = false;
  ['pointerdown', 'keydown', 'input'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted !== false) touched = true; }, true); });
  function autoOk() {
    try {
      if (touched || document.hidden || Date.now() - (+window.sessionStorage.getItem('mtAutoUpd') || 0) < 120000) return false;
      var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return false;
      if (typeof jobs !== 'undefined' && jobs && jobs.length) return false;
      return true;
    } catch (e) { return false; }
  }
  function showUpd() {
    if (updOff > Date.now() || !document.body || document.getElementById('mtUpd')) return;
    if (autoOk()) { try { window.sessionStorage.setItem('mtAutoUpd', String(Date.now())); } catch (e) { } doUpd(); return; }
    var bar = document.createElement('div'); bar.id = 'mtUpd'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<span>新しい版があります</span><button type="button">更新する</button><button type="button" class="updX" aria-label="閉じる">×</button>';
    bar.firstChild.nextSibling.onclick = doUpd;
    bar.lastChild.onclick = function () { updOff = Date.now() + 30 * 60000; bar.remove(); };   // 2026-12-17：×で消しても、30分たったらまた出す（ずっと古いままにしない）
    document.body.appendChild(bar);
  }
  function doUpd() {
    // 覚えてある古いファイルを捨ててから読み直す（1回で新しい版になる）。アプリに自分の「更新する」があればそれを押す（入力中・保存中の確かめはアプリに任せる）
    var go = function () { var b = ownUpd(); if (b) b.click(); else (leaving = true, location).replace(location.pathname + '?v=' + Date.now()); };
    try { if (rc) return rc.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('matome-') === 0 && k.indexOf('matome-font') !== 0; }).map(function (k) { return rc.delete(k); })); }).then(go, go); } catch (e) { }
    go();
  }
  function checkUpd() {
    if (ownUpd()) showUpd();
    if (updNew || document.hidden || Date.now() - updLast < 60000) return; updLast = Date.now();
    rf(ROOT + 'version.txt?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) { v = v.trim(); if (v && v.length < 12 && v !== SVER) { updNew = true; showUpd(); } }, function () { });
  }
  document.addEventListener('visibilitychange', checkUpd); window.addEventListener('focus', checkUpd); window.addEventListener('pageshow', checkUpd);   // pageshow：iPhone でホーム画面から戻ったとき
  setInterval(function () { if (ownUpd()) showUpd(); }, 3000); setInterval(checkUpd, 5 * 60 * 1000);

  // ---- 電波がないときの知らせ（2026-12-09）。navigator.onLine は「つながっていない」方だけ当てになるので、false のときだけ出す ----
  function paintOff() {
    var x = document.getElementById('mtOff'), off = navigator.onLine === false;
    if (!off) { if (x) x.remove(); return; }
    if (x || !document.body) return;
    x = document.createElement('div'); x.id = 'mtOff'; x.setAttribute('role', 'status'); x.textContent = '電波がありません'; document.body.appendChild(x);
  }
  window.addEventListener('online', paintOff); window.addEventListener('offline', paintOff); document.addEventListener('visibilitychange', paintOff);
  if (document.body) paintOff(); else document.addEventListener('DOMContentLoaded', paintOff);
  try { document.addEventListener('touchstart', function () { }, { passive: true }); } catch (e) { }   // iPhone で :active（押した手ごたえ）を効かせる

  // 上の帯（時計のまわり）の色も、共通の地の色にそろえる
  try { var tc = document.querySelector('meta[name="theme-color"]'); if (!tc) { tc = document.createElement('meta'); tc.name = 'theme-color'; (document.head || document.documentElement).appendChild(tc); } tc.content = LOOK ? '#f2f2f7' : '#000000'; document.addEventListener('DOMContentLoaded', function () { var t2 = document.querySelectorAll('meta[name="theme-color"]'); for (var i = 0; i < t2.length; i++) t2[i].content = LOOK ? '#f2f2f7' : '#000000'; }); } catch (e) { }

  // ---- 誰として開いているか ----
  var asking = false;
  function askWho() {
    if (asking || !core.key() || core.who()) return;
    asking = true;
    post('core', 'who').then(function (j) { asking = false; if (j && j.ok && j.r && j.r.who) { RS.setItem(NS + 'who', j.r.who); paint(); slotCheck(); } }, function () { asking = false; });
  }
  core.askWho = askWho; core.post = post;
  // 鍵を指定して共通の窓口（core）を呼ぶ：端末の登録（regStart・regCode・renew）用
  core.ask = function (fn, args, key) { return rf(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: 'core', fn: fn, key: key || '', args: args || [] }) }).then(function (r) { return r.json(); }); };
  core.oldKey = function () { var k = core.key(); return k.indexOf('mt1_') === 0 ? k : RS.getItem(NS + 'oldkey') || ''; };
  core.setWho = function (w) { if (w) RS.setItem(NS + 'who', w); paint(); slotCheck(); };

  // ---- 入口に戻るボタン（誰かの印つき）。スマホ／パソコン切り替えアイコン（.layb）の横に置く ----
  var HOME_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>';
  var btn = null, t0 = Date.now();
  function make() {
    var a = document.createElement('a');
    // 2026-12-10: 押したら、すぐ入口に戻る（本人の希望。前は「アプリを切り替える」の紙をはさんでいたが、入口に戻りたいだけのときに2回押すことになり、押したら何が起きるかも分かりにくかった）。
    //   「このアプリの使い方」は、入口の画面でそのアプリの札を長押しすると出る（index.html）。パソコン版は左の帯に今までどおりある
    a.id = 'mtHome'; a.href = '#'; a.title = 'アプリを切り替える'; a.setAttribute('aria-label', 'アプリを切り替える');
    a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openSheet(); });   // 2026-12-11: 入口の画面をやめたので、アプリの一覧を出す（パソコン版の細い窓だけで使う。スマホ版は上のタブ）
    a.style.cssText = 'flex:none;display:inline-flex;align-items:center;gap:3px;height:28px;padding:0 7px;margin-right:6px;border-radius:9px;corner-shape:squircle;background:rgba(127,127,127,.14);color:inherit;text-decoration:none;font:600 13px/1 -apple-system,sans-serif;vertical-align:middle;-webkit-tap-highlight-color:transparent';
    return a;
  }
  var APPS = [['hibi', '日々記録帳'], ['kondate', '献立買物帳'], ['kakeibo', '家計予算帳'], ['sakuhin', '作品鑑賞帳'], ['squat', 'スクワットニュース'], ['shiori', '旅のしおり'], ['sanpo', 'ニュースとレーニング'], ['shomo', '消耗品帳']];
  function narrow() { return window.innerWidth < 600; }
  // スマホ幅では場所を取らないよう、顔の印だけの小さいボタンにする（誰かまだ分からない間は四角4つの絵）
  function paint() {
    if (!btn) return;
    // 2026-12-09: 顔の印だと「押すと何が起きるか」が分かりにくいので、生活改善帳（入口）のアイコンの絵にする。
    //   だれとして開いているかは、ここには出さない（端末ごとに決まっていて、ふだん気にしない）。押して出る一覧の右上に出る
    // 2026-12-11: 色つきの画像をやめて、ほかのボタンと同じ灰色の地に、線だけの絵（四角4つ＝アプリの一覧）にした。生活改善帳のアイコンと同じ絵柄
    if (!btn.firstChild || btn.firstChild.className !== 'mt-hi') btn.innerHTML = '<span class="mt-hi" style="display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:' + lk('#a8a8ae') + ';color:#1c1c1e">' + HOME_SVG.replace('width="15" height="15"', 'width="62%" height="62%"') + '</span>';
    btn.style.padding = '0'; btn.style.background = 'transparent'; btn.style.height = '26px';
    if (!btn.style.position) btn.style.marginRight = narrow() ? '3px' : '6px';
  }
  // ---- アプリの切り替え：上の8つのタブ（スマホ版・全アプリ共通。2026-12-12 本人が、お試しのあと「上のタブにする」と決めた） ----
  //   アプリの名前が出ていた段に重ねて出すので、画面はせまくならない。絵は icons/make.py と同じ。親指の届きやすい右側に、よく使うアプリを置く。
  //   並びは指が覚えるので変えないこと。長押しで「使い方」「合言葉」。前の、右下のボタン（長押しで扇形に広がる形）は版302まで。
  // 2026-12-12（本人の希望）：スクワットニュースは「ニュースとレーニング」（もと さんぽっどキャスト）の中に入れた。上のタブ・切り替えの一覧には出さず、
  //   スクワットニュースを開いている間は ニュースとレーニング のタブが光る。そのタブを押すと ニュースとレーニング の最初の画面へ
  var TOPORDER = ["shomo", "sakuhin", "sanpo", "shiori", "kondate", "kakeibo", "hibi"];
  var INSIDE = { squat: 'sanpo' }, CUR = INSIDE[FACE] || FACE;
  function shownApps() { return APPS.filter(function (a) { return !INSIDE[a[0]]; }); }
  var TOPPIC = { shomo: "<path d='M12 6.6V3.6M8.2 3.6H13.6' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/><rect x='9.3' y='5.8' width='5.4' height='2.6' rx='.8' fill='currentColor'/><path d='M9.6 9.1h4.8a3.2 3.2 0 0 1 3.2 3.2v6.5a2.7 2.7 0 0 1-2.7 2.7H9.1a2.7 2.7 0 0 1-2.7-2.7v-6.5a3.2 3.2 0 0 1 3.2-3.2z' fill='currentColor'/><rect x='8.9' y='13.2' width='6.2' height='4.6' rx='1.2' fill='var(--b)'/>",
    sakuhin: "<rect x='2.4' y='4.6' width='19.2' height='14.8' rx='3.8' fill='currentColor'/><path d='M10 9.1v5.8a.6.6 0 0 0 .9.5l4.9-2.9a.6.6 0 0 0 0-1l-4.9-2.9a.6.6 0 0 0-.9.5z' fill='var(--b)'/>",
    squat: "<rect x='5' y='5.6' width='3.6' height='12.8' rx='1.5' fill='currentColor'/><rect x='15.4' y='5.6' width='3.6' height='12.8' rx='1.5' fill='currentColor'/><rect x='1.8' y='8.4' width='2.5' height='7.2' rx='1.2' fill='currentColor'/><rect x='19.7' y='8.4' width='2.5' height='7.2' rx='1.2' fill='currentColor'/><rect x='8' y='10.8' width='8' height='2.4' fill='currentColor'/>",
    sanpo: "<path d='M4.200 12.500v-1.300a7.800 7.8 0 0 1 15.600 0v1.300' fill='none' stroke='currentColor' stroke-width='2.200' stroke-linecap='round'/><rect x='2.400' y='11.500' width='4.400' height='7.500' rx='2' fill='currentColor'/><rect x='17.200' y='11.500' width='4.400' height='7.500' rx='2' fill='currentColor'/><rect x='7.800' y='8.400' width='8.400' height='12.600' rx='1.300' fill='currentColor'/><path d='M9.300 11.200h5.400' stroke='var(--b)' stroke-width='1.700' stroke-linecap='round'/><path d='M9.300 14.300h2.100M9.300 16.500h2.100M9.300 18.700h2.100' stroke='var(--b)' stroke-width='1.100' stroke-linecap='round'/><rect x='12.500' y='13.600' width='2.200' height='5.700' rx='.5' fill='var(--b)'/>",
    shiori: "<path d='M8.6 7.5V5.6A1.9 1.9 0 0 1 10.5 3.7h3a1.9 1.9 0 0 1 1.9 1.9v1.9' fill='none' stroke='currentColor' stroke-width='1.9'/><rect x='2.6' y='7' width='18.8' height='13.4' rx='3.2' fill='currentColor'/><path d='M8 7v13.4M16 7v13.4' stroke='var(--b)' stroke-width='1.3'/>",
    kondate: "<path d='M5 3v4.6a3 3 0 0 0 6 0V3M8 3v18' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/><path d='M17.6 2.4c-2.6 1.2-4 4.4-4 8.4 0 1.5.8 2.4 2.2 2.4h.8V20a1.1 1.1 0 0 0 2.2 0V3.2c0-.7-.6-1.1-1.2-.8z' fill='currentColor'/>",
    kakeibo: "<path d='M5.8 4.6H16a1.6 1.6 0 0 1 1.6 1.6V7H6a1 1 0 0 0 0 1.6h12.4A2.6 2.6 0 0 1 21 11.2v6.4a2.6 2.6 0 0 1-2.6 2.6H5.8A2.8 2.8 0 0 1 3 17.4V7.4A2.8 2.8 0 0 1 5.8 4.6z' fill='currentColor'/><path d='M21 12.2h-4.2a2.1 2.1 0 0 0 0 4.2H21' fill='var(--b)'/><circle cx='17.1' cy='14.3' r='.95' fill='currentColor'/>",
    hibi: "<rect x='3' y='4.5' width='18' height='16.5' rx='3.6' fill='currentColor'/><rect x='7' y='2.4' width='2.2' height='4.6' rx='1.1' fill='currentColor'/><rect x='14.8' y='2.4' width='2.2' height='4.6' rx='1.1' fill='currentColor'/><path d='M5.2 10h13.6' stroke='var(--b)' stroke-width='1.3'/><path d='M7 13.6h10M7 17.2h6' stroke='var(--b)' stroke-width='1.6' stroke-linecap='round'/>" };
  var topW = null;
  var TQ = 'html:not(.pc) ', TN = ':not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)', TT = 'calc(var(--mtsat,env(safe-area-inset-top,0px)) + 64px)';
  var TSTK = function (l) { return l.split(',').map(function (s) { return 'html:not(.pc):not(.lifewide) ' + s + TN; }).join(',') + '{top:' + TT + '!important}'; };
  var THIDE = function (s) { return TQ + s + TN + '::before{display:none!important}'; }, TGHOST = function (s) { return TQ + s + TN + '::before{visibility:hidden!important}'; };
  var TOPCSS = '#mtTop{display:none}html:not(.pc) #mtTop{display:block;position:fixed;left:0;right:0;top:0;z-index:21;height:' + TT + ';background:#f2f2f7;box-sizing:border-box;padding:var(--mtsat,env(safe-area-inset-top,0px)) 8px 0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html.qtyping #mtTop,html.lifewide #mtTop,html.sheetOpen #mtTop,html.land #mtTop{display:none!important}' +
    // 2026-12-12 点検（本人の希望）：上に出る知らせ（更新の知らせ・小さな知らせ・送り待ちの印・試しの帯・警告の印など）は、タブにかぶらないよう、タブの下に出す
    TQ + '#updBar' + TN + ',' + TQ + '#mtPill' + TN + ',' + TQ + '#mtHint' + TN + ',' + TQ + '#testBn' + TN + ',' + TQ + '#wqPill' + TN + ',' + TQ + '#dropZones' + TN + ',' + (FACE === 'squat' ? '' : TQ + '.toast' + TN + ',') + '' + TQ + '.sysalert' + TN + ',' + TQ + '#staleBadge' + TN + '{top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 58px)!important}' +
    // 各アプリの上の帯（#topband。もや対策）は、タブの上はしに少しかぶるので、時計の所の高さだけにする
    TQ + '#topband' + TN + '{height:var(--mtsat,env(safe-area-inset-top,0px))!important}' +
    // 2026-12-13（本人のスクショ）：時計の所を透明にしたら、時計の所の帯がタブの上はしにかぶって、線のように見えた。帯はタブより下に置く
    TQ + '#topband' + TN + ',' + TQ + '#mtBand' + TN + '{z-index:20!important}' +
    'html:not(.pc):not(.qtyping):not(.lifewide):not(.sheetOpen):not(.land) #topband' + TN + ',html:not(.pc):not(.qtyping):not(.lifewide):not(.sheetOpen):not(.land) #mtBand' + TN + '{display:none!important}' +
    '#mtTop nav{display:grid;grid-template-columns:repeat(' + TOPORDER.length + ',1fr);height:52px;box-sizing:border-box;padding:3px;border-radius:999px;background:#fff;box-shadow:0 4px 10px -3px rgba(0,0,0,.13)}' +
    '#mtTop button' + TN + '{--b:#fff;position:relative;display:grid;place-items:center;min-width:0;min-height:0;width:auto;height:46px;margin:0;padding:0;border:0;border-radius:999px;background:none;box-shadow:none;color:#1c1c1e;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '#mtTop button' + TN + '::after{content:"";position:absolute;inset:-6px 0}#mtTop button.cur' + TN + '{background:#e3e3e8;--b:#e3e3e8;color:#007aff}#mtTop button.tap' + TN + '{background:#e3e3e8;--b:#e3e3e8}' +
    // 2026-12-14：タブの段の白・選んだ所の灰色は、要素の地ではなく ::before で描く。iPhoneは時計の所の色を、上の段の「地の色」（灰色）から取るので、白い段を時計のすぐ下まで上げても時計の所が白くならない
    '#mtTop nav' + TN + '{position:relative;isolation:isolate;background:transparent!important;box-shadow:none!important}#mtTop nav' + TN + '::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:999px;background:#fff;box-shadow:0 4px 10px -3px rgba(0,0,0,.13);pointer-events:none}' +
    '#mtTop button' + TN + '{isolation:isolate}#mtTop button' + TN + '::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:999px;background:transparent;pointer-events:none}#mtTop button.cur' + TN + ',#mtTop button.tap' + TN + '{background:transparent!important}#mtTop button.cur' + TN + '::before,#mtTop button.tap' + TN + '::before{background:#e3e3e8}' +
    '#mtTop svg{width:25px;height:25px;pointer-events:none}#mtTop.mt-ld button.cur svg{animation:mtpulse .8s ease-in-out infinite alternate}@keyframes mtpulse{to{opacity:.25}}' +
    '#mtTopM .ver{margin:0;padding:10px 18px 12px;font-size:12px;color:#8e8e93;border-top:.5px solid #e5e5ea;text-align:center}#mtTopM{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.35)}#mtTopM div{position:absolute;left:50%;top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 60px);transform:translateX(-50%);width:230px;background:#fff;border-radius:18px;overflow:hidden}#mtTopM a{display:block;padding:14px 18px;font-size:16px;color:#000;text-decoration:none;cursor:pointer}#mtTopM a + a{border-top:1px solid #e5e5ea}' +
    // 2026-12-17（本人「ウェブ版をアプリ版の見た目と同じに」）: ライフブックの上のタブと同じ形。白い帯はやめ、1つずつ灰色の丸い札を左から並べ、選んでいるアプリは青い札に白い絵
    'html:not(.retro) #mtTop nav' + TN + '{display:flex!important;align-items:center;justify-content:flex-start;gap:3px;padding:0 4px!important}html:not(.retro) #mtTop nav' + TN + '::before{display:none!important}' +
    'html:not(.retro) #mtTop button' + TN + '{flex:none;width:37px!important;height:30px!important;color:#1c1c1e;--b:#e3e3e8}html:not(.retro) #mtTop button' + TN + '::after{inset:-8px -1.5px!important}html:not(.retro) #mtTop button' + TN + '::before{background:rgba(120,120,128,.16)!important}' +
    'html:not(.retro) #mtTop button.cur' + TN + '{color:#fff!important;--b:#007aff}html:not(.retro) #mtTop button.cur' + TN + '::before{background:#007aff!important}html:not(.retro) #mtTop button.tap:not(.cur)' + TN + '::before{background:rgba(120,120,128,.3)!important}html:not(.retro) #mtTop svg' + TN + '{width:19px!important;height:19px!important}';
  var TOPROOM = {
    hibi: 'html:not(.pc):not(.qtyping) #app' + TN + '{top:' + TT + '!important}' + TQ + '#app>header h1' + TN + '{display:none!important}' + TQ + '#app>header' + TN + '{min-height:0!important;padding:2px 0!important}' +
      TQ + '#bar' + TN + '{right:var(--qx)!important}html.qtyping:not(.pc) #bar' + TN + '{right:10px!important}' + TQ + '#map' + TN + '{height:calc(100dvh - var(--mtsat,env(safe-area-inset-top,0px)) - var(--hh,20px) - var(--qb) - 130px)!important}',
    sakuhin: 'html:not(.pc):not(.qtyping) #scr' + TN + '{top:' + TT + '!important}' + THIDE('#app.wrap') + TQ + '.qbar' + TN + '{right:var(--qx)!important}html.qtyping:not(.pc) .qbar' + TN + '{right:10px!important}',
    squat: THIDE('#scr'),
    sanpo: TQ + '#scr' + TN + '{top:' + TT + '!important}' + TQ + '#pl' + TN + '{right:12px!important}' + TQ + 'header' + TN + '{padding-top:2px!important}',
    shiori: TQ + '#app' + TN + '{top:' + TT + '!important;padding-top:0!important}' + THIDE('#top header') + TQ + '#top' + TN + '{top:0!important;margin-top:0!important;padding-top:0!important}' + TQ + '#top header' + TN + '{margin-top:0!important;flex-wrap:nowrap!important}' + TQ + '#top header h1' + TN + '{order:0!important;margin-right:auto!important}' + TQ + '#top header h1 #title' + TN + '{flex:none!important;max-width:100%!important}' + TQ + '#top header h1 #sub' + TN + '{flex:0 1 auto!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important}',
    kondate: TGHOST('main#app') + TSTK('.stkTop'),
    kakeibo: 'html:not(.pc)' + TN + '{padding-top:0!important}' + TGHOST('#app.wrap') + TSTK('#subnav,.subtabs,.monthnav.stk,.txseg,.lifetop,.wigbar,.linkbar,.advsel'),
    shomo: 'html:not(.pc)' + TN + '{padding-top:0!important}' + TQ + '#app.wrap' + TN + '::before{margin-top:11px!important}' + TGHOST('#app.wrap') + TSTK('#subnav,.subtabs,.monthnav.stk,.txseg,.lifetop,.wigbar,.linkbar,.advsel,#view > .isearch').replace(/64px\)!important/, '120px)!important') + TQ + '#cdock' + TN + '{right:14px!important}' +
      TQ + '#app.wrap' + TN + '{margin-top:calc(76px + var(--mtsat,env(safe-area-inset-top,0px)))!important}' + TQ + '#view .bhead' + TN + ',' + TQ + '.apph1' + TN + '{display:none!important}'
  };
  // ---- 上の段（2026-12-13 本人の希望・ファイルアプリのような形。まず消耗品帳で試す）：左に「戻る・進む」、真ん中に今の画面の名前、右に「…」 ----
  //   戻る・進むは、このアプリの中で開いた画面を覚えておいて行き来する（トップに戻ってから、さっきの画面へ「進む」で戻れる）。
  //   開いた瞬間から同じ形で出す（topPaint と同じとき）。中身の場所は最初から空けておく（TOPROOM）
  var NAVC = {
    shomo: { home: '', get: function () { var U = g('UI'); return U ? (U.box || '') : null; },
      set: function (k) { var v = document.getElementById('view'); if (!v) return; var b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.act = 'box'; b.dataset.k = k; v.appendChild(b); b.click(); if (b.isConnected) b.remove(); },
      title: function (k) { var L = g('BOXL2'); return (k && L && L[k]) || '消耗品帳'; },
      sel: '[data-act="box"]', el: '#view', glyph: '#cdock .cds,#cdock .cda,#cqbar .cqx,#cqbar .cqc', dirOf: function (el) { return el.dataset.k ? 1 : -1; } },
    // 2026-12-13（本人の希望）: 上の段・すべる動き・押したときの手ごたえを、全部のアプリに広げる
    hibi: { home: '', get: function () { var F = g('F'); if (!F) return null; return F.map ? 'map' : F.lock.map(function (k) { return '🔒' + k; }).concat(F.kinds).join(','); },
      set: function (k) { var F = g('F'), R = g('render'); if (!F || !R) return; F.map = k === 'map'; F.kinds = []; F.lock = [];
        if (k && k !== 'map') k.split(',').forEach(function (x) { if (x.indexOf('🔒') === 0) F.lock.push(x.slice(2)); else F.kinds.push(x); });
        F.n = 80; var a = document.getElementById('app'); if (a) a.scrollTop = 0; R(); },
      title: function (k) { return !k ? '日々記録帳' : k === 'map' ? '地図' : k.replace(/🔒/g, '').replace(/,/g, '・'); },
      el: '#main', glyph: '#bar #fbtn,#bar #qbtn,#bar #add,#bar #qend,#bar #qx', room: '#app{top:@B}#map{height:calc(100dvh - var(--mtsat,env(safe-area-inset-top,0px)) - var(--hh,20px) - var(--qb) - 186px)}' },
    sanpo: { home: 'box', get: function () { var v = g('view'); return v == null ? null : v; },
      set: function (k) { var go = g('go'); if (document.documentElement.classList.contains('srch') && g('sClose')) g('sClose')(); if (go) go(k || 'box'); },
      title: function (k) { var T = g('TITLES'); return (T && T[k]) || 'ニュースとレーニング'; },
      sel: '#box [data-go],#sres .sr[data-k="net"]', key: function (el) { return el.dataset.go || 'find'; }, el: '#scr > main', dirOf: function () { return 1; },
      glyph: '#fab .cir,#sbar #sqx,#sbar #sclose', hide: '#scr > header', room: '#scr{top:@B}#sres{top:@B}' },
    sakuhin: { items: function () { try { return window.skNavItems ? window.skNavItems() : null; } catch (e) { return null; } },   // 2026-12-13（本人の決定）: 一覧の「選択」は「…」の中へ（作品鑑賞帳が skNavItems で中身を渡す）
      home: '', get: function () { var h = decodeURIComponent(location.hash.slice(1)); return /^(follow|queue)?$/.test(h) ? '' : h === 'taste' ? 'chat-taste' : h; },
      set: function (k) { if (k) location.hash = k; else if (location.hash && location.hash !== '#') location.hash = ''; },
      title: function (k) { if (!k) return '作品鑑賞帳';
        // 作品鑑賞帳の中の値は外から読めないので、画面に書いてある見出しを使う（見出しそのものは上の段と重なるので隠している）
        var tx = function (q) { var e = document.querySelector(q); return e && e.textContent.trim(); };
        if (k.indexOf('box-') === 0) return tx('.bhead .btt h2') || { follow: '追いかけ', cand: '追いかけ候補', queue: '観たい', rec: 'おすすめ' }[k.slice(4)] || '作品鑑賞帳';
        if (k === 'chat') return '設定'; if (k.indexOf('chat-') === 0) return tx('.chat-head .ctitle') || '相談';
        return tx('#app h1:not(.apph1)') || tx('#app h2') || '作品'; },
      sel: '#homeBox .hrow:not(#recLog),a[href^="#w-"],a.gearb,a[href^="#chat-"]', key: function (el) { var h = (el.getAttribute('href') || '').replace(/^#/, ''); return h || null; }, el: '#app', dirOf: function () { return 1; },
      glyph: '#fbtn,#qbtn,#netBtn,#qx,.gearb,#bsx', hide: '.apph1,.bhead .bback,.bhead .btt h2,.qback,#back,#backList,.chat-head .ctitle,.subrow .hback', room: '#scr{top:@B}' },
    kakeibo: { home: 'top', get: function () { var U = g('UI'); if (!U) return null; var n = U.nav && U.nav[U.nav.length - 1]; return n ? n.s + ':' + (n.s === 'grp' ? n.g : n.key) : (U.tab || 'top'); },
      set: function (k) { var U = g('UI'), R = g('render'), T = g('toTop'), gs = g('getSY'); if (!U || !R) return;
        var p = U.nav[U.nav.length - 2], pk = p ? p.s + ':' + (p.s === 'grp' ? p.g : p.key) : U.tab;
        if (U.nav.length && k === pk) { g('navBack')(); return; }
        var i = k.indexOf(':');
        if (i < 0) { var b = document.querySelector('.tabs [data-tab="' + k + '"]'); if (b) { b.click(); return; } U.tab = k; U.nav = []; R(); if (T) T(); return; }
        var t = k.slice(0, i), id = k.slice(i + 1), sy = gs ? gs() : 0; U.nav.push(t === 'grp' ? { s: t, g: id, sy: sy } : { s: t, key: id, sy: sy }); R(); if (T) T(); },
      title: function (k) { if (!k || k === 'top') return '家計予算帳'; var T = { life: 'ライフ', tx: '入出金', cf: '家計簿', bal: '残高', tax: '税金' }; if (T[k]) return T[k];
        var i = k.indexOf(':'), t = k.slice(0, i), id = k.slice(i + 1);
        try { if (t === 'cat') return g('keyTitle')(id); if (t === 'acct') return (g('ACCT_KEY') || {})[id] || '口座';
          var c = (g('colsOf')(g('curYm')()) || []).find(function (x) { return x.k === id; }); return (g('GN') || {})[id] || (c && c.n) || (id === 'sav' ? '貯蓄' : '家計予算帳'); } catch (e) { return '家計予算帳'; } },
      arrow: function (k) { var U = g('UI'); if (k !== 'top' || !U || U.tab !== 'top' || (U.nav && U.nav.length) || document.documentElement.classList.contains('pc')) return null;
        var L = g('topYms')(), ym = g('curYm')(), i = L.indexOf(ym); return { b: i > 0, f: i >= 0 && i < L.length - 1, go: function (d) { var t = L[i + d]; if (!t) return; U.cym = t; g('render')(); } }; },
      items: function () { var h = g('howtoSheet'); return [['📖 家計簿のつけ方', function () { if (h) h(); }], ['🧴 消耗品帳', function () { (leaving = true, location).href = ROOT + 'shomo/'; }]]; },   // 2026-12-13: 右上のメニューの中身を「…」へ
      sel: '#view [data-act="cat"],#view [data-act="acct"],#view .cgrp [data-act="grp"]', key: function () { return null; }, el: '#view', dirOf: function () { return 1; },
      glyph: '.monthnav .navbtn,.monthnav .ssbtn,.alicon,.fab', hide: '.mnback',
      room: '#app.wrap{margin-top:calc(76px + var(--mtsat,env(safe-area-inset-top,0px)))}#subnav,.subtabs,.monthnav.stk,.txseg,.lifetop,.wigbar,.linkbar,.advsel{top:@B}' },
    kondate: { home: '', get: function () { var S = g('S'); if (!S) return null; if (S.tab === 'menu') return ''; if (S.tab === 'stock') return S.stockSub || 'hub'; return S.tab; },
      set: function (k) { var S = g('S'), D = g('draw'); if (!S || !D) return; S.stockSort = false;
        if (!k) S.tab = 'menu'; else if (k === 'hub') { S.tab = 'stock'; S.stockSub = ''; } else if (k === 'recipes' || k === 'tools') S.tab = k; else { S.tab = 'stock'; S.stockSub = k; }
        D(); window.scrollTo(0, 0); },
      title: function (k) { return { '': '献立', hub: '台所', buy: '買い物リスト', use: '今週使う物', later: '来週以降に使う物', rest: '残る物', recipes: 'レシピ一覧', tools: '器具一覧' }[k || ''] || '献立買物帳'; },
      bar: function (k) { return !!k; },   // 献立の画面は、上の段を出さずに、いつもの段の真ん中に題名を出す（本人の希望）
      sel: '#app .hub [data-go],#app [data-hub]', key: function (el) { return el.hasAttribute('data-hub') ? 'hub' : (el.dataset.go || null); }, el: 'main#app',
      dirOf: function (el) { return el.hasAttribute('data-hub') ? -1 : 1; },
      glyph: '#fabs #fabS,#fabs #fabA,#fabs #reb,#fabs #fabM,.calacts button', hide: '.backb[data-hub],.stkTop .h2row h2,h1.bigt,.ntitle,#moreBtn', acts: true,
      room: 'main#app{margin-top:calc(76px + var(--mtsatx,0px))}.stkTop{top:@B}' },
    squat: { home: 'list', get: function () { return document.documentElement.classList.contains('indet') ? (snCur ? 'a:' + snCur : 'art') : 'list'; },
      set: function (k) { if (k === 'list') { history.back(); return; } if (k.indexOf('a:') !== 0) return; var L = document.getElementById('list'); if (!L) return;
        var rw = document.createElement('div'); rw.className = 'row'; rw.hidden = true; rw.dataset.id = k.slice(2); L.appendChild(rw); snCur = k.slice(2); rw.click(); if (rw.isConnected) rw.remove(); },
      title: function (k) { if (k === 'list') return 'スクワットニュース'; var h = document.querySelector('#detView .ab h2'); return h ? h.textContent : '記事'; },
      sel: '#list .row[data-id],#relList .row[data-id]', key: function (el) { snCur = el.dataset.id; return 'a:' + el.dataset.id; }, el: '#scr', dirOf: function () { return 1; },
      glyph: '#qbar .cir,#dbar .cir,#dqUp,#dqDn,.tools .ib', hide: '.dnav #back,.dnav .dpos', room: 'body{--tt:@B}' },
    shiori: { home: 'shiori', get: function () { return g('view') || null; },
      set: function (k) { var f = g('setView'); if (f && k !== g('view')) f(k); },
      title: function (k) { var S = g('S'); return k === 'col' ? 'ポケット' : k === 'trips' ? '旅を選ぶ' : (S && S.trip && S.trip.title) || '旅のしおり'; },
      sel: '#trips [data-trip]', key: function () { return 'shiori'; }, el: '#app', dirOf: function () { return 1; },
      glyph: '#nbar .plus', hide: '#top header', room: '#app{top:@B}' }
  }[FACE];
  var snCur = '';
  // 2026-12-13（本人の希望・写真アプリの画像）: 下の丸いボタンの大きさ（48px）と、出る場所（下から12px・左右は画面の8.4%）を全アプリでそろえる。
  //   日々記録帳・作品鑑賞帳・さんぽっどキャスト・スクワットニュースは、もともとこの形。旅のしおりは、ボタンの後ろの帯をなくして、後ろの画面を透かす
  // 2026-12-13（本人の希望・電話アプリの画像）: 上の縁の位置は変えずに、下へ大きく（高さ48px → 62px）。下のすき間は ホームバーの高さ−14px（iPhone 13 mini で20px）
  var BQ = 'max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))', BX = 'max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))', BH = '52px';
  // 2026-12-14（本人の希望）: 機種ごとに画面の角の丸みがちがうので、下のボタンのすき間を 画面の角の丸み − ボタンの角の丸み（52÷2＝26）にする。
  //   画面の大きさ（縦向きの幅×高さ）で機種を見分ける。表にない機種は上の数（iPhone 13 mini 向け）のまま。開くたびに自動で決まる
  (function () {
    var w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
    var R = { '375x812': 44, '393x852': 55, '402x874': 62 }[w + 'x' + h];   // iPhone 13 mini ／ iPhone 15 ／ iPhone 17
    if (R && /iPhone/.test(navigator.userAgent)) { BQ = BX = (R - 26) + 'px'; }
  })();
  var CIRC = function (box, cir, pill, side) { return box + '{bottom:@Q;height:@H' + (side === 'r' ? ';right:@X' : ';left:@X;right:@X') + '}' + cir.split(',').map(function (c) { return box + ' ' + c; }).join(',') + '{width:@H;height:@H}' + cir.split(',').map(function (c) { return box + ' ' + c + ' svg'; }).join(',') + '{width:25px;height:25px}' + (pill ? box + ' ' + pill + '{height:@H}' : ''); };
  var BTM = {
    hibi: CIRC('#bar', '.cir', '.qp'),
    sakuhin: CIRC('#qForm', '.qside', '.qpill'),
    squat: CIRC('#qbar', '.cir', '.qp'),
    sanpo: CIRC('#fab', '.cir', '', 'r'),
    shomo: '#cdock{left:@X;right:@X;bottom:@Q;height:@H}#cdock .cds,#cdock .cda{width:@H;height:@H}#cdock .cds svg{width:25px;height:25px}#cdock .cda svg{width:28px;height:28px}#cdock .cdw{height:@H;padding:4px}#cdock .cdw button{height:44px;min-width:44px}#cdock nav{height:@H}',
    kondate: '.calbar{height:@H;margin:10px -6px 0}.calbar .calpill{height:@H}.calbar .calacts button{height:@H;width:50px}#fabs{left:@X;bottom:@Q;padding:4px}#fabs .fab,#fabs .fab2{height:44px;width:56px}#fabs .fabtoday{width:66px}#fabs svg{width:25px;height:25px}#tabs{right:@X;bottom:@Q;padding:4px}#tabs button{height:44px;min-height:44px;min-width:60px}',
    // 家計予算帳（2026-12-13 本人の希望）: 右下はトップ・ライフ（献立買物帳の献立・台所と同じ形）、左下は「今月」と「！」。月の ‹ › は上の段の ‹ › で兼ねる。「実績・予算」は月の枠の外に月と同じくらいの字で
    kakeibo: 'nav.tabs.bottom{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none;left:auto;right:@X;width:auto;max-width:none;transform:none;bottom:@Q;padding:4px;height:@H;box-sizing:border-box;grid-template-columns:repeat(2,62px);gap:0}nav.tabs.bottom::before{left:0;right:0;top:0;bottom:0;border-radius:999px}nav.tabs.bottom button{height:44px;min-height:44px;width:62px;padding:2px 0;border-radius:999px}' +
      '#kfabs{position:fixed;left:@X;bottom:@Q;z-index:9;display:flex;gap:2px;padding:4px;border-radius:999px;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);box-shadow:0 2px 14px rgba(0,0,0,.16)}#kfabs[hidden],#kfabs [hidden]{display:none}' +
      '#kfabs button{height:44px;border:0;background:none;padding:0;display:grid;place-items:center;border-radius:999px;color:#1c1c1e;cursor:pointer}#kfabs .kft{min-width:66px;font-size:17px;font-weight:400}#kfabs .kfal{width:44px}#kfabs .kfal i{width:26px;height:26px;border-radius:50%;background:#ff3b30;color:#fff;font-style:normal;font-weight:700;font-size:16px;line-height:26px;text-align:center}' +
      '#kfBub{position:fixed;left:var(--kfL,@X);top:var(--kfT,auto);bottom:auto;z-index:30;max-width:calc(100vw - var(--kfL,8px) - 12px)}#kfBub[hidden]{display:none}#kfBub .pn{background:#fff;border-radius:22px;box-shadow:0 8px 40px rgba(0,0,0,.18);padding:14px 16px;transform-origin:22px -8px;animation:mtNavIn .32s cubic-bezier(.2,.9,.25,1.12) both}#kfBub.out .pn{animation:mtNavOut .18s ease-in both}' +
      '#kfBub .kfm{margin:0;font-size:15px;line-height:1.45;font-weight:600;color:#1c1c1e}#kfBub .kfm.neg{color:#ff3b30}#kfBub .kfn{display:block;width:100%;margin-top:10px;height:40px;border:0;border-radius:12px;background:#f2f2f7;font-size:15px;color:#1c1c1e}#kfBub .kfm:only-child{margin:0}' +
      '.ios .imsg{display:none}.monthnav .navbtn,.monthnav .alicon.inl{display:none}.pgnav .pgtag{padding:5px 12px;margin:0 0 0 4px;font-size:1.05rem;font-weight:700;line-height:1.2;border-radius:999px}.pgnav.act .pgtag{background:#ecdcdd;color:#6b4a4e}.pgnav.bud .pgtag{background:#e5e5ea;color:#3a3a3c}' +
      // 2026-12-13（本人の希望）: 月の段を詰める。月は真ん中のまま、実績・予算はそのすぐ右（左はしは取りやめ）。右上のスプレッドシートのボタンは「…」の中へ移したので出さない
      '.monthnav.pgnav{padding:0;margin:-5px 0 -6px;min-height:0;height:30px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.monthnav.pgnav .ssbtn,.monthnav.pgnav .ckic{display:none}.monthnav.pgnav strong{grid-column:2;padding-top:0;padding-bottom:0;height:30px;display:grid;align-items:center}.monthnav.pgnav .pgtag{grid-column:3;justify-self:start;position:static;transform:none;margin:0 0 0 6px;padding:0 12px;height:30px;line-height:30px;font-size:.85rem}' +
      // 2026-12-14（本人の希望）: 「！」は月のすぐ左。月と「収入」の間を詰めて、収入から下（下のボタンは除く）を上へ
      '.monthnav.pgnav .kfal{grid-column:1;grid-row:1;justify-self:end;margin:0 6px 0 0;width:30px;height:30px;border:0;background:none;padding:0;display:grid;place-items:center;cursor:pointer}.monthnav.pgnav .kfal[hidden]{display:none}.monthnav.pgnav .kfal i{width:24px;height:24px;border-radius:50%;background:#ff3b30;color:#fff;font-style:normal;font-weight:700;font-size:15px;line-height:24px;text-align:center}.monthnav.pgnav{margin-bottom:-14px}.monthnav.pgnav+section.ios>.ihd:nth-child(2){margin-top:4px}',
    // ぼかし（backdrop-filter）は、下で予定がスクロールするたびに描き直すので重い。ぼかさず、ほぼ白にする（2026-12-13 本人の指摘：スクロールがカクつく）
    shiori: '.pill,.plus{-webkit-backdrop-filter:none;backdrop-filter:none}.pill,.plus:not(.on){background:rgba(255,255,255,.97)}.nbar{position:fixed;left:@X;right:@X;bottom:@Q;padding:0;height:@H;gap:8px}.pill{padding:4px}.pill button{height:44px;min-width:88px;padding:0 12px;font-size:11px;gap:1px}.pill svg{width:23px;height:23px}.plus{width:@H;height:@H}.plus svg{width:25px;height:25px}.nbar .xbtn{width:@H;height:@H;margin-right:0}#list .dvl{padding-bottom:calc(@Q + 68px)}#col,#trips{padding-bottom:calc(@Q + 72px)}'
  }[FACE] || '';
  // 2026-12-13（本人が1つずつ決めた）: アプリどうしでそろえる。下のバー（52px・同じ余白）、家計の＋、入力らんの字（16px・勝手な拡大を防ぐ）、
  //   小さいボタンの押せる範囲（見た目はそのままで44px）、押した感じ（縮む・灰色の背景をやめる）。下の余白の変数（--qb --qx --bb）も新しい式にそろえる
  var SAME = 'html:not(.pc){--qb:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px));--qx:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px));--bb:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))}html:not(.pc) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea){font-size:16px!important}' + ({
    hibi: ".phs .x{position:absolute}.phs .x::before{content:'';position:absolute;inset:-11px}",
    sakuhin: ".phs .x::before{content:'';position:absolute;inset:-11px}html:not(.pc) .qback{width:52px!important;height:52px!important}html:not(.pc) #selMenu button:active{background:none!important}",
    squat: "html:not(.pc):not(.indet0) #dbar{left:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;right:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;bottom:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important}html:not(.pc) #dbar .cir{width:52px!important;height:52px!important}html:not(.pc) #dbar .dpill{height:52px!important;padding:0 4px!important}html:not(.pc) #dbar .dpill button{height:44px!important}html:not(.pc) .ib:active{background:none!important}html:not(.pc) .chip{position:relative}html:not(.pc) .chip::before{content:'';position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}",
    sanpo: "html:not(.pc):not(.styping) #sbar{left:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;right:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;bottom:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important}html:not(.pc) #sbar .spill{height:52px!important}html:not(.pc) #sclose{width:52px!important;height:52px!important}html:not(.pc) #sqx{width:44px!important}html:not(.pc) #pl{left:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;right:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;bottom:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;height:52px!important;border-radius:999px!important}html:not(.pc) .seg button,html:not(.pc) .show button{position:relative}html:not(.pc) .seg button::before,html:not(.pc) .show button::before{content:'';position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}",
    shomo: "html:not(.pc):not(.cqtyping) #cqbar{left:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;right:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;bottom:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important}html:not(.pc) #cqbar .cqp{height:52px!important}html:not(.pc) #cqbar .cqx{width:52px!important;height:52px!important}html:not(.pc) #cqbar .cqc{width:44px!important}",
    kakeibo: "html:not(.pc) .fab{right:max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))!important;bottom:calc(max(8px,calc(env(safe-area-inset-bottom,0px) - 16px)) + 64px)!important;width:52px!important;height:52px!important;background:#fff!important;color:#1c1c1e!important;box-shadow:0 2px 14px rgba(0,0,0,.16)!important;font-size:22px!important}html:not(.pc) .fab.on{background:#007aff!important;color:#fff!important}html:not(.pc) .pgnav .pgtag{position:relative}html:not(.pc) .pgnav .pgtag::before{content:'';position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}",
    kondate: "html:not(.pc) .tilebtn:active,html:not(.pc) .brow:active,html:not(.pc) .bstamp:active{transform:none!important}html:not(.pc) .sheet-body.ms .mstb button:active{background:none!important}html:not(.pc) .seg button,html:not(.pc) .chip,html:not(.pc) .cartbtn .ck{position:relative}html:not(.pc) .seg button::before,html:not(.pc) .chip::before{content:'';position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}html:not(.pc) .cartbtn .ck::before{content:'';position:absolute;inset:-9px}"
  }[FACE] || '');
  var BTMCSS = BTM ? BTM.replace(/@Q/g, BQ).replace(/@X/g, BX).replace(/@H/g, BH).replace(/(^|\})([^{}]+)\{/g, function (m, a, sl) { return a + sl.split(',').map(function (x) { x = x.trim(); var i = x.indexOf('::'); return i < 0 ? TQ + x + TN + TN : TQ + x.slice(0, i) + TN + TN + x.slice(i); }).join(',') + '{'; }).replace(/;/g, '!important;').replace(/([^;!])\}/g, '$1!important}') : '';
  // 作品鑑賞帳のトップでは、絞り込みのボタンは見えないのに場所だけ取っていた。大きくしたボタンで検索の枠がせまくなるので、場所も取らないようにする
  if (FACE === 'sakuhin') BTMCSS += 'html.skhome:not(.pc) #qForm #fbtn' + TN + TN + '{display:none!important}';
  var navW = null, navS = { b: [], f: [], c: null }, navBusy = false, NQ = 'html.mtNB:not(.pc):not(.qtyping):not(.sheetOpen):not(.lifewide):not(.land) ';
  var NAVCSS = '#mtNav{display:none}html:not(.pc) #mtNav{display:grid;grid-template-columns:104px 1fr 104px;align-items:center;position:fixed;left:0;right:0;top:' + TT + ';height:52px;padding:0 8px;box-sizing:border-box;background:#f2f2f7;z-index:21;-webkit-user-select:none;user-select:none}' +
    'html.qtyping #mtNav,html.lifewide #mtNav,html.sheetOpen #mtNav,html.land #mtNav{display:none!important}' +
    '#mtNav .acts{justify-self:end}#mtNav .acts svg{stroke-width:2.4}#mtNav .acts.ns .as{display:none}' +
    '#mtNav .nb{justify-self:start;display:flex;height:52px;border-radius:999px;background:#fff;box-shadow:0 1px 8px rgba(0,0,0,.12)}' +
    '#mtNav button' + TN + '{all:unset;display:grid;place-items:center;width:50px;height:52px;color:#1c1c1e;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    // 押した瞬間に、押した矢印だけがすっと薄くなり、離すと戻る（2026-12-13 本人の希望・ファイルアプリの矢印のように）
    //   お手本の動画に合わせて：押すと 0.12 秒でなめらかに薄くなり、画面が変わったあと 0.25 秒で新しい色に戻る。ボタン全体が薄くなる共通の動き・四角い灰色は出さない
    (NAVC && NAVC.room ? NAVC.room.replace(/@B/g, 'calc(var(--mtsat,env(safe-area-inset-top,0px)) + 120px)').replace(/(^|\})([^{}]+)\{/g, function (m, a, sl) { return a + sl.split(',').map(function (x) { return NQ + x.trim() + TN; }).join(',') + '{'; }).replace(/;/g, '!important;').replace(/([^;!])\}/g, '$1!important}') : '') +
    (NAVC && NAVC.hide ? NAVC.hide.split(',').map(function (x) { return NQ + x.trim() + TN; }).join(',') + '{display:none!important}' : '') +
    (NAVC && FACE !== 'shomo' ? ['#updBar', '#mtPill', '#mtHint', '#testBn', '#wqPill', '#dropZones', '.sysalert', '#staleBadge'].map(function (x) { return NQ + x + TN + TN; }).join(',') + '{top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 126px)!important}' : '') +
    'html:not(.mtNB) #mtNav{display:none!important}' + BTMCSS + SAME +
    '.mtWait>*{visibility:hidden!important}#mtNav button svg{transition:opacity .25s ease-out}#mtNav button.dn svg{opacity:.12;transition:opacity .12s ease-out}' +
    //   2026-12-13（本人の希望）: 下の虫眼鏡・＋・検索の×も、矢印と同じ「絵だけ薄くなる」手ごたえにする。全体が薄くなる共通の動きは重ねない
    (NAVC && NAVC.glyph ? NAVC.glyph + '{-webkit-tap-highlight-color:transparent!important}' + NAVC.glyph.split(',').map(function (x) { return x + ' svg'; }).join(',') + '{transition:opacity .25s ease-out}' +
      NAVC.glyph.split(',').map(function (x) { return x + '.dn svg'; }).join(',') + '{opacity:.12;transition:opacity .12s ease-out}' +
      NAVC.glyph.split(',').map(function (x) { return x + TN + TN + ':active'; }).join(',') + '{opacity:1!important}' : '') +
    //   フォルダの行（なくなりそう・買い置き など）は、押しても何も変えない（灰色に塗らない・薄くしない）。押したことは、すべる動きで分かる
    (NAVC && NAVC.sel ? NAVC.sel.split(',').map(function (x) { return x + TN + TN + ':active'; }).join(',') + '{opacity:1!important;background:inherit}' : '') +
    '#mtNav button' + TN + ':active{opacity:1!important}#mtNav button' + TN + '{background:none!important;-webkit-tap-highlight-color:transparent!important}#mtNav .nb{overflow:hidden}#mtNav .nb button' + TN + '{border-radius:999px}' +
    '#mtNav button:disabled' + TN + '{color:#c7c7cc;cursor:default}#mtNav svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
    '#mtNav h2' + TN + '{margin:0;font-size:min(17px,4.2vw);font-weight:600;color:#000;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.04em}' +
    '#mtNav .more' + TN + '{justify-self:end;width:52px;height:52px;border-radius:999px;background:#fff;box-shadow:0 1px 8px rgba(0,0,0,.12)}#mtNav .more svg{fill:currentColor;stroke:none}' +
    '#mtNavM{position:fixed;inset:0;z-index:99999}#mtNavM .pn{position:absolute;right:8px;top:calc(' + TT + ' + 4px);min-width:250px;max-width:calc(100vw - 24px);background:#fff;border-radius:22px;box-shadow:0 8px 40px rgba(0,0,0,.18);padding:6px 0;transform-origin:calc(100% - 20px) 20px;' +
    'animation:mtNavIn .32s cubic-bezier(.2,.9,.25,1.12) both}#mtNavM.out .pn{animation:mtNavOut .2s ease-in both}' +
    '@keyframes mtNavIn{from{opacity:0;transform:scale(.25)}to{opacity:1;transform:none}}@keyframes mtNavOut{from{opacity:1;transform:none}to{opacity:0;transform:scale(.25)}}' +
    '#mtNavM a{display:flex;align-items:center;gap:12px;padding:11px 18px;font-size:16px;color:#000;text-decoration:none;cursor:pointer}#mtNavM a svg{width:21px;height:21px;flex:none;fill:none;stroke:#1c1c1e;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    // 画面の切り替え（2026-12-13 本人の希望・iPhoneの標準の動き）：進むときは新しい画面が右からすべり込み、前の画面は少し左へずれて奥に下がる。戻るときはその逆。
    //   上のアプリの一覧と上の段は動かさない（題名だけ入れ替わる）
    'html:not(.pc) #mtNav{view-transition-name:mt-nav}html:not(.pc) #mtNav h2{view-transition-name:mt-ttl}' +
    'html.mtVT::view-transition-group(root){animation-duration:.38s}html.mtVT::view-transition-old(mt-nav),html.mtVT::view-transition-new(mt-nav){animation:none}' +
    'html.mtVT::view-transition-group(mt-ttl){animation-duration:.3s}html.mtVT::view-transition-group(mt-top){animation:none}' +
    'html.mtVT::view-transition-old(root),html.mtVT::view-transition-new(root){animation-duration:.38s;animation-timing-function:cubic-bezier(.25,.85,.3,1);animation-fill-mode:both;mix-blend-mode:normal}' +
    'html.mtVT.mtFw::view-transition-old(root){animation-name:mtOutL}html.mtVT.mtFw::view-transition-new(root){animation-name:mtInR}' +
    'html.mtVT.mtBw::view-transition-old(root){animation-name:mtOutR;z-index:1}html.mtVT.mtBw::view-transition-new(root){animation-name:mtInL}' +
    '@keyframes mtInR{from{transform:translateX(100%);filter:drop-shadow(0 0 0 rgba(0,0,0,0))}to{transform:none;filter:drop-shadow(-6px 0 14px rgba(0,0,0,.12))}}' +
    '@keyframes mtOutL{from{transform:none;filter:brightness(1)}to{transform:translateX(-30%);filter:brightness(.93)}}' +
    '@keyframes mtOutR{from{transform:none;filter:drop-shadow(-6px 0 14px rgba(0,0,0,.12))}to{transform:translateX(100%);filter:drop-shadow(0 0 0 rgba(0,0,0,0))}}' +
    '@keyframes mtInL{from{transform:translateX(-30%);filter:brightness(.93)}to{transform:none;filter:brightness(1)}}' +
    '#mtNavM.bl .pn{right:auto;left:' + BX + ';top:auto;bottom:calc(' + BQ + ' + 60px);transform-origin:20px calc(100% - 20px)}' +
    '#mtNavM hr{border:0;border-top:.5px solid #e5e5ea;margin:6px 0}#mtNavM .ver{margin:0;padding:6px 18px 8px;font-size:12px;color:#8e8e93}';
  function navSave() { try { sessionStorage.setItem('mtNav:' + FACE, JSON.stringify(navS)); } catch (e) { } }
  function navPaint() { if (!navW) return; var c = navS.c == null ? NAVC.home : navS.c; document.documentElement.classList.toggle('mtNB', !NAVC.bar || !!NAVC.bar(c)); var ac = navW.querySelector('.acts'); if (ac) ac.classList.toggle('ns', !document.getElementById('fabS'));
    var ar = NAVC.arrow ? NAVC.arrow(c) : null;   // 画面によっては、‹ › が別の役（家計予算帳のトップは、前の月・次の月）
    navW.querySelector('.bk').disabled = ar ? !ar.b : !navS.b.length; navW.querySelector('.fw').disabled = ar ? !ar.f : !navS.f.length; var t = NAVC.title(c); var h = navW.querySelector('h2'); if (h.textContent !== t) h.textContent = t; }
  function navSync() { if (!NAVC || navBusy) return; var s = NAVC.get(); if (s == null || s === navS.c) return;
    if (navS.c == null) { if (s !== NAVC.home && !navS.b.length) navS.b = [NAVC.home]; }
    else if (navS.b.length && navS.b[navS.b.length - 1] === s) { navS.b.pop(); navS.f.push(navS.c); }      // アプリ自身の「戻る」（左はしのスワイプなど）
    else if (navS.f.length && navS.f[navS.f.length - 1] === s) { navS.f.pop(); navS.b.push(navS.c); }
    else { navS.b.push(navS.c); navS.f = []; if (navS.b.length > 30) navS.b.shift(); }
    navS.c = s; navSave(); navPaint(); }
  // 画面の切り替え（2026-12-13 本人の希望・iPhoneの標準の動き）。iPhone では View Transitions が効かなかったので、前の画面の写しを使って自分で動かす
  //   進む：新しい画面が右からすべり込み、前の画面は少し左へずれて暗くなる。戻る：今の画面が右へ抜け、前の画面が左から戻る
  var slideW = null, slideN = 0;
  // 2026-12-13（作品鑑賞帳・本人の画面収録）: 画面の中の「下に固定のボタン」（検索・⚙・＋ など）は、すべる間は画面に付けて動かす。
  //   そのままだと、動いている画面を基準に置き直されて、画面の途中の高さに出たり消えたりした。今の位置を測って、同じ位置に置いたまま一緒に動かす
  // 2026-12-14（本人の希望・動きの点検）: スクワットニュースの一覧は約1万個の部品があり、行の中は見えるまで描かない作り（content-visibility）。
  //   固定の物を探すときに行の中まで見た目を調べると、描いていない所を全部計算し直して、押してからすべり出すまで止まった（パソコンでも0.06〜0.08秒）。
  //   行の中に固定の物は無いので、行の中は調べない（調べる数が 10826 → 776、0.077秒 → 0.002秒）
  var FXSEL = FACE === 'squat' ? '*:not(#list > .row *)' : '*';
  function fixList(root) { var out = []; try { root.querySelectorAll(FXSEL).forEach(function (x, i) { if (getComputedStyle(x).position === 'fixed') out.push([i, x.getBoundingClientRect()]); }); } catch (e) { } return out; }
  function fixPin(root, list, top0, left0, undo) { if (!list.length) return; var all = root.querySelectorAll(FXSEL);
    list.forEach(function (p) { var x = all[p[0]], q = p[1]; if (!x) return; if (undo) undo.push([x, x.getAttribute('style')]);
      x.style.setProperty('position', 'absolute', 'important'); x.style.setProperty('top', (q.top - top0) + 'px', 'important'); x.style.setProperty('left', (q.left - left0) + 'px', 'important');
      x.style.setProperty('bottom', 'auto', 'important'); x.style.setProperty('right', 'auto', 'important'); x.style.setProperty('width', q.width + 'px', 'important'); x.style.setProperty('margin', '0', 'important'); }); }
  function slide(d, fn) {   // d: 1 = 進む、-1 = 戻る
    var R = document.documentElement, E = NAVC && NAVC.el ? document.querySelector(NAVC.el) : null;
    if (slideW) { try { slideW.remove(); } catch (e) { } slideW = null; }
    if (!E || !E.animate || R.classList.contains('pc')) { fn(); return; }   // 「視差効果を減らす」がオンでもすべらせる（本人がこの動きを望んでいるため）
    var r = E.getBoundingClientRect(), fixOld = fixList(E), W = document.createElement('div'), C = E.cloneNode(true);
    W.id = 'mtSlide'; W.setAttribute('aria-hidden', 'true');
    // 2026-12-13（作品鑑賞帳・iPhone）: 画面が「動かない枠」（#scr など position:fixed）の中にあるアプリでは、前の画面の写しを、その枠の外（画面全体）に置くと、
    //   iPhone だけ写しが下にずれて縮み、新しい画面も写しの後ろに隠れた。写しは同じ枠の中に、同じ位置で置く
    var A = E.parentElement; while (A && A !== document.body && getComputedStyle(A).position !== 'fixed') A = A.parentElement; if (A === document.body) A = null;
    var aR = A ? A.getBoundingClientRect() : null;
    if (A) W.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;left:' + (A.scrollLeft) + 'px;top:' + (A.scrollTop) + 'px;width:' + A.clientWidth + 'px;height:' + A.clientHeight + 'px;z-index:' + (d > 0 ? 1 : 3) + (d > 0 ? ';background:#f2f2f7' : '');
    else W.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:' + (d > 0 ? 19 : 20) + (d > 0 ? ';background:#f2f2f7' : '');
    var pos = getComputedStyle(E).position, fixE = pos === 'fixed' || pos === 'absolute';   // 画面全体がスクロールする枠（固定）のアプリもある
    var cl = A ? r.left - aR.left : r.left, ct = A ? r.top - aR.top : r.top;
    // 2026-12-13: 高さを min-height で足すと、中身を並べる箱（グリッド）が縦に広がって中身が下へずれた（作品鑑賞帳）。下の余白で足す
    var padB = Math.max(0, Math.round(innerHeight - r.top - r.height)), pb0 = parseFloat(getComputedStyle(E).paddingBottom) || 0;
    C.style.cssText += ';position:absolute;margin:0;background:#f2f2f7;padding-bottom:' + (pb0 + padB) + 'px;left:' + cl + 'px;top:' + ct + 'px;width:' + r.width + 'px;box-sizing:border-box' + (fixE ? ';height:' + r.height + 'px;bottom:auto;right:auto;overflow:hidden' : '');
    W.appendChild(C); (A || document.body).appendChild(W); slideW = W; if (fixE) try { C.scrollTop = E.scrollTop; } catch (e) { }
    fixPin(C, fixOld, r.top, r.left);
    R.classList.add('mtVT');
    // 2026-12-13（本人の希望）: 次の画面の準備を待たずに、まずすべる動きを始める（中身はまだ空の画面）。押せたことがすぐ分かるように。中身はできしだい出す
    if (E.__mtKeep == null) E.__mtKeep = E.getAttribute('style') || '';   // 続けて押したときも、元の見た目を正しく戻す
    var keep = E.__mtKeep, tok = ++slideN;
    E.classList.add('mtWait');
    if (!fixE) { E.style.position = 'relative'; E.style.paddingBottom = (pb0 + padB) + 'px'; } E.style.zIndex = A ? 2 : d > 0 ? 20 : 19; E.style.background = '#f2f2f7';
    // 画面の左のすきま（余白）も、動く画面と一緒に塗る。塗らないと、左はしに前の画面が最後まで残って見える（本人の指摘）
    //   上のすきま（上の段と画面の間）も同じく塗る。塗らないと、暗くなる画面との間に横線の境目が見える（本人の指摘）。ぼかした影も上にはみ出して線に見えたので使わない
    var L = Math.max(0, Math.round(A ? r.left - aR.left : r.left)), T = Math.max(0, Math.round(A ? r.top - aR.top : r.top)), ext = '-' + L + 'px 0 0 0 #f2f2f7,0 -' + T + 'px 0 0 #f2f2f7,-' + L + 'px -' + T + 'px 0 0 #f2f2f7', sh0 = ext, sh1 = ext;
    // 2026-12-14（本人の希望）: 戻るときは、iPhone の戻る動きに近い速さの変わり方（最初に飛ばず、なめらかに速く出て、ゆっくり止まる）
    var o = { duration: 400, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' }, a, b;   // 進むときも同じ（2026-12-14 本人の希望）
    // 2026-12-14: 影（左と上のすきまを塗るもの）は動かさない値なので、動きには入れず、見た目に直接付ける。動きに影を入れると、
    //   iPhoneでは画面の動きが別の係（画面を描く係）に回らず、次の画面を作っている間カクついた。動きは横の位置だけにする
    E.style.boxShadow = ext; if (d < 0) C.style.boxShadow = ext;
    var kE = d > 0 ? [{ transform: 'translateX(100%)' }, { transform: 'none' }] : [{ transform: 'translateX(-30%)' }, { transform: 'none' }];
    b = C.animate(d > 0 ? [{ transform: 'none' }, { transform: 'translateX(-30%)' }] : [{ transform: 'none' }, { transform: 'translateX(100%)' }], o);
    a = E.animate(kE, o);
    // 2026-12-14（本人の画面収録・まだカクつく）: 次の画面を作るのを先に済ませてから、すべりを始める。作っている間に動かすと、
    //   iPhoneでは作っている間だけ止まって、その後に飛んで見えた。押した行は薄くなるので、押せたことは分かる。データを待つ画面は、空のまますべる
    var started = false; try { a.pause(); b.pause(); } catch (e) { }
    // 動きを付け直したときは、古い動きの「終わり」は無視する（無視しないと、その場で終わってしまった）
    var fin = function (x) { var g = function () { if (x === a) end(); }; x.finished.then(g, g); };
    var undo = [], ready = false, run = function () { if (ready) return; ready = true; try { fn(); } catch (e) { } E.classList.remove('mtWait');
      // 新しい画面の下のボタン：いったん動きを外して本当の位置を測り、その位置に付けてから、同じところから動きを続ける
      pinNew(); };
    // 画面があとから描かれるアプリ（作品鑑賞帳の表など）もあるので、すべっている間は、増えた所だけを見て、まだ付けていない下のバーを付ける
    //   （毎コマ画面全体を調べると、iPhoneで動きがカクついた）
    var pinScan = function (roots) { if (done) return; try { var hit = [];
        roots.forEach(function (r0) { if (!r0.querySelectorAll || !E.contains(r0)) return; [r0].concat([].slice.call(r0.querySelectorAll(FXSEL))).forEach(function (x) { if (getComputedStyle(x).position === 'fixed' && hit.indexOf(x) < 0) hit.push(x); }); });
        if (hit.length) { var t = a.currentTime || 0; a.cancel(); var er = E.getBoundingClientRect(), all = E.querySelectorAll(FXSEL), fl = [];
          all.forEach(function (x, i) { if (hit.indexOf(x) >= 0) fl.push([i, x.getBoundingClientRect()]); }); fixPin(E, fl, er.top, er.left, undo); a = E.animate(kE, o); a.currentTime = t; if (!started) a.pause(); fin(a); } } catch (e) { } };
    var mo = null, moAdd = [], moRaf = 0, pinNew = function () { pinScan([E]);
      try { mo = new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) moAdd.push(n); }); });
        if (!moRaf && moAdd.length) moRaf = requestAnimationFrame(function () { moRaf = 0; var r1 = moAdd; moAdd = []; pinScan(r1); }); }); mo.observe(E, { childList: true, subtree: true }); } catch (e) { } };
    var go = function () { if (started || done) return; started = true; lastT = performance.now(); try { a.play(); b.play(); } catch (e) { } requestAnimationFrame(watch); };
    run(); requestAnimationFrame(function () { requestAnimationFrame(go); }); setTimeout(go, 150);
    // 2026-12-13（作品鑑賞帳・iPhoneの画面収録）: 動きを外した直後の1コマ、iPhoneはまだ動きが残っていて、そこで下のバーを「固定」に戻すと、
    //   バーが画面の中身のすぐ下（途中の高さ）に出た。動きを外してから2コマ待って、バーと画面の見た目を元に戻す
    var done = false, end = function () { if (done) return; done = true; run(); try { if (mo) mo.disconnect(); } catch (e) { } try { W.remove(); } catch (e) { } try { a.cancel(); } catch (e) { } if (tok !== slideN) { undo.forEach(function (u) { if (u[1] == null) u[0].removeAttribute('style'); else u[0].setAttribute('style', u[1]); }); return; }
      requestAnimationFrame(function () { requestAnimationFrame(function () { undo.forEach(function (u) { if (u[1] == null) u[0].removeAttribute('style'); else u[0].setAttribute('style', u[1]); }); if (tok !== slideN) return; E.__mtKeep = null; E.setAttribute('style', keep); if (!keep) E.removeAttribute('style'); }); }); try { W.remove(); } catch (e) { } if (slideW === W) slideW = null; R.classList.remove('mtVT'); };
    // 2026-12-14（作品鑑賞帳・iPhoneの画面収録）: 次の画面を作る間（重い一覧など）は、画面が止まったまま動きの時計だけ進み、
    //   できた時にはほぼすべり終わっていた（すべりが見えない）。止まっていた分だけ動きの時計を戻して、止まった所から続ける
    var lastT = performance.now(), watch = function () { if (done) return; var now = performance.now(), gap = now - lastT; lastT = now;
        if (gap > 50) try { var sh = gap - 16; [a, b].forEach(function (x) { if (x && x.currentTime != null) x.currentTime = Math.max(0, x.currentTime - sh); }); } catch (e) { }
        requestAnimationFrame(watch); };
    fin(a); setTimeout(end, 2500);
  }
  function navGo(d) { var ar = NAVC.arrow ? NAVC.arrow(navS.c == null ? NAVC.home : navS.c) : null; if (ar) { if (d < 0 ? ar.b : ar.f) ar.go(d); setTimeout(navPaint, 30); return; } var from = d < 0 ? navS.b : navS.f, to = d < 0 ? navS.f : navS.b; if (!from.length) return; var k = from.pop(); to.push(navS.c); navS.c = k; navSave(); navPaint();
    slide(d, function () { navBusy = true; try { NAVC.set(k); } catch (e) { } navBusy = false; }); }
  // 2026-12-13（本人の希望）: どのアプリも「…」から元のスプレッドシート（生活改善帳 - データベース）を、そのアプリのタブで開く。👩🏼 は別のタブ（hbB_ など）。
  //   旅のしおりはスプレッドシートを使わない（予定は Google カレンダー）ので出さない
  var SSID = '1x3SfbpDkJt9AdRPP6oBkAG720NE4x2gS8UtshR5XJxQ', SSG = { kakeibo: [501951091], shomo: [7660993], kondate: [1338645238], hibi: [1329518668, 911529116], squat: [723590982, 910143585], sakuhin: [1637097686, 619994104], sanpo: [1978262996, 411203882] };
  function ssUrl() { var t = SSG[FACE]; if (!t) return ''; var b = t[1] && core.who() === WHO_B; return 'https://docs.google.com/spreadsheets/d/' + SSID + '/edit#gid=' + (b ? t[1] : t[0]); }
  function navMenu(ex) {
    if (document.getElementById('mtNavM')) return; ex = ex && ex.items ? ex : null;
    var I = { ss: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 9h16M4 15h16M10 9v12"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.8" r=".4" fill="#1c1c1e"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2.5 2.5M14 9l2 2"/>' };
    var it = function (k, t) { return '<a data-k="' + k + '"><svg viewBox="0 0 24 24">' + I[k] + '</svg>' + t + '</a>'; };
    var m = document.createElement('div'); m.id = 'mtNavM'; if (ex && ex.bl) m.className = 'bl';
    m.innerHTML = '<div class="pn" role="menu">' + (ex ? ex.items.map(function (x, i) { return '<a data-x="' + i + '">' + x[0] + '</a>'; }).join('') + '<hr>' : '') + (HELP[FACE] ? it('help', 'このアプリの使い方') : '') + (ssUrl() ? it('ss', '元のスプレッドシート') : '') + it('key', '合言葉') + '<hr><p class="ver">版 ' + SVER + '（全アプリ共通）</p></div>';
    var close = function (then) { if (m.classList.contains('out')) return; m.classList.add('out'); setTimeout(function () { m.remove(); if (then) then(); }, 200); };
    m.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) { var k = a.dataset.k, x = a.dataset.x; close(function () { if (x != null) { try { ex.items[+x][1](); } catch (er) { } } else if (k === 'help') openHelp(); else if (k === 'ss') window.open(ssUrl(), '_blank', 'noopener'); else if (k === 'key') (leaving = true, location).href = ROOT + '?key'; else if (k === 'retro') { try { RS.setItem('mtRetro', RETRO ? '0' : '1'); } catch (x) { } leaving = true; location.reload(); } }); return; } if (!e.target.closest('.pn')) close(); });
    document.body.appendChild(m);
  }
  function navMake() {
    if (!NAVC || navW) return;
    try { var sv = JSON.parse(sessionStorage.getItem('mtNav:' + FACE) || 'null'); if (sv && sv.b) navS = sv; } catch (e) { }
    var st = document.createElement('style'); st.id = 'mtNavCss'; st.textContent = NAVCSS; document.head.appendChild(st);
    navW = document.createElement('div'); navW.id = 'mtNav';
    navW.innerHTML = '<div class="nb"><button type="button" class="bk" aria-label="戻る" disabled><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button type="button" class="fw" aria-label="進む" disabled><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div>' +
      '<h2></h2><button type="button" class="more" aria-label="メニュー"><svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/></svg></button>';
    if (NAVC.acts) {   // 献立買物帳（本人の希望）: 右上は「…」ではなく、献立の画面と同じ「検索・＋」。「…」は左下に1つだけ
      var mo = navW.querySelector('.more'), ac = document.createElement('div'); ac.className = 'nb acts';
      ac.innerHTML = '<button type="button" class="as" aria-label="検索"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 4.6 4.6"/></svg></button><button type="button" class="aa" aria-label="追加"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
      mo.replaceWith(ac); ac.querySelector('.as').onclick = function () { var b = document.getElementById('fabS'); if (b) b.click(); }; ac.querySelector('.aa').onclick = function () { var b = document.getElementById('fabA'); if (b) b.click(); };
      navW.querySelector('.bk').onclick = function () { navGo(-1); }; navW.querySelector('.fw').onclick = function () { navGo(1); };
    } else
    navW.querySelector('.bk').onclick = function () { navGo(-1); }; navW.querySelector('.fw').onclick = function () { navGo(1); }; var moB = navW.querySelector('.more'); if (moB) moB.onclick = function () { var x = null; try { x = NAVC.items ? NAVC.items() : null; } catch (e) { } navMenu(x && x.length ? { items: x } : null); };
    var GL = '#mtNav button' + (NAVC.glyph ? ',' + NAVC.glyph : '');
    document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest(GL); if (b && !b.disabled) b.classList.add('dn'); }, true);
    var dnOff = function (wait) { var bs = document.querySelectorAll('.dn'); setTimeout(function () { bs.forEach(function (b) { b.classList.remove('dn'); }); }, wait); };
    // 離してもすぐには戻さない（薄くなるのが見えるように）。iPhone は離したあとに pointerleave も来るので、それでは戻さない
    document.addEventListener('pointerup', function () { dnOff(140); }, true); document.addEventListener('pointercancel', function () { dnOff(0); }, true);
    document.body.appendChild(navW); navPaint();
    var npT = 0; try { new MutationObserver(function () { navSync(); if (!npT) npT = requestAnimationFrame(function () { npT = 0; navPaint(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }   // 題名は画面ができてから決まることもあるので、書き直すたびに見直す
    // アプリの中の「画面を開く」ボタン（消耗品帳ならフォルダの行）も、すべり込む動きで開く。押したことをいったん止めて、動きの中でもう一度押す
    if (NAVC.sel) document.addEventListener('click', function (e) {
      if (e.isTrusted === false) return; var el = e.target.closest && e.target.closest(NAVC.sel); if (!el || el.closest('#mtNav,#mtNavM')) return;
      var ctl = e.target.closest('button,a,input,select,textarea,label,[role=button],[data-star]'); if (ctl && ctl !== el && el.contains(ctl)) return;   // 行の中の小さなボタンは、画面を開く押し方ではない
      if (el.hasAttribute('data-swiped')) return;
      var k = NAVC.key ? NAVC.key(el) : (el.dataset.k || ''); if (k != null && k === NAVC.get()) return;
      e.preventDefault(); e.stopImmediatePropagation(); slide(NAVC.dirOf(el), function () { el.click(); });
    }, true);
  }
  // 2026-12-15: iPhoneアプリ「ライフブック」（~/Projects/lifebook）の中で開いたときだけ、長押しの一覧の一番上に「写真の整理」を出す（アプリ側の写真の画面を開く）
  function topMenu() {
    var m = document.createElement('div'); m.id = 'mtTopM'; m.innerHTML = '<div>' + (window.LIFEBOOK && window.LIFEBOOK.photos ? '<a data-k="photos">📷 写真の整理</a>' : '') + (HELP[FACE] ? '<a data-k="help">このアプリの使い方</a>' : '') + '<a data-k="key">合言葉</a><a data-k="retro">' + RETRO_IC + (RETRO ? 'ふつうの見た目に戻す' : '昔のゲーム風にする') + '</a><p class="ver">版 ' + SVER + '（全アプリ共通）</p></div>';   // 2026-12-12: 今の版の番号（本人の希望）
    var born = Date.now();
    m.addEventListener('click', function (e) { if (Date.now() - born < 350) return; var k = e.target.dataset.k; m.remove(); if (k === 'photos') { try { window.LIFEBOOK.photos(); } catch (x) { } } else if (k === 'help') openHelp(); else if (k === 'key') (leaving = true, location).href = ROOT + '?key'; else if (k === 'retro') { try { RS.setItem('mtRetro', RETRO ? '0' : '1'); } catch (x) { } leaving = true; location.reload(); } });
    document.body.appendChild(m);
  }
  function topMake() {
    var st = document.createElement('style'); st.id = 'mtTopCss'; st.textContent = TOPCSS + (TOPROOM[FACE] || ''); document.head.appendChild(st);
    topW = document.createElement('div'); topW.id = 'mtTop';
    var nm = {}; APPS.forEach(function (a) { nm[a[0]] = a[1]; });
    topW.innerHTML = '<nav aria-label="アプリの切り替え">' + TOPORDER.map(function (k) { return '<button type="button" data-k="' + k + '" aria-label="' + (nm[k] || k) + '"' + (k === CUR ? ' class="cur" aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + TOPPIC[k] + '</svg></button>'; }).join('') + '</nav>';
    document.body.appendChild(topW);
    var tm = null, held = false;
    topW.addEventListener('pointerdown', function () { held = false; clearTimeout(tm); tm = setTimeout(function () { held = true; topMenu(); }, 550); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { topW.addEventListener(t, function () { clearTimeout(tm); }); });
    topW.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    topW.addEventListener('click', function (e) {
      e.stopPropagation(); if (held) { held = false; return; }
      var b = e.target.closest('button'); if (!b) return; if (b.dataset.k === FACE) { window.dispatchEvent(new CustomEvent('mt:home')); return; }   // 今のアプリのタブは、そのアプリの最初の画面に戻る合図（使うアプリだけが受け取る）
      b.classList.add('tap'); bkSave(); try { sessionStorage.removeItem('mtParent:' + b.dataset.k); } catch (x) { } if (b.dataset.k === CUR) { try { sessionStorage.removeItem('mtBack:' + CUR); } catch (x) { } }   // 中に入れたアプリからは、入れ物の最初の画面へ
      (leaving = true, location).replace(ROOT + b.dataset.k + '/');
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) topW.querySelectorAll('.tap').forEach(function (x) { x.classList.remove('tap'); }); });
  }
  // 2026-12-12（本人の希望）：画面の左はしから右へなぞる「戻る」で、前に開いていた別のアプリへ戻らないようにする。
  //   アプリを移るときは、行き来の記録（履歴）に残さず、今の画面と入れかえる（location.replace）。アプリの中の「戻る」はそのまま使える
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    var rp = new URL(ROOT, location.href).pathname;
    if (u.origin !== location.origin || u.pathname.indexOf(rp) !== 0) return;
    var to = u.pathname.slice(rp.length).split('/')[0];
    if (to === APP && u.pathname !== location.pathname) return;   // 同じアプリの中は、ふつうに進む
    if (to === APP && u.search === location.search) return;
    e.preventDefault(); (leaving = true, location).replace(u.href);
  });
  // ---- 左のはしから右へなぞる「戻る」で、別のアプリへ出ないようにする（2026-12-12 本人の希望・全アプリ共通） ----
  //   アプリを移っても、前のアプリの中の行き来（作品鑑賞帳の画面の切り替えなど）が履歴に残り、戻ると前のアプリへ出てしまっていた。
  //   最初に画面を触ったとき、今の場所の上に同じ場所をもう1つ積む。戻ってその下まで来たら、アプリを出ずにここで受け止めて、
  //   ・ほかのアプリから入った画面（スクワットニュース、「散歩の記録」の日々記録帳）なら、その入口（ニュースとレーニングの最初の画面）へ
  //   ・それ以外は、そのアプリの最初の画面へ（mt:home の合図。受け取るアプリだけが動く）
  function parentOf() { var p = ''; try { p = sessionStorage.getItem('mtParent:' + FACE) || ''; } catch (e) { } return p || INSIDE[FACE] || ''; }
  //   2026-12-12 直し：戻ったあとに積み直すと、押した手ごたえのない段になり、iPhone の「戻る」がその段と下の段をまとめて飛ばして、前のアプリへ出ていた。
  //   押したとき（手ごたえのあるとき）に、同じ場所を8段まとめて積んでおき、押すたびに8段まで足す。戻ったときは積み直さない。
  var GMAX = 8, gArmed = false;   // 押さずに8回続けて戻らないかぎり、アプリの外へ出ない
  function gLevel(st) { return !st ? -1 : st.mtBase ? 0 : st.mtG ? st.mtG : st.mtTop ? 1 : -1; }
  function guardArm() {
    if (window !== window.top || APP === 'home') return;
    var st = history.state, lv = gLevel(st);
    if (lv < 0) {
      if (gArmed) return;                                        // アプリ自身の行き来（作品鑑賞帳の画面の切り替えなど）の上では積まない
      try { history.replaceState(Object.assign({}, st || {}, { mtBase: 1 }), '', location.href); } catch (e) { return; }
      lv = 0;
    }
    gArmed = true;
    for (var i = lv + 1; i <= GMAX; i++) try { history.pushState({ mtG: i }, '', location.href); } catch (e) { }
  }
  function armTry() { var ua = navigator.userActivation; if (ua && !ua.isActive) return; guardArm(); }
  ['click', 'keydown'].forEach(function (t) { document.addEventListener(t, armTry, true); });
  window.addEventListener('popstate', function (e) {
    if (gLevel(e.state) < 0) return;
    var p = parentOf();
    if (p) { try { sessionStorage.removeItem('mtBack:' + p); } catch (x) { } (leaving = true, location).replace(ROOT + p + '/'); }
    else window.dispatchEvent(new CustomEvent('mt:home'));
  });
  // ---- 最初の画面では、左はしから右へのスワイプを動かさない（2026-12-14 本人の決まり・全アプリ共通） ----
  //   iPhone の「戻る」のスワイプは、最初の画面では戻る動きだけ見せて何も変わらず、続けると別のアプリへ出ていた。
  //   左はし（24px）で指を置いた時に止める。止めると「押した」も出なくなるので、動かさずに離したら、その場所を押したことにする。
  //   最初の画面以外（作品鑑賞帳の一覧など）は止めない（そのアプリの中で戻る）。家計予算帳・献立買物帳・旅のしおりの、画面の中の横スワイプはそのまま動く
  (function () {
    if (window !== window.top || APP === 'home') return;
    var EW = 24, st = null;
    var atTop = function () { try { if (!NAVC || !NAVC.get) return true; var c = NAVC.get(); return c == null || c === NAVC.home; } catch (e) { return true; } };
    document.addEventListener('touchstart', function (e) {
      st = null; if (e.touches.length !== 1) return; var t = e.touches[0];
      if (t.clientX > EW) return;
      // 2026-12-14（本人の指摘）: iPhone の「戻る」スワイプは、上の段（アプリのタブ・矢印）まで画面ごと動かすので、どの画面でも使わない。
      //   最初の画面以外では、右へ引いたら ‹ と同じ戻り方をする（上の段は止まったまま、中の画面だけすべる）。献立買物帳の台所は、自分のスワイプで戻る
      e.preventDefault(); st = { x: t.clientX, y: t.clientY, el: e.target, m: false, dx: 0, dy: 0, top: atTop() };
    }, { passive: false, capture: true });
    document.addEventListener('touchmove', function (e) { if (!st) return; var t = e.touches[0]; st.dx = t.clientX - st.x; st.dy = t.clientY - st.y; if (Math.abs(st.dx) > 10 || Math.abs(st.dy) > 10) st.m = true; }, { passive: true, capture: true });
    document.addEventListener('touchend', function () {
      var s0 = st; st = null; if (!s0) return;
      if (s0.m) { if (!s0.top && FACE !== 'kondate' && NAVC && s0.dx > 50 && s0.dx > Math.abs(s0.dy) * 1.2) try { navGo(-1); } catch (x) { } return; }
      var el = s0.el && s0.el.closest ? s0.el.closest('input,textarea,select,[contenteditable]') : null; if (el) { try { el.focus(); } catch (x) { } return; }
      try { s0.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: s0.x, clientY: s0.y, view: window })); } catch (x) { }
    }, true);
  })();
  // 家計予算帳・消耗品帳には「最初の画面へ」の受け口がないので、ここで受ける（左上の「‹」を押す・開いた中の画面を閉じる）
  if (APP === 'kakeibo') window.addEventListener('mt:home', function () {
    var UI = g('UI'), R = g('render'), b = document.querySelector('#view .bback');
    if (UI && UI.nav && UI.nav.length && R) { UI.nav = []; R(); return; }
    if (NAVC && NAVC.get() !== NAVC.home && navS.b.length) { navGo(-1); return; }   // 上の段がある時は、上の段の「戻る」と同じ
    if (b && b.getBoundingClientRect().width) b.click();
  });
  core.enter = function (to) { try { sessionStorage.setItem('mtParent:' + to, FACE); } catch (e) { } (leaving = true, location).replace(ROOT + to + '/'); };   // 別のアプリを「この中の1つ」として開く（戻ると、ここへ戻る）
  // ---- 戻ったら、途中の画面から始める（2026-12-12 本人の希望・全アプリ共通） ----
  //   アプリを離れるとき（上のタブで移る・ホーム画面へ出る）に「見ていた画面」と「下へ進めた位置」をこの端末に覚え、次に開いたときにそこへ戻す。
  //   覚えるのはアプリを開いている間だけ（sessionStorage。アプリを閉じると消える）。画面の切り替えは、各アプリの仕組み（関数やボタン）をそのまま使う
  var BK = 'mtBack:' + FACE, bkDone = false;
  function g(n) { try { return (0, eval)('typeof ' + n + ' === "undefined" ? undefined : ' + n); } catch (e) { return undefined; } }   // 各アプリの const/let もここから読める
  function bkClick(sel) { var b = document.querySelector(sel); if (b) b.click(); return !!b; }
  function bkScroller() { var id = { hibi: 'app', shiori: 'app', sanpo: 'scr', sakuhin: 'scr', squat: 'scr' }[FACE]; return id ? document.getElementById(id) : document.scrollingElement; }
  var BKA = {
    sanpo: { ready: function () { return !!g('go'); }, get: function () { return { v: g('view') }; }, set: function (o) { if (o.v && o.v !== 'box') g('go')(o.v); } },
    hibi: { ready: function () { return !!g('render'); }, get: function () { var F = g('F'); return F && { kinds: F.kinds, map: F.map, q: F.q, n: F.n, nd: g('nDays') }; },
      set: function (o) { var F = g('F'); if (!F) return; F.kinds = o.kinds || []; F.map = !!o.map; F.q = o.q || ''; if (o.n) F.n = o.n; if (o.nd) try { (0, eval)('nDays = ' + (+o.nd)); } catch (e) { } g('render')(); } },
    kondate: { ready: function () { var S = g('S'); return !!(S && document.querySelector('#tabs button[data-t]')); }, get: function () { var S = g('S'); return S && { tab: S.tab, sub: S.stockSub }; },
      set: function (o) { var S = g('S'); if (!S || !o.tab || o.tab === S.tab && o.sub === S.stockSub) return; S.tab = o.tab; if (o.sub) S.stockSub = o.sub; g('draw')(); } },
    sakuhin: { ready: function () { return true; }, get: function () { return { h: location.hash }; }, set: function (o) { if (o.h && !location.hash) location.replace(location.pathname + location.search + o.h); } },
    squat: { ready: function () { return !!document.querySelector('#chips .chip[data-f]'); }, get: function () { var c = document.querySelector('#chips .chip.on[data-f],#chips .chip[aria-pressed="true"][data-f]'); return { f: c && c.dataset.f }; },
      set: function (o) { if (o.f && o.f !== 'all') bkClick('#chips .chip[data-f="' + o.f + '"]'); } },
    shiori: { ready: function () { return !!document.querySelector('#tabs [data-day]'); }, get: function () { var d = g('deep'); return { day: g('day'), deep: d ? { day: d.day, i: d.i } : null, v: g('view') }; },
      set: function (o) { if (o.v === 'col' && g('setView')) g('setView')('col'); if (o.deep) { if (!bkClick('#list .blk[data-gday="' + o.deep.day + '"][data-g="' + o.deep.i + '"]')) { bkClick('#tabs [data-day="' + o.deep.day + '"]'); setTimeout(function () { bkClick('#list .blk[data-gday="' + o.deep.day + '"][data-g="' + o.deep.i + '"]'); }, 400); } }
        else if (o.day && o.day !== g('day')) { if (g('deep')) { (0, eval)('deep = null'); } bkClick('#tabs [data-day="' + o.day + '"]'); } } }
  };
  BKA.kakeibo = BKA.shomo = { ready: function () { var S = g('S'); return !!(S && S.ready >= 2); },
    get: function () { var U = g('UI'); if (!U) return null; var o = {}; ['tab', 'sub', 'txSub', 'tsub', 'taxsub', 'cym', 'pg', 'cfMode', 'nav'].forEach(function (k) { if (k in U) o[k] = U[k]; }); try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; } },
    set: function (o) { var U = g('UI'); if (!U) return; Object.keys(o).forEach(function (k) { U[k] = o[k]; }); g('render')(); } };
  function bkSave() {
    if (!bkDone) return; var A = BKA[FACE], sc = bkScroller(); if (!A) return;
    var o; try { o = A.get(); } catch (e) { o = null; }
    try { sessionStorage.setItem(BK, JSON.stringify({ at: Date.now(), s: o, y: sc ? Math.round(sc.scrollTop) : 0 })); } catch (e) { }
  }
  function bkStart() {
    var A = BKA[FACE]; if (!A || APP === 'home') return;
    var raw = null; try { raw = sessionStorage.getItem(BK); } catch (e) { }
    var o = null; try { o = raw && JSON.parse(raw); } catch (e) { }
    if (!o || /[?&](add|key|test|kind|open)\b/.test(location.search)) { bkDone = true; return; }   // ?kind=（ほかのアプリから「この分類で開く」）のときは、前の画面に戻さない
    var t0 = Date.now(), touched = false;
    ['touchstart', 'wheel', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { touched = true; }, { once: true, passive: true, capture: true }); });
    (function wait() {
      var ok = false; try { ok = A.ready(); } catch (e) { }
      if (!ok && Date.now() - t0 < 30000) return setTimeout(wait, 120);
      bkDone = true; if (touched) return;
      try { if (o.s) A.set(o.s); } catch (e) { }
      var y = o.y || 0; if (!y) return;
      [60, 400, 1200, 2500].forEach(function (ms) { setTimeout(function () { var sc = bkScroller(); if (!touched && sc && Math.abs(sc.scrollTop - y) > 4) sc.scrollTop = y; }, ms); });
    })();
  }
  window.addEventListener('pagehide', bkSave);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') bkSave(); });
  if (document.readyState === 'complete') setTimeout(bkStart, 0); else window.addEventListener('load', function () { setTimeout(bkStart, 0); });
  function topPaint() { try { navMake(); if (navW && !navW.isConnected && document.body) document.body.appendChild(navW); } catch (e) { } if (!topW) topMake(); else if (!topW.isConnected && document.body) { document.body.appendChild(topW); if (!document.getElementById('mtTopCss')) { var st = document.createElement('style'); st.id = 'mtTopCss'; st.textContent = TOPCSS + (TOPROOM[FACE] || ''); document.head.appendChild(st); } } if (btn) topW.classList.toggle('mt-ld', btn.classList.contains('mt-ld')); }
  // 最後に開いたアプリを覚える（次に開いたとき、入口の画面を出さずにそのアプリから始める。index.html の先頭で使う）
  function rememberLast() { if (APP !== 'home' && window === window.top) try { RS.setItem(NS + 'last', FACE); } catch (e) { } }
  rememberLast(); window.addEventListener('pageshow', rememberLast);
  // アプリ切り替えの一覧（入口に戻らずに、別のアプリへ1回で移れる）。背景を押すと閉じる
  function closeSheet() { var x = document.getElementById('mtSheet'); if (x) x.remove(); }
  function openSheet() {
    if (document.getElementById('mtSheet')) return;
    var pc = !narrow(), w = document.createElement('div'); w.id = 'mtSheet';
    w.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.36);display:flex;justify-content:center;align-items:' + (pc ? 'center' : 'flex-end') + ';font:14px/1.4 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;-webkit-tap-highlight-color:transparent';
    var h = '<div role="dialog" aria-label="アプリを切り替える" style="background:' + lk('#a8a8ae') + ';color:#1c1c1e;width:100%;max-width:' + (pc ? '380px' : '480px') + ';box-sizing:border-box;border-radius:' + (pc ? '24px' : '24px 24px 0 0') + ';corner-shape:squircle;padding:16px 14px calc(env(safe-area-inset-bottom, 0px) + 16px);box-shadow:0 8px 40px rgba(0,0,0,.25)">';
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin:0 4px 12px"><b style="font-size:15px">アプリを切り替える</b><span style="font-size:12px;color:#38383c">' + (core.who() ? core.who() + ' として開いています' : '') + '</span></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">';
    shownApps().forEach(function (a) {
      var on = a[0] === CUR;
      h += '<a href="' + ROOT + a[0] + '/" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px;border-radius:16px;corner-shape:squircle;text-decoration:none;color:#222;font-size:11px;font-weight:600;text-align:center;background:' + (on ? lk('#94949b') : 'transparent') + '"><img src="' + ROOT + a[0] + '/icon-192.png?i=2" alt="" width="52" height="52" style="border-radius:13px;corner-shape:squircle;display:block"><span>' + a[1] + '</span></a>';
    });
    h += '</div>';
    if (HELP[FACE]) h += '<button type="button" id="mtHelpBtn" style="display:block;width:100%;box-sizing:border-box;border:0;margin:12px 0 0;padding:11px;border-radius:14px;corner-shape:squircle;background:' + lk('#94949b') + ';color:#1c1c1e;text-align:center;font:600 14px/1.4 -apple-system,sans-serif;cursor:pointer">？ このアプリの使い方</button>';
    h += '<a href="' + ROOT + '?key" style="display:block;margin-top:' + (HELP[FACE] ? '8px' : '12px') + ';padding:11px;border-radius:14px;corner-shape:squircle;background:' + lk('#94949b') + ';color:#1c1c1e;text-align:center;text-decoration:none;font-weight:600">合言葉を入れ直す</a></div>';
    w.innerHTML = h;
    w.addEventListener('click', function (e) { if (e.target === w) closeSheet(); else if (e.target.closest('#mtHelpBtn')) openHelp(); });
    document.body.appendChild(w);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSheet(); closeHelp(); } });
  core.openSheet = openSheet; core.last = function () { try { return RS.getItem(NS + 'last') || ''; } catch (e) { return ''; } };
  // ---- 使い方（初めての人向けの短い案内・2026-12-07）----
  // 顔の印 →「このアプリの使い方」でいつでも開ける。👩🏼には、各アプリを初めて開いたときに1回だけ自動で出す。
  // 文は短く（1アプリ4行まで）。画面の言葉を変えたら、ここも合わせる。旅のしおりは自分の「？」があるので入れない
  var HELP = {
    hibi: ['上の「今日の一言」に書いて「書く」を押すと、今日の日記になります', '左の日付を押すと、その日の一言を書けます', '右下の ＋ で、映画・本・店などの記録を足せます（★や写真も付けられます）', '下の検索窓で探せます。左下の3本線で、見たい種類だけにしぼったり、地図で見たりできます'],
    squat: ['ニュースは1時間ごとに自動で増えます。すぐ集めたいときは ⚙︎ の「今すぐ集める」（1分ほど）', '記事に 👍 やフラグを付けると、好みに合う記事が上に出るようになります。一覧で左から右へスワイプ＝開封、右から左＝フラグ', '運動は「開始」を押してスクワット。スマホが動きで数えます（＋ − でも直せます）', '⚙︎ で回数や音を変えられます'],
    sakuhin: ['下の検索窓に作品名を入れて「＋」を押すと、ネットで探して足せます', '「新しく追いかける候補」から「これにする」を選ぶと、毎週見る作品になります', '見たら「見た」を押します。新しい話は毎朝、自動で確かめます', '左下の歯車で、契約している配信サイトと好みを入れられます'],
    kakeibo: ['「トップ」は今月の収入・支出・貯蓄です。数字を押すと、くわしい中身が見られます', '上の ‹ › で月を変えます', '「ライフ」は、これから先のお金の見通しです', '消耗品は、別のアプリ「消耗品帳」に分かれました（トップの一番下から行けます）'],
    shomo: ['洗剤や電球など、なくなったら買う物を並べておくアプリです', 'トップに月平均と4つのフォルダ（なくなりそう・買い置き＝買ったけどまだ使っていない物・消耗品の一覧・使い道）。フォルダの中で左下の顔を押すとその人の分だけになり、同じ顔をもう一度押すと両方に戻ります。右下の＋で品目や使い道を足し、虫めがねで探せます', '買ったら「買った」で記録します。次になくなる日の目安が出ます', '予算の数字は、家計予算帳とつながっています', '「使い道」は、こんなときに何を使ってどうするかの一覧です。札を押すと、使うものと手順が開きます。🛒の付いた札は、まだ買っていない物の代わりの方法を出しています'],
    sanpo: ['最初の画面の「Apple Podcast」と「YouTube」を押すと、今日の一覧が出ます。右の数字は、まだ聞いていない数です。右下の虫眼鏡で、ポッドキャスト・YouTube・スクワットニュースをまとめて検索できます。歯車は設定（好み診断も）です', '「スクワットニュース」を押すと、スクワットニュースが開きます（右の数字は、まだ開いていない記事の数）。上のタブのこのアプリを押すと、ここに戻ります', '散歩のルートで「Appleマップに登録する」を押すと、日々記録帳のその日に「散歩」の記録が入ります。「散歩の記録」を押すと、日々記録帳を散歩だけにしぼって開きます', '一覧の青い点は、まだ聞いていない印です。左から右へ大きくなぞると「聞いた」になります。途中で止めると「聞いた」と「次も聞く」（YouTube は「いいね」）のボタンが出ます', '右から左になぞると、聞いた印といっしょに、右に赤いバッドの印が付きます（いまいち）。もう一度なぞると外れます', '1つ押すと、その回の説明が出ます。一覧の中で、左の端から右へなぞると最初の画面に戻ります', '印を変えると、上のボタンが「更新する」に変わります。押すと、聞いた回といまいちの回が一覧とプレイリストから外れ（いまいちの番組・似た動画は出る回数が減ります）、その分だけ新しいものが入って「聞く」に戻ります。押すまでは何も変わりません', '「散歩のルート」は、歩く距離を選ぶと、出発点から行って帰る道（または、ぐるっと1周する道）を作ります。最初に1回だけ、出発点を決めます'],
    kondate: ['「献立」の 1〜5 を上から順に押すと、1週間の献立と買い物リストができます', '買い物リストは「在庫」に出ます', '上の日にちを押すと、その日の朝・昼・夜が見られます', '「レシピ」で作り方を探せます', '買い物リストは、買った物に印を付けると、置き場所と期限が出ます。量・置き場所・期限が違えば直してから「在庫へ」を押すと、まとめて在庫に入ります', '食費の記録・予算、献立のルール、在庫の確認は、在庫の右上の「…」から開けます', 'レシピ帳は、料理名・材料で探せます。「、」で区切ると、両方を含むレシピだけ出ます']
  };
  function closeHelp() { var x = document.getElementById('mtHelp'); if (x) x.remove(); }
  function openHelp(face) {
    var F0 = typeof face === 'string' ? face : FACE, list = HELP[F0]; if (!list || document.getElementById('mtHelp')) return;
    closeSheet();
    var pc = !narrow(), w = document.createElement('div'), name = '';
    APPS.forEach(function (a) { if (a[0] === F0) name = a[1]; });
    w.id = 'mtHelp';
    w.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.36);display:flex;justify-content:center;align-items:' + (pc ? 'center' : 'flex-end') + ';font:15px/1.55 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;-webkit-tap-highlight-color:transparent';
    var h = '<div role="dialog" aria-label="使い方" style="background:' + lk('#a8a8ae') + ';color:#1c1c1e;width:100%;max-width:' + (pc ? '420px' : '480px') + ';box-sizing:border-box;border-radius:' + (pc ? '24px' : '24px 24px 0 0') + ';corner-shape:squircle;padding:18px 18px calc(env(safe-area-inset-bottom, 0px) + 16px);box-shadow:0 8px 40px rgba(0,0,0,.25)">';
    h += '<b style="display:block;font-size:16px;margin-bottom:10px">' + name + 'の使い方</b>';
    list.forEach(function (t, i) { h += '<div style="display:flex;gap:10px;margin:0 0 9px"><span style="flex:none;width:22px;height:22px;border-radius:50%;background:' + lk('#94949b') + ';color:#1c1c1e;font:700 12px/22px -apple-system,sans-serif;text-align:center;margin-top:1px">' + (i + 1) + '</span><span>' + t + '</span></div>'; });
    h += '<div style="font-size:12px;color:#38383c;margin:10px 0 12px">' + (narrow() ? 'もう一度見るときは、上のタブを長押しして「使い方」' : 'もう一度見るときは、左の「このアプリの使い方」') + '</div>';
    h += '<button type="button" style="display:block;width:100%;border:0;margin:0;padding:13px;border-radius:999px;background:' + lk('#2f7a5f') + ';color:#fff;font:700 15px/1.2 -apple-system,sans-serif;cursor:pointer">わかった</button></div>';
    w.innerHTML = h;
    var t0h = Date.now();   // 長押しで開いた直後に指を離したときの「押した」で、すぐ閉じないようにする
    w.addEventListener('click', function (e) { if (Date.now() - t0h < 700) return; if (e.target === w || e.target.closest('button')) closeHelp(); });
    document.body.appendChild(w);
    if (F0 === FACE) try { RS.setItem(P + 'mtHelpSeen' + (FACE !== APP ? ':' + FACE : ''), '1'); } catch (e) { }
  }
  // 👩🏼が初めて開いたアプリでは、1回だけ自動で出す（合言葉の入力画面などが出ているときは出さない）
  function firstHelp() {
    if (!HELP[FACE] || !core.key() || core.who() !== WHO_B || RS.getItem(P + 'mtHelpSeen' + (FACE !== APP ? ':' + FACE : ''))) return;
    if (document.querySelector('dialog[open],#keyGate,#keygate')) return;
    openHelp();
  }
  core.openHelp = openHelp; core.hasHelp = function (f) { return !!HELP[f]; };
  // ---- パソコン版の「左の柱」（全アプリ共通・2026-12-07）----
  // <html> に pc の印が付いている間だけ出す。7つのアプリの一覧（今いる所に色）・誰として開いているか・使い方・スマホ版への切り替えを、どのアプリでも同じ場所に置く。
  // 各アプリにばらばらに置いてある顔の印と切り替えの印は、パソコン版では隠す（スマホ版はそのまま）。
  var RAILW = 196, rail = null;
  var RAILCSS = 'html.mt-rail body{margin-left:' + RAILW + 'px!important}html.mt-rail .lay,html.mt-rail .layrow,html.mt-rail #mtHome{display:none!important}' +
    '#mtRail{position:fixed;left:0;top:0;bottom:0;width:' + RAILW + 'px;z-index:20;box-sizing:border-box;display:none;flex-direction:column;gap:2px;padding:14px 10px 12px;background:rgba(127,127,127,.09);border-right:1px solid rgba(127,127,127,.2);color:' + lk('#d6d6db') + ';font:600 13px/1.3 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;overflow-y:auto;-webkit-tap-highlight-color:transparent}' +
    'html.mt-rail #mtRail{display:flex}' +
    '#mtRail a,#mtRail button{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;margin:0;padding:7px 8px;border:0;border-radius:11px;background:none;color:inherit;font:inherit;text-align:left;text-decoration:none;cursor:pointer}' +
    '#mtRail a:hover,#mtRail button:hover{background:rgba(127,127,127,.14)}' +
    '#mtRail a.on{background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.1)}' +
    '#mtRail img{flex:none;width:26px;height:26px;border-radius:7px}' +
    '#mtRail .mtTop{font-size:15px;font-weight:700;padding:4px 8px 10px;letter-spacing:.02em}' +
    '#mtRail .mtSp{flex:1;min-height:10px}' +
    '#mtRail .mtWho{padding:6px 8px;font-weight:500;font-size:12px;opacity:.75}' +
    '#mtRail .mtIc{flex:none;width:26px;text-align:center;font-size:15px}';
  // 柱のぶん、各アプリの「画面に固定している物」を右へずらす（各アプリは画面の真ん中を基準に置いているので、柱の幅の半分＝98px ずれる）
  var NAVL = 'left:max(' + (RAILW + 20) + 'px,calc(50% + ' + (RAILW / 2) + 'px - 566px))!important';
  var RAILFIX = {
    hibi: 'html.mt-rail #app{left:' + RAILW + 'px!important}',
    kondate: 'html.mt-rail.pc .tabs{' + NAVL + '}',
    kakeibo: 'html.mt-rail.pc .tabs{' + NAVL + '}html.mt-rail.pc.lifewide .tabs{left:' + (RAILW + 16) + 'px!important}',
    squat: 'html.mt-rail #scr{left:' + RAILW + 'px!important}html.mt-rail.pc .chips{left:max(' + (RAILW + 16) + 'px,calc(50% + ' + (RAILW / 2) + 'px - 574px))!important}' +
      'html.mt-rail.pc .top{left:calc(50% + ' + (RAILW / 2) + 'px)!important;width:min(820px,calc(100% - ' + RAILW + 'px))!important}' +
      'html.mt-rail.pc .toast,html.mt-rail.pc #updBar{left:calc(50% + ' + (RAILW / 2) + 'px)!important}',
    sanpo: 'html.mt-rail #scr,html.mt-rail #pl{left:' + RAILW + 'px!important}',
    sakuhin: 'html.mt-rail #scr{left:' + RAILW + 'px!important}html.mt-rail.pc .tabs{' + NAVL + '}',
    shiori: 'html.mt-rail #app{left:' + RAILW + 'px!important}'
  };
  function railOn() { return APP !== 'home' && window.innerWidth >= 820 && document.documentElement.classList.contains('pc'); }   // 窓が細いときは出さない（中身が入りきらない）
  function paintRail() {
    if (APP === 'home' || !document.body) return;
    var on = railOn();
    if (document.documentElement.classList.contains('mt-rail') !== on) document.documentElement.classList.toggle('mt-rail', on);
    if (!on) return;
    var w = core.who(), sig = w + '|' + (HELP[FACE] ? 1 : 0);
    if (rail && rail.isConnected && rail.dataset.sig === sig) return;
    if (!rail) {
      rail = document.createElement('div'); rail.id = 'mtRail'; rail.setAttribute('role', 'navigation'); rail.setAttribute('aria-label', 'アプリを切り替える');
      rail.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mt]'); if (!b) return;
        if (b.dataset.mt === 'help') openHelp();
        else if (b.dataset.mt === 'sp') { var x = document.querySelector('.layb[data-lay="sp"]'); if (x) x.click(); setTimeout(paintRail, 0); }
      });
    }
    var h = '<div class="mtTop">生活改善帳</div>';
    shownApps().forEach(function (a) { h += '<a href="' + ROOT + a[0] + '/"' + (a[0] === CUR ? ' class="on" aria-current="page"' : '') + '><img src="' + ROOT + a[0] + '/icon-192.png?i=2" alt=""><span>' + a[1] + '</span></a>'; });
    h += '<div class="mtSp"></div>';
    if (w) h += '<div class="mtWho">' + w + ' として開いています</div>';
    if (HELP[FACE]) h += '<button type="button" data-mt="help"><span class="mtIc">？</span><span>このアプリの使い方</span></button>';
    h += '<button type="button" data-mt="sp"><span class="mtIc">▯</span><span>スマホ版にする</span></button>';
    rail.innerHTML = h; rail.dataset.sig = sig;
    if (!rail.isConnected) document.body.appendChild(rail);
  }
  var plQ = 0;
  function placeSoon() { if (plQ) return; plQ = requestAnimationFrame(function () { plQ = 0; place(); }); }
  function place() {
    pcBar(); paintRail();
    if (APP === 'home' || !document.body) return;
    if (!btn) { btn = make(); paint(); }
    topPaint();
    var lay = document.querySelector('.layb');
    var box = lay && (lay.closest('.lay') || lay.parentNode);
    if (box && box.parentNode) {
      // 2026-12-09: 献立買物帳は切り替えの印だけの段（.layrow）がある。細い画面では印を隠すので、顔の印を見出しの右上（🔍探す の左）に入れて、その段をなくす
      var row = box.parentNode, tr2 = pcNarrow() && row.classList.contains('layrow') ? document.querySelector('#app .topr,#app [data-mt-face]') : null;
      if (tr2) { var hp = APP === 'kondate' ? (document.getElementById('app') || tr2) : tr2; if (btn.parentNode !== hp) hp.insertBefore(btn, hp.firstChild); if (row.style.display !== 'none') row.style.display = 'none'; }
      else { if (btn.nextSibling !== box) row.insertBefore(btn, box); if (row.classList.contains('layrow') && row.style.display) row.style.display = ''; }
      // 切り替えアイコンが画面の隅に固定されているアプリ（家計のスマホ版）では、重ならないようにそのすぐ右に置く
      var pos = getComputedStyle(box).position, st = btn.style;
      btn.classList.toggle('mt-ld', !!document.querySelector('#staleBadge,#staleBn:not([hidden])') && Date.now() - preAt0 > 20 * 60e3);
      if (!document.documentElement.classList.contains('pc')) return;   // 2026-12-14: スマホでは #mtHome を隠しているので、位置を測らない（むだな計算）
      if ((pos === 'absolute' || pos === 'fixed') && pcNarrow()) {   // 2026-12-09: 細い画面では切り替えの印を隠したので、その場所（上の段）に顔の印を置く
        var cs = getComputedStyle(box);
        st.position = pos; st.left = cs.left; st.right = cs.right; st.top = cs.top; st.bottom = cs.bottom; st.transform = /%$/.test(cs.top) ? 'translateY(-50%)' : ''; st.zIndex = '5'; st.marginRight = '0'; st.background = 'rgba(127,127,127,.14)'; st.boxShadow = ''; st.color = 'inherit';
      }
      else if (pos === 'absolute' || pos === 'fixed') {   // 上の段に空きがないので、画面の左下（下のタブの少し上）に浮かせる
        var tb = document.querySelector('.tabs'), tr = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect() : null;   // 2026-12-08: 下のタブが画面の途中にあるとき（中身が短い月）は、タブに重ならないようタブのすぐ上に置く
        st.position = 'fixed'; st.left = '10px'; st.top = 'auto'; st.bottom = tr && tr.height && tr.top > 120 ? Math.round(window.innerHeight - tr.top + 8) + 'px' : 'calc(env(safe-area-inset-bottom, 0px) + 84px)'; st.zIndex = '50'; st.marginRight = '0';
        st.background = 'rgba(255,255,255,.92)'; st.boxShadow = '0 1px 6px rgba(0,0,0,.18)'; st.color = '#333';
      }
      else if (st.position) { st.position = ''; st.top = ''; st.left = ''; st.bottom = ''; st.right = ''; st.transform = ''; st.zIndex = ''; st.marginRight = '6px'; st.background = 'rgba(127,127,127,.14)'; st.boxShadow = ''; st.color = 'inherit'; }
    } else if (!btn.isConnected && Date.now() - t0 > 2500) {
      btn.dataset.float = '1';
      btn.style.position = 'fixed'; btn.style.zIndex = '99990'; btn.style.left = '8px'; btn.style.top = 'calc(var(--mtsat,env(safe-area-inset-top,0px)) + 6px)';
      document.body.appendChild(btn);
    }
  }
  // アプリごとの小さな見た目の直し（戻るボタンを足したぶん、スマホ幅で上の段に入りきらない所）
  // 2026-12-08: 実際の使い方を通しで試して見つけた「押す所が小さい」「字が薄い」「上の段に入りきらない」を、ここでまとめて直している。
  // 見た目はなるべく変えず、押せる範囲（::after の透明な当たり判定）か高さだけを広げる。各アプリの画面の側を直したら、ここの同じ行は消してよい
  var HIT = function (sel, inset) { return sel + '{position:relative}' + sel + '::after{content:"";position:absolute;inset:' + inset + '}'; };
  // ---- 形のテーマ（2026-12-10）。色に続いて、形も全アプリでそろえる。基準は献立・家計・作品の形 ----
  //   大きい札 22px ／ ボタン 14px ／ 入力 12px ／ 絞り込みの札は丸（999px）／ 下から出る紙は上の角 26px
  //   主のボタンは「うすい緑の地＋濃い緑の字」（家計の「買った」、作品の「第○話を見た」と同じ）。「足す（＋）」だけは濃い緑のまま
  //   選んでいるタブは「うすい紫の丸＋緑の字」（献立・家計・作品と同じ）
  //   参考：Apple の決まり（押す所は 44pt 以上・タブは常に見える）、Material Design 3（形は大きさごとに段階を決める・選んだタブは丸い印）
  var NEU = '#94949b', PRI = 'background:var(--fill)!important;color:var(--fill-ink)!important;border-radius:999px!important;font-weight:700!important;';
  // 2026-12-10（Mobbin で人気アプリの画面を見て足した決まり）
  //   ・下から出る紙の「決める」ボタン（保存・記録する・これで決める）は1つだけ、濃い緑の塗り＋白い字、高さ44以上。やめる・閉じるは目立たせない
  //   ・札は線で囲まず、白い面だけで見せる（地の色との差で分かる）
  var SOLID = 'background:var(--acc,var(--accent))!important;color:#fff!important;border-radius:999px!important;font-weight:700!important;min-height:44px!important;', FLAT = 'border-color:transparent!important;box-shadow:0 1px 0 var(--line)!important;';
  var SHAPE = {
    kondate: '.btn:not(.ghost):not(.alt):not(.danger){border-color:transparent!important;color:var(--fill-ink)!important}.card{border-radius:16px!important}input,select,textarea{border-radius:12px!important}.qf .qslash{border-radius:0 11px 11px 0!important}.sheet-body{border-radius:28px 28px 0 0!important}html.pc .sheet-body{border-radius:28px!important}',
    sakuhin: '.card{border-color:transparent!important}',
    kakeibo: '.sheet-actions .btn[type=submit]{' + SOLID + '}',
    shomo: '.sheet-actions .btn[type=submit]{' + SOLID + '}',
    home: '.app.sq{' + FLAT + '}.sheet .btn:not(.sub){' + SOLID + '}.sq{border-radius:16px!important}.btn{border-radius:14px!important;font-weight:700!important}.btn:not(.sub){' + PRI + '}.sheet{border-radius:28px 28px 0 0!important}html.pc .sheet{border-radius:28px!important}',
    hibi: '.today.sq{' + FLAT + '}dialog .acts .btn[data-a=save]{' + SOLID + '}.today.sq{border-radius:16px!important}.btn:not(.ghost):not(.warn){' + PRI + '}' +
      '.chip[aria-pressed=true]{background:var(--fill)!important;color:var(--fill-ink)!important;border-color:var(--fill)!important;font-weight:700}' +
      'dialog:not(#big){border-radius:28px 28px 0 0!important}html.pc dialog:not(#big){border-radius:28px!important}.f input[type=text],.f input[type=date],.f input[type=search],.f textarea{border-radius:14px!important}',
    sanpo: '.card.sq,.pick.sq,.ep.sq:not(.on){' + FLAT + '}.foot .btn:not(.sub){' + SOLID + '}.sq{border-radius:16px!important}.btn{border-radius:14px!important;font-weight:700!important}.btn:not(.sub){' + PRI + '}.btn.sub{background:' + NEU + '!important}' +
      '.eprow button,.show button,.opt,.seg{background:' + NEU + '!important}.eprow button{color:var(--ink)!important}.eprow button,.eprow .apl,.show button{border-radius:999px!important}.eprow button,.eprow .apl{padding-left:9px!important;padding-right:9px!important}.eprow{gap:5px!important}.opt{border-radius:16px!important}.chip{border-radius:999px!important}.sheet{border-radius:28px 28px 0 0!important}html.pc .sheet{border-radius:28px!important}#pl .ctl button{border-radius:16px!important}',
    squat: '.chip{border-radius:999px!important;border-color:var(--line)!important}.chip.on{border-color:var(--blue2)!important;color:var(--fill-ink)!important}.art,.list{border-radius:24px!important}html.pc .list{border-radius:0!important}' +
      '.sheet{border-radius:28px 28px 0 0!important}html.pc .sheet{border-radius:28px!important}.btns button{border-radius:999px!important}.sqbtn:not(.on){' + PRI + '}.btns .pri{' + SOLID + '}.sqbtn.on{border-radius:999px!important;background:' + NEU + '!important}' +
      '.bar:not(.resting):not(.achieved),.bigstar,.sec2,.qm,.why,.hlp{background-color:' + NEU + '!important}.pb{background:var(--line)!important}.why .wk.p,.layb[aria-pressed="true"]{color:var(--fill-ink)!important}.fld select,.fld input[type=number]{border-color:var(--line)!important}.orig{background:var(--soft)!important;border-radius:16px!important}',
    shiori: '.sq{border-radius:16px!important}.card{border-color:transparent!important}.row.now .card{border-color:var(--acc)!important}.tabs button.on{background:var(--fill)!important;color:var(--fill-ink)!important}.acts button{border-radius:999px!important}.acts .main{' + SOLID + '}dialog{border-radius:28px 28px 0 0!important}html.pc dialog{border-radius:28px!important}dialog input,dialog textarea,dialog select{border-radius:14px!important}'
  };
  // ---- 下のタブをそろえる（2026-12-10）。Mobbin で見た人気アプリと同じ「画面の下に付いた帯＋絵と字」 ----
  //   帯：左右いっぱい・上に細い線・角は丸めない・白の半透明。下の余白は、ホームバーの分を少しだけ取る（家計の今までの高さとほぼ同じ）
  //   タブ：絵（24px）の下に小さい字。選んでいるタブは、うすい紫の丸＋緑（今までどおり）
  //   絵のないアプリ（献立・日々記録帳）は、ここで絵を足す（CSSのマスク。各アプリのHTMLは変えない）
  var IC = function (d) { return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>" + d + '</svg>') + '")'; };
  var ICONS = {
    cal: "<rect x='3.5' y='5' width='17' height='15.5' rx='3'/><path d='M3.5 10h17M8 3v4M16 3v4'/>",
    list: "<path d='M9 6.5h10.5M9 12h10.5M9 17.5h10.5M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01'/>",
    pin: "<path d='M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z'/><circle cx='12' cy='10.5' r='2.3'/>",
    map: "<path d='M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2-6-2zM9 4.5v13M15 6.5v13'/>",
    meal: "<path d='M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1.2-3.5 4-3.5 7.5V13H17'/>",
    box: "<path d='M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7zM4 8.5l8 4.5 8-4.5M12 13v7'/>",
    book: "<path d='M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5zM5 17a3 3 0 0 1 3-3h11M9 8.5h6'/>",
    pan: "<circle cx='9.5' cy='13.5' r='6'/><path d='M14.5 9.5 21 4.5'/>",
    // 入口のタイルの絵（2026-12-11：下のタブと同じ、線だけの絵にそろえた。本人の希望）
    wallet: "<path d='M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8H6.5A2.5 2.5 0 0 1 4 7.5z'/><path d='M16 13.8h.01'/>",
    film: "<rect x='3.5' y='5' width='17' height='14' rx='3'/><path d='M10 9.5v5l4.5-2.5z'/>",
    bell: "<path d='M6.5 8v8M3.5 10v4M17.5 8v8M20.5 10v4M6.5 12h11'/>",
    bag: "<rect x='4' y='8' width='16' height='11.5' rx='2.5'/><path d='M9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M9 12v4M15 12v4'/>",
    phones: "<path d='M4.5 14v-2a7.5 7.5 0 0 1 15 0v2'/><rect x='3.5' y='13.5' width='4' height='6' rx='1.8'/><rect x='16.5' y='13.5' width='4' height='6' rx='1.8'/>",
    bottle: "<path d='M10 3.5h4M10.5 3.5v3M13.5 3.5v3M8 10a3.5 3.5 0 0 1 3.5-3.5h1A3.5 3.5 0 0 1 16 10v8a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 8 18z'/><path d='M8 12.5h8'/>",
    // 絵文字の代わりに出す絵（2026-12-11）
    home: "<path d='M4 11 12 4.5 20 11v8.5H4zM10 19.5v-5h4v5'/>",
    cart: "<path d='M3.5 5h2.2l2 9.5h9.8l1.8-6.5H7'/><circle cx='9' cy='18.5' r='1.3'/><circle cx='16.5' cy='18.5' r='1.3'/>",
    search: "<circle cx='10.5' cy='10.5' r='6'/><path d='M15 15l5 5'/>",
    gear: "<path d='M10.51 4.85L10.86 2.47A9.6 9.6 0 0 1 13.14 2.47L13.49 4.85A7.3 7.3 0 0 1 16 5.89L17.94 4.46A9.6 9.6 0 0 1 19.54 6.06L18.11 8A7.3 7.3 0 0 1 19.15 10.51L21.53 10.86A9.6 9.6 0 0 1 21.53 13.14L19.15 13.49A7.3 7.3 0 0 1 18.11 16L19.54 17.94A9.6 9.6 0 0 1 17.94 19.54L16 18.11A7.3 7.3 0 0 1 13.49 19.15L13.14 21.53A9.6 9.6 0 0 1 10.86 21.53L10.51 19.15A7.3 7.3 0 0 1 8 18.11L6.06 19.54A9.6 9.6 0 0 1 4.46 17.94L5.89 16A7.3 7.3 0 0 1 4.85 13.49L2.47 13.14A9.6 9.6 0 0 1 2.47 10.86L4.85 10.51A7.3 7.3 0 0 1 5.89 8L4.46 6.06A9.6 9.6 0 0 1 6.06 4.46L8 5.89A7.3 7.3 0 0 1 10.51 4.85Z'/><circle cx='12' cy='12' r='3.1'/>",   // 2026-12-11：太陽に見えていたので、ちゃんとした歯車の形に描き直した
    warn: "<path d='M12 4.5 21 19.5H3z'/><path d='M12 10v4.5M12 17h.01'/>",
    ok: "<circle cx='12' cy='12' r='8.5'/><path d='M8 12.3l2.8 2.8L16 9.5'/>",
    no: "<circle cx='12' cy='12' r='8.5'/><path d='M9 9l6 6M15 9l-6 6'/>",
    ban: "<circle cx='12' cy='12' r='8.5'/><path d='M6 6l12 12'/>",
    clip: "<rect x='5' y='5' width='14' height='15.5' rx='2.5'/><path d='M9 5V3.5h6V5M9 10.5h6M9 14.5h6'/>",
    pen: "<path d='M5 19l1-4L16.5 4.5l3 3L9 18zM14.5 6.5l3 3'/>",
    train: "<rect x='5.5' y='4' width='13' height='13' rx='3'/><path d='M5.5 11h13M9 20l1.5-3M15 20l-1.5-3M9 14h.01M15 14h.01'/>",
    bus: "<rect x='4' y='5' width='16' height='12.5' rx='2.5'/><path d='M4 11.5h16M7.5 17.5v2M16.5 17.5v2M8 14.5h.01M16 14.5h.01'/>",
    walk: "<path d='M3 18.5v-6l3 1 2.5-5.5 3.5 1.5-1 3 6.5 2.8c2 .8 3.5 1.5 3.5 3.2z'/><path d='M12.5 11.8l-1.2 1.8M15 12.9l-1.2 1.8'/>",   // 徒歩は人の形をやめて、靴の絵にした（本人が選んだ）
    car: "<path d='M5.2 16.5H3.5v-3.2c0-.8.5-1.4 1.3-1.6l2.7-.7 2.2-3.2c.4-.5.9-.8 1.6-.8h4.1c.6 0 1.1.3 1.4.7l2.4 3.3 1.3.4c.6.2 1 .8 1 1.4v3.7h-1.7M9.3 16.5h5.4M7.5 11l1.2-.1h8.8M12.5 7.8v3.1'/><circle cx='7.2' cy='16.8' r='2'/><circle cx='16.8' cy='16.8' r='2'/>",
    ship: "<path d='M4 14h16l-2 5H6zM7 14V9h10v5M12 9V5'/>",
    plane: "<path d='M3.5 13 20.5 5l-5 15-3.5-6zM12 14l8.5-9'/>",
    camera: "<rect x='3.5' y='7' width='17' height='12' rx='2.5'/><circle cx='12' cy='13' r='3.2'/><path d='M9 7l1-2.5h4L15 7'/>",
    thumb: "<path d='M8 11v8.5H5V11zM8 11l3.5-6.5a2 2 0 0 1 2.5 2.3L13.5 10H18a2 2 0 0 1 2 2.4l-1.2 5.5a2 2 0 0 1-2 1.6H8'/>",
    thumbd: "<g transform='rotate(180 12 12)'><path d='M8 11v8.5H5V11zM8 11l3.5-6.5a2 2 0 0 1 2.5 2.3L13.5 10H18a2 2 0 0 1 2 2.4l-1.2 5.5a2 2 0 0 1-2 1.6H8'/></g>",
    // 旅のしおりの予定の印（2026-12-11 追加）
    robot: "<rect x='5' y='8' width='14' height='11' rx='2.5'/><path d='M12 8V4.5M9.5 12.5v1.5M14.5 12.5v1.5M9.5 16.5h5M3 12v3M21 12v3'/>",
    tree: "<path d='M12 3l4 5h-2l4 5h-3l4 5H5l4-5H6l4-5H8zM12 18v3'/>",
    tower: "<path d='M12 3v3M10 6h4l1 7H9zM9 13l-3 8M15 13l3 8M8 17h8'/>",
    wine: "<path d='M8 3h8c0 5-1.5 8-4 8s-4-3-4-8zM12 11v9M8.5 20h7'/>",
    wheel: "<circle cx='12' cy='10' r='7'/><path d='M12 3v14M5 10h14M8 21l4-7 4 7'/>",
    bread: "<path d='M5 10a3.5 3.5 0 0 1 3.5-4h7A3.5 3.5 0 0 1 19 10v8.5H5zM9.5 6v3M14.5 6v3'/>",
    sunrise: "<path d='M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 2M19.5 9.5l-2 2'/>",
    rabbit: "<path d='M9.5 11C8 8 8 4 9.5 3.5S12 6 11.5 10M12.5 10C12 6 13 3 14.5 3.5S16 8 14.5 11'/><circle cx='12' cy='15.5' r='5'/>",
    burger: "<path d='M4 11a8 6 0 0 1 16 0zM3.5 14.5h17M5 18h14v1a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z'/>",
    coaster: "<path d='M3 19c4 0 4-12 9-12s5 12 9 12M3 19h18M12 7v12M7.5 14v5M16.5 14v5'/>",
    spark: "<path d='M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z'/>",
    snow: "<path d='M12 12L12.0 3.2M12.0 6.8L9.8 4.9M12.0 6.8L14.2 4.9M12 12L19.6 7.6M16.5 9.4L17.0 6.5M16.5 9.4L19.2 10.4M12 12L19.6 16.4M16.5 14.6L19.2 13.6M16.5 14.6L17.0 17.5M12 12L12.0 20.8M12.0 17.2L14.2 19.1M12.0 17.2L9.8 19.1M12 12L4.4 16.4M7.5 14.6L7.0 17.5M7.5 14.6L4.8 13.6M12 12L4.4 7.6M7.5 9.4L4.8 10.4M7.5 9.4L7.0 6.5'/>",   // 雪の結晶（6本の腕に小さい枝）。3本線だけの形は見た目が良くなかったので描き直した
    clock: "<circle cx='12' cy='12.5' r='7.5'/><path d='M12 8.5v4l2.8 1.8'/>",
    redo: "<path d='M19.5 12a7.5 7.5 0 0 1-13 5M4.5 12a7.5 7.5 0 0 1 13-5'/><path d='M17.5 3.5V7H14M6.5 20.5V17H10'/>",
    link: "<path d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'/>",
    bulb: "<path d='M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9V15h7v-.6A6 6 0 0 0 12 3.5z'/>",
    yen: "<circle cx='12' cy='12' r='8.5'/><path d='M9 7.5l3 4.5 3-4.5M12 12v5M9.5 12.5h5M9.5 15h5'/>",
    chart: "<path d='M4 20h16M7 20v-6M12 20V7M17 20v-9'/>",
    rice: "<path d='M4 11h16a8 8 0 0 1-16 0zM8.5 11a3.5 3.5 0 0 1 7 0'/>",
    bento: "<rect x='4' y='6' width='16' height='12' rx='2.5'/><path d='M12 6v12M4 12h8'/>",
    leaf: "<path d='M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14zM5 19 13 11'/>",
    fish: "<path d='M3.5 12c3-4.5 9-5.5 13 0-4 5.5-10 4.5-13 0zM16.5 12l4-3.5v7zM8 11h.01'/>",
    ring: "<path d='M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 20.5h4'/>",
    mic: "<rect x='9.5' y='3.5' width='5' height='10' rx='2.5'/><path d='M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v4'/>",
    people: "<circle cx='8.5' cy='8' r='2.7'/><circle cx='16' cy='9' r='2.2'/><path d='M3.5 19a5 5 0 0 1 10 0M14.5 14.2a4.3 4.3 0 0 1 6 4.3'/>",
    person: "<circle cx='12' cy='8' r='3.3'/><path d='M5 20a7 7 0 0 1 14 0'/>",
    save: "<path d='M5 4.5h11l3 3v12H5zM8 4.5v5h7v-5M8 19.5v-6h8v6'/>",
    receipt: "<path d='M6.5 3.5h11v17l-2.2-1.5-1.6 1.5-1.7-1.5-1.7 1.5-1.6-1.5-2.2 1.5zM9.5 8.5h5M9.5 12h5'/>",
    bldg: "<rect x='5' y='4' width='14' height='16.5' rx='1.5'/><path d='M9 8h.01M12 8h.01M15 8h.01M9 12h.01M12 12h.01M15 12h.01M10.5 20.5v-4h3v4'/>",
    onsen: "<path d='M5 14a7 4 0 0 0 14 0zM8.5 4c-1.5 2 1.5 3 0 5.5M12 4c-1.5 2 1.5 3 0 5.5M15.5 4c-1.5 2 1.5 3 0 5.5'/>",
    sun: "<circle cx='12' cy='12' r='4'/><path d='M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8'/>",
    cloud: "<path d='M7 18.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1A4.5 4.5 0 0 1 17 18.5z'/>",
    suncloud: "<path d='M8 5.5V4M3.5 10H5M4.8 6.3l1 1M11.2 6.3l-.6.6M5.8 11.5A3.2 3.2 0 0 1 10.5 8'/><path d='M9 19a3.5 3.5 0 0 1-.4-7 5 5 0 0 1 9.6-.8A4 4 0 0 1 18 19z'/>",
    rain: "<path d='M7 15.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1A4.5 4.5 0 0 1 17 15.5zM8.5 18.5v2M12 18.5v2M15.5 18.5v2'/>",
    moon: "<path d='M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z'/>",
    door: "<rect x='6.5' y='3.5' width='11' height='17' rx='1.5'/><path d='M14 12.5h.01'/>",
    key: "<circle cx='8' cy='15.5' r='3.5'/><path d='M10.5 13 19 4.5M15.5 8l2.5 2.5'/>",
    shield: "<path d='M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z'/>",
    dice: "<rect x='4.5' y='4.5' width='15' height='15' rx='3'/><path d='M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01'/>",
    shop: "<path d='M5.5 8h13l1 12.5h-15zM9 8V6.5a3 3 0 0 1 6 0V8'/>",
    cup: "<path d='M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2M12 3.5v2'/>",
    think: "<path d='M8 15.5a3.3 3.3 0 0 1-1.2-6.4 3.6 3.6 0 0 1 5.4-3.4 4 4 0 0 1 6.9 1.6 3.3 3.3 0 0 1 .6 6.4 3 3 0 0 1-3.7 1.8 3.6 3.6 0 0 1-5 .1A3 3 0 0 1 8 15.5z'/><circle cx='6' cy='18.6' r='1.4'/><circle cx='3.6' cy='21' r='.8'/>",   // マインド（日々記録帳）の考えごとの吹き出し（2026-12-12）
    lock: "<rect x='5' y='11' width='14' height='9.5' rx='2.2'/><path d='M8.5 11V8a3.5 3.5 0 0 1 7 0v3'/>",
    shirt: "<path d='M8.5 4 4 6.5l1.5 4L8 9.5v10.5h8V9.5l2.5 1 1.5-4L15.5 4a3.5 3.5 0 0 1-7 0z'/>",
    compass: "<circle cx='12' cy='12' r='8.5'/><path d='M15 9l-1.8 4.2L9 15l1.8-4.2z'/>",
    pause: "<path d='M9 6v12M15 6v12'/>",
    ff: "<path d='M5 7l6 5-6 5zM13 7l6 5-6 5z'/>",
    down: "<path d='M12 5v14M6 13l6 6 6-6'/>",
    up: "<path d='M12 19V5M6 11l6-6 6 6'/>",
    // 2026-12-13（本人の希望）：まだ絵文字のまま出ていた物にも絵を足す
    choco: "<rect x='6' y='3.5' width='12' height='17' rx='1.5'/><path d='M6 8.5h12M6 13.5h12M12 3.5v10M6 16l3 1.5 3-1.5 3 1.5 3-1.5'/>",
    flower: "<circle cx='12' cy='12' r='2'/><path d='M12 10a3 3 0 1 1 0-6 3 3 0 1 1 0 6zM12 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM10 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0zM14 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z'/>",
    watch: "<rect x='7' y='7' width='10' height='10' rx='2.5'/><path d='M9 7l.5-3.5h5L15 7M9 17l.5 3.5h5L15 17M12 10v2.2l1.5 1'/>",
    post: "<path d='M8 7h9a3 3 0 0 1 3 3v8H4v-8a4 4 0 0 1 4-4zM8 7a4 4 0 0 1 4 4v7M15 11h2M12 18v3'/>",
    prev: "<path d='M6 6v12M18 6l-9 6 9 6z'/>",
    next: "<path d='M18 6v12M6 6l9 6-9 6z'/>",
    flask: "<path d='M9.5 3.5h5M10 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6M7.5 14.5h9'/>",
    heart: "<path d='M12 19.5s-7.5-4.6-7.5-10A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z'/>",
    calc: "<rect x='5.5' y='3.5' width='13' height='17' rx='2.5'/><path d='M8.5 7h7v3h-7zM9 13.5h.01M12 13.5h.01M15 13.5h.01M9 17h.01M12 17h.01M15 17h.01'/>",
    takeout: "<path d='M5 9h14l-1.5 11h-11zM6 9l2-5h8l2 5M10 4l-1 5M14 4l1 5'/>",
    scale: "<path d='M12 4v16M8 20h8M5 7h14M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z'/>",
    knife: "<path d='M14.5 9.5 20 4c.5 3-1 6-3.5 7.5L4 20c1.5-3.5 5-7.5 10.5-10.5zM14.5 9.5l2 2'/>",
    ruler: "<path d='M3.5 15.5 15.5 3.5l5 5-12 12zM7 12l2 2M10 9l1.5 1.5M13 6l2 2'/>",
    doc: "<path d='M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6M9 15.5h6'/>",
    tray: "<path d='M4 13.5 6.5 5h11l2.5 8.5v6H4zM4 13.5h5l1 2.5h4l1-2.5h5'/>",
    pic: "<rect x='3.5' y='5' width='17' height='14' rx='2.5'/><circle cx='9' cy='10' r='1.6'/><path d='M3.5 17l5-4.5 4 3.5 3-2.5 5 4'/>",
    bowl: "<path d='M3.5 11h17a8.5 8 0 0 1-17 0zM9 20h6M15 4.5 12 11'/>",
    bubble: "<path d='M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5z'/>",
    trash: "<path d='M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 14h9l1-14M10 10.5v6M14 10.5v6'/>",
    mush: "<path d='M3.5 12a8.5 7.5 0 0 1 17 0zM9.5 12v6a2.5 2.5 0 0 0 5 0v-6'/>",
    beans: "<path d='M8 4.5c3 0 4 3 3 5.5s1 4-1 6.5-6.5.5-6-4 1-8 4-8zM16 9c2.5 0 4.5 2.5 3.5 6s-3.5 5-6 4.5-2.5-3-1.5-5.5 1.5-5 4-5z'/>",
    meat: "<path d='M5 8.5C7 4 14 3 18 6s3.5 9-1.5 11.5-8 3-11-.5-2.5-5-.5-8.5z'/><circle cx='15' cy='10' r='2'/>",
    egg: "<path d='M12 3.5c-3.5 0-6.5 6-6.5 10a6.5 6.5 0 0 0 13 0c0-4-3-10-6.5-10z'/>",
    can: "<ellipse cx='12' cy='6' rx='6' ry='2'/><path d='M6 6v12c0 1.1 2.7 2 6 2s6-.9 6-2V6M6 10.5h12M6 14.5h12'/>",
    salt: "<path d='M8.5 8h7l1 12.5h-9zM9 8a3 3 0 0 1 6 0M11 5h.01M13 5.5h.01M10.5 13h3'/>",
    tools: "<rect x='3.5' y='8' width='17' height='11.5' rx='2'/><path d='M9 8V5.5h6V8M3.5 13h17M10.5 13v2h3v-2'/>",
    ringg: "<circle cx='12' cy='15' r='5.5'/><path d='M9.5 9.5 8 6l2-2.5h4L16 6l-1.5 3.5M10 3.5l2 2.5 2-2.5'/>",
    sq: "<rect x='5' y='5' width='14' height='14' rx='3' fill='black'/>",
    tv: "<rect x='3.5' y='7' width='17' height='12' rx='2.5'/><path d='M8.5 3.5 12 7l3.5-3.5M8 21h8'/>",
    // 2026-12-13（本人の希望）: 2人の顔（🧑🏻：短髪の天パ・耳つき、👩🏼：セミロング・流した前髪）を線の絵に
    kazu: "<g transform='scale(.5)' stroke-width='3.8'><path d='M13 25 C13 35 18 40 24 40 C30 40 35 35 35 25'/><path d='M13 26 C10 22 12 17 15 17 C14 13 19 11 21 13 C22 9.5 27 9.5 28 13 C30 11 35 13 33.5 17 C37 17 38 22 35 26 C33 24 31 22.5 29 23.5 C27 21.5 25 21.5 23.5 23 C21.5 21.5 18.5 22 17.5 24 C16 23 14 24 13 26Z'/><path d='M13 29 c-2.6 -0.4 -3 3.8 0.2 4.2'/><path d='M35 29 c2.6 -0.4 3 3.8 -0.2 4.2'/><circle cx='19.5' cy='29.5' r='1.7' fill='black' stroke='none'/><circle cx='28.5' cy='29.5' r='1.7' fill='black' stroke='none'/><path d='M21.5 34.5 q2.5 2 5 0'/></g>",
    grad: "<path d='M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5v4.5c3 2.5 8 2.5 11 0v-4.5M21.5 9.5v5'/>",
    tooth: "<path d='M7 4c2 0 3 1 5 1s3-1 5-1c2.5 0 3.5 2.5 3 5-.5 3-2 4-2.5 7s-.5 4.5-2 4.5-1.5-2.5-2-4.5-1-2.5-1.5-2.5-1 .5-1.5 2.5-.5 4.5-2 4.5-1.5-1.5-2-4.5S4 12 3.5 9C3 6.5 4.5 4 7 4z'/>",
    baby: "<circle cx='12' cy='13' r='7.5'/><path d='M12 5.5c-1.5-2 1-3.5 2-2'/><circle cx='9.3' cy='12.5' r='.7' fill='black' stroke='none'/><circle cx='14.7' cy='12.5' r='.7' fill='black' stroke='none'/><path d='M10.5 16.2q1.5 1 3 0'/>",
    miho: "<g transform='scale(.5)' stroke-width='3.8'><path d='M10.5 38 C9 26 12 11 24 11 C36 11 39 26 37.5 38'/><path d='M15 24 C15 33 19 37 24 37 C29 37 33 33 33 24'/><path d='M34 23.5 C30 23 24 20 21 14.5'/><path d='M21 14.5 C19 18.5 16.5 21 14 22.5'/><circle cx='20' cy='27.5' r='1.7' fill='black' stroke='none'/><circle cx='28' cy='27.5' r='1.7' fill='black' stroke='none'/><path d='M21.5 32.5 q2.5 2 5 0'/></g>"
  };
  // 絵文字 → 絵の名前。ここに無い絵文字（めずらしい物）は、絵文字のまま出る。顔（👩🏼 🧑🏻）は 2026-12-13 から2人の線の絵（kazu・miho）にする（字は絵文字のままなので、だれかの判定は変わらない）
  var EMOJI = { '👩🏼\u200d🤝\u200d👨🏻': 'people', '👩🏼\u200d🤝\u200d🧑🏻': 'people', '🧑🏻': 'kazu', '👩🏼': 'miho', '👨🏻': 'kazu', '👶': 'baby', '🎓': 'grad', '🦷': 'tooth', '🏠': 'home', '🛒': 'cart', '🔍': 'search', '🔎': 'search', '⚙': 'gear', '⚠': 'warn', '🚨': 'warn', '✅': 'ok', '❌': 'no', '🚫': 'ban',
    '📋': 'clip', '📝': 'pen', '✏': 'pen', '✎': 'pen', '🖍': 'pen', '🚃': 'train', '🚌': 'bus', '🚶': 'walk', '🚗': 'car', '🚢': 'ship', '✈': 'plane', '📸': 'camera',
    '👍': 'thumb', '👎': 'thumbd', '✨': 'spark', '🎉': 'spark', '🎊': 'spark', '❄': 'snow', '🧊': 'snow', '⏰': 'clock', '⏱': 'clock', '⏳': 'clock', '🔄': 'redo', '🔁': 'redo', '🔗': 'link', '💡': 'bulb',
    '💴': 'yen', '💰': 'yen', '📊': 'chart', '💹': 'chart', '📅': 'cal', '🗓': 'cal', '☰': 'list', '🗺': 'map', '📍': 'pin', '📌': 'pin', '📖': 'book', '📓': 'book', '📗': 'book', '📔': 'book', '📦': 'box',
    '🍽': 'meal', '🍴': 'meal', '🍳': 'pan', '🎬': 'film', '🎧': 'phones', '🧳': 'bag', '🎒': 'bag', '💼': 'bag', '🧴': 'bottle', '🍚': 'rice', '🍱': 'bento', '🥕': 'leaf', '🥒': 'leaf', '🥬': 'leaf', '🐟': 'fish',
    '🔔': 'ring', '🎤': 'mic', '👬': 'people', '🤝': 'people', '👤': 'person', '💾': 'save', '🧾': 'receipt', '📜': 'receipt', '🏨': 'bldg', '🏥': 'bldg', '♨': 'onsen',
    '☀': 'sun', '☁': 'cloud', '🌫': 'cloud', '🌤': 'suncloud', '⛅': 'suncloud', '🌥': 'suncloud', '🌦': 'rain', '☔': 'rain', '⛈': 'rain', '🌧': 'rain', '🌙': 'moon', '🚪': 'door', '🔑': 'key', '🛡': 'shield', '🎲': 'dice', '🛍': 'shop',
    '☕': 'cup', '👕': 'shirt', '💭': 'think', '🔒': 'lock', '🔐': 'lock', '🗯': 'think', '💪': 'bell', '🧭': 'compass', '⏸': 'pause', '⏩': 'ff', '⬇': 'down', '⬆': 'up',
    '🤖': 'robot', '🎄': 'tree', '🗼': 'tower', '🍷': 'wine', '🎡': 'wheel', '🥐': 'bread', '🍞': 'bread', '🌅': 'sunrise', '🌄': 'sunrise', '🐰': 'rabbit', '🍔': 'burger', '🚤': 'ship', '⛴': 'ship', '🎢': 'coaster',
    '🍫': 'choco', '💮': 'flower2', '🌸': 'flower', '⌚': 'watch', '📮': 'post', '📷': 'camera', '⏮': 'prev', '⏭': 'next', '🧪': 'flask', '❤': 'heart', '📕': 'book', '📘': 'book', '📙': 'book', '🔢': 'calc', '🧮': 'calc', '🥡': 'takeout', '⚖': 'scale', '🔪': 'knife', '📏': 'ruler', '📐': 'ruler', '📄': 'doc', '📃': 'doc', '📥': 'tray', '📤': 'tray', '🖼': 'pic', '🥣': 'bowl', '💬': 'bubble', '🗨': 'bubble', '🗑': 'trash', '🍄': 'mush', '🫘': 'beans', '🥩': 'meat', '🍖': 'meat', '🥚': 'egg', '🥫': 'can', '🧂': 'salt', '🧰': 'tools', '💍': 'ringg', '🟦': 'sq', '📺': 'tv' };
  // 2026-12-13（本人の希望）: 2人の顔と「行った！」の花（💮）は、色で目立つ意味があるので、くすんだ色をぬった絵にする（1色の線の絵にはしない）
  var EMPAINT = { kazu: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'6 6 36 36\'%3E%3Cpath d=\'M13 29 c-2.6 -0.4 -3 3.8 0.2 4.2Z M35 29 c2.6 -0.4 3 3.8 -0.2 4.2Z\' fill=\'%23efd8c4\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Cpath d=\'M13 25 C13 35 18 40 24 40 C30 40 35 35 35 25 C35 21 31 19 24 19 C17 19 13 21 13 25Z\' fill=\'%23efd8c4\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Cpath d=\'M13 26 C10 22 12 17 15 17 C14 13 19 11 21 13 C22 9.5 27 9.5 28 13 C30 11 35 13 33.5 17 C37 17 38 22 35 26 C33 24 31 22.5 29 23.5 C27 21.5 25 21.5 23.5 23 C21.5 21.5 18.5 22 17.5 24 C16 23 14 24 13 26Z\' fill=\'%235e5049\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Ccircle cx=\'19.5\' cy=\'29.5\' r=\'1.3\' fill=\'%234a3f39\'/%3E%3Ccircle cx=\'28.5\' cy=\'29.5\' r=\'1.3\' fill=\'%234a3f39\'/%3E%3Cpath d=\'M21.5 34.5 q2.5 2 5 0\' fill=\'none\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")', miho: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'6 6 36 36\'%3E%3Cpath d=\'M10.5 38 C9 26 12 11 24 11 C36 11 39 26 37.5 38Z\' fill=\'%23a8836a\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Cpath d=\'M15 24 C15 33 19 37 24 37 C29 37 33 33 33 24 C33 20 29 18 24 18 C19 18 15 20 15 24Z\' fill=\'%23efd8c4\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Cpath d=\'M34 23.5 C30 23 24 20 21 14.5 C19 18.5 16.5 21 14 22.5 C14 16 18 12.5 24 12.5 C30 12.5 34 16 34 23.5Z\' fill=\'%23a8836a\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Ccircle cx=\'20\' cy=\'27.5\' r=\'1.3\' fill=\'%234a3f39\'/%3E%3Ccircle cx=\'28\' cy=\'27.5\' r=\'1.3\' fill=\'%234a3f39\'/%3E%3Cpath d=\'M21.5 32.5 q2.5 2 5 0\' fill=\'none\' stroke=\'%236e5d52\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")', flower2: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cg fill=\'%23f6e6e8\' stroke=\'%23c4909a\' stroke-width=\'1.2\' stroke-linejoin=\'round\'%3E%3Ccircle cx=\'12\' cy=\'6.2\' r=\'3.6\'/%3E%3Ccircle cx=\'17.5\' cy=\'10.2\' r=\'3.6\'/%3E%3Ccircle cx=\'15.4\' cy=\'16.7\' r=\'3.6\'/%3E%3Ccircle cx=\'8.6\' cy=\'16.7\' r=\'3.6\'/%3E%3Ccircle cx=\'6.5\' cy=\'10.2\' r=\'3.6\'/%3E%3C/g%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'3.2\' fill=\'%23e3c98f\' stroke=\'%23b9975a\' stroke-width=\'1.2\'/%3E%3C/svg%3E")' };
  var EMCOL = { warn: 'var(--warn)', ok: 'var(--ok)', no: 'var(--bad)', ban: 'var(--bad)', sq: '#007aff' };
  var EMRE = null; try { EMRE = new RegExp('(' + Object.keys(EMOJI).join('|') + ')[\\uFE0E\\uFE0F]?', 'u'); } catch (e) { }
  var EMCSS = '.mt-e:not(#_):not(#_){text-align:left!important;text-indent:-999px!important;display:inline-block!important;width:1.15em!important;height:1.15em!important;background:currentColor!important;border:0!important;border-radius:0!important;padding:0!important;box-shadow:none!important}.mt-e{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;background:currentColor;-webkit-mask:var(--mi) center/contain no-repeat;mask:var(--mi) center/contain no-repeat;overflow:hidden;white-space:nowrap;text-indent:-9em;font-style:normal;flex:none}';
  // 2026-12-14（本人の希望）: 昔のゲーム風のときは、線の絵を全部ドット絵（16×16のます目）にする。はじめてオンにしたとき、絵を小さく描いてます目を数え、
  //   この端末に覚えておく（次からはすぐ使う）。2人の顔は、自分で描いたドット絵にする（ゲームのキャラクターには似せない）
  var PXKEY = 'mtPxIc:4', RETRO0 = false; try { RETRO0 = RS.getItem('mtRetro') === '1'; } catch (e) { }
  var PXFACE = { kazu: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\' shape-rendering=\'crispEdges\'%3E%3Cpath fill=\'%233b3236\' d=\'M4 1h8v1h-8zM3 2h10v1h-10zM2 3h12v1h-12zM2 4h3v1h-3zM7 4h2v1h-2zM12 4h2v1h-2zM2 5h1v1h-1zM13 5h1v1h-1z\'/%3E%3Cpath fill=\'%23f3d6bf\' d=\'M5 4h2v1h-2zM9 4h3v1h-3zM3 5h10v1h-10zM2 6h12v1h-12zM1 7h3v1h-3zM6 7h4v1h-4zM12 7h3v1h-3zM1 8h3v1h-3zM6 8h4v1h-4zM12 8h3v1h-3zM2 9h12v1h-12zM2 10h1v1h-1zM4 10h8v1h-8zM13 10h1v1h-1zM2 11h4v1h-4zM10 11h4v1h-4zM3 12h4v1h-4zM9 12h4v1h-4zM4 13h8v1h-8zM5 14h6v1h-6z\'/%3E%3Cpath fill=\'%232b2326\' d=\'M4 7h2v1h-2zM10 7h2v1h-2zM4 8h2v1h-2zM10 8h2v1h-2z\'/%3E%3Cpath fill=\'%23eea89a\' d=\'M3 10h1v1h-1zM12 10h1v1h-1z\'/%3E%3Cpath fill=\'%23c4675a\' d=\'M6 11h4v1h-4zM7 12h2v1h-2z\'/%3E%3C/svg%3E")', miho: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\' shape-rendering=\'crispEdges\'%3E%3Cpath fill=\'%239a6a48\' d=\'M5 1h6v1h-6zM3 2h10v1h-10zM2 3h12v1h-12zM1 4h14v1h-14zM1 5h14v1h-14zM1 6h2v1h-2zM13 6h2v1h-2zM1 7h1v1h-1zM14 7h1v1h-1zM1 8h1v1h-1zM14 8h1v1h-1zM1 9h1v1h-1zM14 9h1v1h-1zM1 10h1v1h-1zM14 10h1v1h-1zM1 11h1v1h-1zM14 11h1v1h-1zM1 12h2v1h-2zM13 12h2v1h-2zM1 13h3v1h-3zM12 13h3v1h-3zM1 14h3v1h-3zM12 14h3v1h-3zM1 15h2v1h-2zM13 15h2v1h-2z\'/%3E%3Cpath fill=\'%23f3d6bf\' d=\'M3 6h10v1h-10zM2 7h2v1h-2zM6 7h4v1h-4zM12 7h2v1h-2zM2 8h2v1h-2zM6 8h4v1h-4zM12 8h2v1h-2zM2 9h12v1h-12zM2 10h1v1h-1zM4 10h8v1h-8zM13 10h1v1h-1zM2 11h4v1h-4zM10 11h4v1h-4zM3 12h4v1h-4zM9 12h4v1h-4zM4 13h8v1h-8zM6 14h4v1h-4z\'/%3E%3Cpath fill=\'%232b2326\' d=\'M4 7h2v1h-2zM10 7h2v1h-2zM4 8h2v1h-2zM10 8h2v1h-2z\'/%3E%3Cpath fill=\'%23eea89a\' d=\'M3 10h1v1h-1zM12 10h1v1h-1z\'/%3E%3Cpath fill=\'%23c4675a\' d=\'M6 11h4v1h-4zM7 12h2v1h-2z\'/%3E%3C/svg%3E")' };
  function pxBuild(done) {
    var names = [], srcs = [], n, k;
    for (n in ICONS) { names.push('i:' + n); srcs.push("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='16' height='16' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'>" + ICONS[n] + '</svg>'); }
    for (k in TOPPIC) { names.push('t:' + k); srcs.push("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='16' height='16' color='black'>" + TOPPIC[k].replace(/var\(--b\)/g, '#fff') + '</svg>'); }
    var on = function (d, i) { return d[i * 4 + 3] > 110 && d[i * 4] < 140; };   // 色の付いた所だけ（白でぬいた細かい所は、穴のまま残す）
    var out = {}, cv = document.createElement('canvas'); cv.width = cv.height = 16; var cx = cv.getContext('2d', { willReadFrequently: true });
    var one = function (i) { if (i >= names.length) { done(out); return; } var im = new Image();
      im.onload = im.onerror = function () { try { cx.clearRect(0, 0, 16, 16); cx.drawImage(im, 0, 0, 16, 16); var d = cx.getImageData(0, 0, 16, 16).data, p = '';
          for (var y = 0; y < 16; y++) { var x = 0; while (x < 16) { if (on(d, y * 16 + x)) { var s0 = x; while (x < 16 && on(d, y * 16 + x)) x++; p += 'M' + s0 * 1.5 + ' ' + y * 1.5 + 'h' + (x - s0) * 1.5 + 'v1.5h-' + (x - s0) * 1.5 + 'z'; } else x++; } }
          if (p) out[names[i]] = p; } catch (e) { } one(i + 1); };
      im.src = 'data:image/svg+xml,' + encodeURIComponent(srcs[i]); };
    one(0);
  }
  if (RETRO0) { var PX = null; try { PX = JSON.parse(RS.getItem(PXKEY) || 'null'); } catch (e) { }
    if (PX) { for (var pn in ICONS) if (PX['i:' + pn]) ICONS[pn] = "<path d='" + PX['i:' + pn] + "' fill='currentColor' stroke='none'/>"; for (var pk2 in TOPPIC) if (PX['t:' + pk2]) TOPPIC[pk2] = "<path d='" + PX['t:' + pk2] + "' fill='currentColor' stroke='none'/>"; }
    else if (window === window.top) setTimeout(function () { pxBuild(function (o) { try { RS.setItem(PXKEY, JSON.stringify(o)); if (!sessionStorage.getItem('mtPxR')) { sessionStorage.setItem('mtPxR', '1'); location.reload(); } } catch (e) { } }); }, 400);
    EMPAINT.kazu = PXFACE.kazu; EMPAINT.miho = PXFACE.miho; }
  var EMVAR = ''; for (var pk in EMPAINT) EMVAR += '.mt-e.mt-e-' + pk + ':not(#_):not(#_):not(#_){background:' + EMPAINT[pk] + ' center/contain no-repeat!important;-webkit-mask:none!important;mask:none!important}';
  (function () { var seen = {}; for (var k in EMOJI) { var n = EMOJI[k]; if (!seen[n]) { seen[n] = 1; EMVAR += '.mt-e-' + n + '{--mi:' + IC(ICONS[n] || '') + (EMCOL[n] ? ';color:' + EMCOL[n] : '') + '}'; } } })();
  // 字の中の絵文字を、線の絵に置きかえる。字そのもの（textContent）は変えないので、アプリの中の判定には影響しない。入力らん・選ぶらんの中は変えない
  function emojiIn(root) {
    if (!EMRE || !root) return;
    var tw = document.createTreeWalker(root, 4, null), n, hits = [];
    while ((n = tw.nextNode())) { if (n.nodeValue.length > 0 && EMRE.test(n.nodeValue)) hits.push(n); }
    for (var i = 0; i < hits.length; i++) { n = hits[i]; var p = n.parentNode;
      if (!p || !p.closest || p.closest('.mt-e,script,style,textarea,select,option,svg,[contenteditable],#mtHome')) continue;
      var m, guard = 0;
      while (n && (m = EMRE.exec(n.nodeValue)) && guard++ < 40) {
        var rest = n.splitText(m.index), after = rest.splitText(m[0].length);
        var sp = document.createElement('span'); sp.className = 'mt-e mt-e-' + EMOJI[m[1]]; sp.setAttribute('aria-hidden', 'true'); sp.textContent = rest.nodeValue;
        p.replaceChild(sp, rest); n = after;
      }
    }
  }
  var emQ = [], emT = 0;
  function emojiWatch() {
    emojiIn(document.body);
    try { new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) { var r = recs[i]; if (r.type === 'characterData') emQ.push(r.target.parentNode); else for (var j = 0; j < r.addedNodes.length; j++) { var a = r.addedNodes[j]; if (a.nodeType === 3) emQ.push(a.parentNode); else if (a.nodeType === 1 && !(a.classList && a.classList.contains('mt-e'))) emQ.push(a); } }
      // 2026-12-11: 30ms 待ってから置きかえていたので、描き直しのたびに元の絵文字が一瞬見えて、ちらついた。
      //   この関数は画面に描かれる前に呼ばれるので、待たずにその場で置きかえる
      // 2026-12-12: 足された物が多いとき、画面全体を調べ直していて重かった（描き直しのたびに数十ms）。足された所だけを、重ならないように調べる
      if (emQ.length) { var q = emQ; emQ = []; var seen = new Set(); for (var k = 0; k < q.length; k++) { var el = q[k]; if (!el || !el.isConnected || seen.has(el)) continue; seen.add(el); var up = el.parentNode, dup = false; while (up && up !== document.body) { if (seen.has(up)) { dup = true; break; } up = up.parentNode; } if (!dup) emojiIn(el); } }
    }).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) { }
  }
  // アプリごとの絵。core.icon('hibi') のように、アプリの名前でも絵の名前でも引ける
  var APPICON = { hibi: 'cal', kondate: 'meal', kakeibo: 'wallet', sakuhin: 'film', squat: 'bell', shiori: 'bag', sanpo: 'phones', shomo: 'bottle' };
  core.icon = function (name, size) { var d = ICONS[APPICON[name] || name]; if (!d) return ''; size = size || 24;
    return '<svg class="mt-ic" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d.replace(/'/g, '"') + '</svg>'; };
  var TBAR = function (sel, pre) { pre = pre || 'html:not(.pc) '; return pre + sel + '{left:0!important;right:0!important;bottom:0!important;top:auto!important;transform:none!important;width:100%!important;max-width:none!important;margin:0!important;box-sizing:border-box!important;border-radius:0!important;border:0!important;border-top:1px solid var(--line)!important;box-shadow:none!important;gap:4px!important;padding:5px 8px max(5px,calc(env(safe-area-inset-bottom,0px) - 14px))!important;background:rgba(168,168,174,.96)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
    pre + sel + ' button{display:grid!important;justify-items:center!important;align-content:center!important;gap:1px!important;padding:5px 0 4px!important;font-size:10.5px!important;line-height:1.2!important;font-weight:700!important;border-radius:16px!important;min-height:44px!important}' +
    pre + sel + ' button svg{width:24px!important;height:24px!important}' + sel + ':empty{display:none!important}'; };   // 読み込み中でタブがまだ無い間は、帯だけが灰色で出るので隠す（2026-12-11）
  var TICON = function (sel, attr, map) { var c = sel + ' button[' + attr + ']::before{content:"";display:block;width:24px;height:24px;margin:0 auto 1px;background:currentColor;-webkit-mask:var(--mi) center/contain no-repeat;mask:var(--mi) center/contain no-repeat}'; for (var k in map) c += sel + ' button[' + attr + '="' + k + '"]{--mi:' + IC(ICONS[map[k]]) + '}'; return c; };
  var TABCSS = {
    kondate: TBAR('#tabs') + TICON('#tabs', 'data-t', { menu: 'meal', stock: 'box', recipes: 'book', tools: 'pan' }),
    kakeibo: TBAR('nav.tabs.bottom', 'html:not(.pc):not(.lifewide) '),
    sakuhin: TBAR('nav.tabs')
  };
  // ---- ホームボタン（生活改善帳の印）を、全アプリで同じ場所に置く（2026-12-10）----
  //   スマホ版では、どのアプリでも「右上のすみ」（上から14・右から12、26×26）。本人の希望：「全てのアプリでそのホームボタンの位置を同じ場所にしたい」
  //   上の段が画面に付いて動かないアプリは fixed、上の段が中身と一緒に流れるアプリ（献立・作品・消耗品）は absolute（一緒に流れる。流れた先の中身に重ならないように）
  //   もともと右上にあった各アプリのボタン（探す・⚙・?・表）は、その分だけ左へ寄せる
  // 2026-12-11：スマホ版のアプリの切り替えは専用の物（今は上のタブ #mtTop）にしたので、右上の #mtHome は出さない
  var HP = 'html:not(.pc) #mtHome{display:none!important}';
  var HPABS = '';
  var HOMEPOS = {
    hibi: HP + 'html:not(.pc) #app>header{min-height:46px!important;box-sizing:border-box}', sanpo: HP + '',
    kondate: HP + HPABS + 'html:not(.pc) main#app:not(:has(.stkTop)){padding-top:calc(var(--mtsat,env(safe-area-inset-top,0px)) + 64px)!important}',
    sakuhin: HP + HPABS + '',
    shomo: HP + HPABS,
    squat: HP + '',
    shiori: HP + '',
    kakeibo: HP + ''
  };
  var FIXCSS = {
    home: '.todo a{min-height:36px}',
    hibi: '.btn{min-height:38px}.today .btn{min-height:40px;padding:0 16px}.chip{min-height:36px}.cands button{min-height:40px}' +
      '.day.none{padding:6px 0}.day.none .rel,.day.none .rel small{color:var(--sub)}.stars button{font-size:30px;padding:2px 5px}',
    kondate: HIT('.srchbtn', '-9px -3px') + HIT('.tchip', '-11px -4px') + HIT('.monthbtn', '-8px -6px') + HIT('.daystrip button.nav', '-8px -8px') + '#tabs.tabs button::after{content:"";position:absolute;inset:-7px 0 -10px}',
    // 2026-12-09: 消耗品帳は「シートと同期済み」の札をやめたとき、札の段（.syncrow）ごと隠れて、中にある切り替えボタンも見えなくなっていた。
    //   札が無いときは、段の高さは0のまま、ボタンだけを上のタブ（月平均と品目／使い道）の右端に重ねて出す。タブはその分だけ左に寄せる
    shomo: 'html:not(.pc) .syncrow:has(#syncState:empty):has(#mtHome){display:block!important;height:0;margin:0}' +
      'html:not(.pc) #app:has(#syncState:empty):has(#layCons #mtHome) #subnav .subtabs{padding-right:46px}',
    kakeibo: '@media (max-width:599px){html:not(.pc) .lifehead .lhl{gap:3px}html:not(.pc) .lifehead .lhl #mtHome{margin-right:0!important}html:not(.pc) .lifehead .lhl .lay{flex-direction:column;border-radius:12px}}' +
      'html:not(.pc) .monthnav.mn2>.lay .layb::after,html:not(.pc) .lifehead .lhl .lay .layb::after{inset:0 -8px}',
    sakuhin: '@media (max-width:599px){.subrow{flex-wrap:wrap;row-gap:4px}.subrow>.sub{flex:1 0 100%;white-space:nowrap}}' +
      '.dline .btn{min-height:40px}.rbtn{min-height:32px}.fchip{min-height:34px}.dtitle{min-height:30px}' + HIT('a.watch', '-10px -6px') + HIT('.denb', '-9px -4px'),
    squat: '#mtUpd{bottom:calc(env(safe-area-inset-bottom,0px) + 76px)}.adj{width:34px;height:34px;line-height:34px;font-size:17px}.sqbtn{min-height:38px;padding:0 16px;font-size:13px}' + HIT('.st', '-12px -8px -12px -12px') +
      'html:not(.pc) .top h1{font-size:15px;white-space:nowrap}.tag{font-size:11px}',
    shiori: '@media (max-width:599px){header .icon{width:29px}header .stamp{margin-left:-2px;margin-right:-2px}header{gap:3px}header h1{font-size:14.5px}#stamp{padding:3px 5px}header .icon{width:27px}header #mtHome{padding:0 4px!important;margin-right:1px!important}}' + HIT('#tabs button', '-8px 0 -5px'),
    sanpo: '.eprow button{min-height:38px}' + HIT('.ib', '-5px')
  };
  // ---- 大きいデータの置き場（2026-12-11）----
  //   献立のデータ（レシピ5000件・約3.5MB）は、iPhoneの localStorage（約5MB、日本語は1字2バイト）に入りきらず、前回の内容を覚えられなかった。
  //   そのため開くたびに10秒ほど「ぐるぐる」していた。大きいものは IndexedDB に置く。core.bigPut(名前, 値) / core.bigGet(名前)（どちらも約束を返す。だめなときは false / null）
  var bigDB = null;
  function bigOpen() {
    if (bigDB) return bigDB;
    bigDB = new Promise(function (ok, ng) {
      var q = indexedDB.open('matome-big', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('kv'); };
      q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ng(q.error); };
    });
    bigDB.catch(function () { bigDB = null; });
    return bigDB;
  }
  core.bigPut = function (k, v) {
    return bigOpen().then(function (db) { return new Promise(function (ok) { var t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = function () { ok(true); }; t.onerror = t.onabort = function () { ok(false); }; }); }).catch(function () { return false; });
  };
  core.bigGet = function (k) {
    var got = bigOpen().then(function (db) { return new Promise(function (ok) { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result === undefined ? null : q.result); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; });
    return Promise.race([got, new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); })]);   // まれに返事が来ない端末があるので、待ちすぎない
  };
  // ---- ほかのアプリのデータを、裏で先に読んでおく（全アプリ・2026-12-11 本人の希望）----
  //   どのアプリも「前回の内容をまず出し、裏で最新を取る」作りなので、その「前回の内容」を、ほかのアプリを開いている間に新しくしておく。
  //   開いて6秒たってから1つずつ。前に読んでから30分（献立は1回約2.7MBあるので1時間）は読み直さない。まだ送っていない記録があるアプリは触らない。
  //   アプリ側の「前回の内容」の保存の形を変えたら、ここの w も合わせる。w(返事, 置き場の名前) が覚える役
  function jget(k) { try { return JSON.parse(RS.getItem(k) || 'null'); } catch (e) { return null; } }
  function jset(k, v) { try { RS.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var PRE = [
    // 2026-12-20: 家計は、前回の内容の印からあとに変わった行だけ受け取る（since。getSince）。古すぎる印のときだけ全部
    { app: 'kakeibo', fn: 'getAll', since: 'kkCache1', w: function (j, p) { var r = j.r; return !!(r && r.data) && jset(p + 'kkCache1', { data: r.data, stamp: r.stamp, me: r.me || '', url: r.url || '', at: Date.now() }); } },   // 消耗品帳も同じデータ
    { app: 'hibi', fn: 'load', skip: function (p) { return (jget(p + 'hibiQ') || []).length > 0; }, w: function (j, p) { return Array.isArray(j.data) && jset(p + 'hibi1', { list: j.data }); } },
    // 2026-12-20: 献立は先に「変わったか」の印（getStamp）だけ聞き、前回の内容と同じ印なら全部（約3MB）は読まない（st＝印。献立の画面の load と同じ）
    { app: 'kondate', fn: 'getData', z: 1, gap: 60, st: 1, w: function (j, p, t, at, st) { return core.bigGet('kondate').then(function (x) { return x && x.at > at ? true : core.bigPut('kondate', st ? { at: at, raw: t, st: st } : { at: at, raw: t }); }); } },
    { app: 'sakuhin', fn: 'loadAll', w: function (j, p) { var d = j.r; return !!(d && d.works) && jset(p + 'sakuhinCache1', { v: 1, works: d.works, daily: d.daily || {}, cands: d.cands || [], taste: d.taste || {}, services: d.services || [], picks: d.picks || [], sheetUrl: d.sheetUrl || '', refreshInfo: d.refreshInfo && d.refreshInfo.lastRunAt ? d.refreshInfo : null, at: Date.now() }); } },
    { app: 'squat', fn: 'getData', w: function (j, p) { return !!(j.r && j.r.articles) && jset(p + 'sn_cache', j.r); } },
    { app: 'shiori', fn: 'load', args: function (p) { var c = jget(p + 'shiori1'); return [c && c.trip ? c.trip.id : null]; }, skip: function (p) { return Object.keys(jget(p + 'shioriQ') || {}).length > 0; },
      w: function (j, p) { var r = j.r; return !!(r && r.trip && r.events) && jset(p + 'shiori1', r) && jset(p + 'shioriAt:' + r.trip.id, Date.now()); } },
    { app: 'sanpo', fn: 'getData', w: function (j, p) { return !!(j.r && j.r.eps) && jset(p + 'data', j.r); } }
  ];
  function preSlot(app) { return (SPLIT[app] && core.who() === WHO_B ? 'B:' : ''); }
  function preKey(app) { return NS + 'pre:' + preSlot(app) + app; }
  var preRun = false, preAt0 = Number(RS.getItem(preKey(APP))) || 0;   // preAt0 ＝ いま開いているアプリの「前回の内容」を読んだ時刻（新しければ、ぐるぐるの印を出さない）
  function preNext() {
    if (preRun || APP === 'home' || document.hidden || navigator.onLine === false || !core.key() || !core.who()) return;
    var cn = navigator.connection || {}; if (cn.saveData || /2g/.test(cn.effectiveType || '')) return;
    var x = null, p = '';
    for (var i = 0; i < PRE.length; i++) {
      var c = PRE[i]; p = NS + c.app + ':' + preSlot(c.app);
      if (c.app === APP || c.off || Date.now() - (Number(RS.getItem(preKey(c.app))) || 0) < (c.gap || 30) * 60e3 || (c.skip && c.skip(p))) continue;
      x = c; break;
    }
    if (!x) return;
    preRun = true; var at = Date.now();
    function end() { preRun = false; setTimeout(preNext, 1500); }
    function ask(fn, z, a) { return rf(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: x.app, fn: fn, key: core.key(), args: a || [], z: z }) }).then(function (r) { return r.json(); }); }
    var c0 = x.since && jget(p + x.since);
    if (c0 && c0.stamp && c0.data) {
      ask('getSince', 0, [c0.stamp]).then(function (j) {
        var r = j && j.ok && j.r; if (!r || r.full || !Array.isArray(r.ch)) { full(''); return; }
        var c1 = jget(p + x.since); if (!c1 || c1.stamp !== c0.stamp || Date.now() - at > 90e3) { end(); return; }   // 待っている間に画面で書いた・とても遅れた
        r.ch.forEach(function (a) { var m = c1.data[a[0]] = c1.data[a[0]] || {}; if (a[2] === null) delete m[a[1]]; else m[a[1]] = a[2]; });
        c1.stamp = r.stamp; c1.at = Date.now(); if (jset(p + x.since, c1)) RS.setItem(preKey(x.app), String(at)); else x.off = true; end();
      }).catch(function () { full(''); });
      return;
    }
    if (x.st) {   // 印が前回の内容と同じなら読まない（時刻だけ覚える）。印が聞けないとき（古いサーバー）は今までどおり全部読む
      Promise.all([ask('getStamp', 0).catch(function () { return null; }), core.bigGet(x.app)]).then(function (a) {
        var st = a[0] && a[0].ok ? String(a[0].r) : '', c = a[1];
        if (st && c && c.st === st && Date.now() - (c.at || 0) < 6 * 3600e3) { RS.setItem(preKey(x.app), String(at)); end(); return; }
        full(st);
      }).catch(function () { full(''); });
      return;
    }
    full('');
    function full(st) {
    rf(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ app: x.app, fn: x.fn, key: core.key(), args: x.args ? x.args(p) : [], z: x.z && typeof DecompressionStream === 'function' ? 1 : 0 }) })
      .then(function (r) { return r.text(); }).then(function (t) {
        if (Date.now() - at > 90e3 || (x.skip && x.skip(p))) return false;   // 画面が裏に回っていて、返事がとても遅れたときは使わない
        var j = JSON.parse(t); if (!j || j.ok === false || (!j.z && !j.ok)) return false;
        return x.w(j, p, t, at, st);
      }).then(function (ok) { if (ok) RS.setItem(preKey(x.app), String(at)); else x.off = true; }).catch(function () { x.off = true; }).then(end);   // 失敗したアプリは、この画面ではもう試さない
    }
  }
  // いま開いているアプリが自分で最新を読んだときも、時刻を覚える（core.times は通信の記録）
  function preMark() { try { var x = PRE.filter(function (c) { return c.app === APP; })[0]; var y = x && core.times.filter(function (c) { return c.fn === x.fn; }).pop(), t = y ? Math.round(performance.timeOrigin + y.at) : 0; if (t > (Number(RS.getItem(preKey(APP))) || 0)) RS.setItem(preKey(APP), String(t)); } catch (e) { } }
  core.preDone = function () { };   // 献立が呼ぶ（時刻は preMark で覚えるので、今は何もしない）
  window.addEventListener('load', function () { setTimeout(preNext, 6000); setTimeout(preMark, 15000); });
  window.addEventListener('pagehide', preMark);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(preNext, 6000); });

  // ---- 先読み：まだ開いたことのないアプリの画面のファイルを、裏で端末に覚えておく（初めて開くとき・電波が弱いときに早く出る）----
  // 開いて4秒たってから、1つずつ。すでに覚えている物は取りに行かない。通信量を節約する設定・とても遅い回線のときはしない。覚えるのは sw.js（データは扱わない）
  try {
    if (location.protocol === 'https:' && window.caches && 'serviceWorker' in navigator) window.addEventListener('load', function () {
      setTimeout(function () {
        var cn = navigator.connection || {};
        if (cn.saveData || /2g/.test(cn.effectiveType || '') || !navigator.serviceWorker.controller) return;
        var list = [ROOT].concat(APPS.map(function (a) { return ROOT + a[0] + '/'; }), [ROOT + 'sakuhin/app.js']);
        (function next() {
          var u = list.shift(); if (!u || document.hidden) return;
          window.caches.match(u).then(function (hit) { return hit || rf(u); }).catch(function () { }).then(function () { setTimeout(next, 400); });
        })();
      }, 4000);
    });
  } catch (e) { }

  // 日々記録帳：一覧の行は、黒い地にじかに字を置かず、1行ずつうすい色の札にする（2026-12-11）
  SHAPE.hibi = (SHAPE.hibi || '') + '.rec,.day:not(.none){background:var(--surface)!important;border-radius:16px!important;padding:8px 12px!important;margin-bottom:12px!important;border-bottom:0!important}';
  // 見出しなど、黒い地にじかに置かれていた字も、うすい色の枠に入れる（2026-12-11・本人の希望）。
  //   FR = 塗り＋同じ色の輪（box-shadow）。輪で少しはみ出させるので、並びや大きさは変わらない
  function FR(sel, n, r) { if (LOOK && r !== 999) return sel + '{background-color:transparent!important;box-shadow:none!important}'; return sel + '{background-color:var(--surface)!important;box-shadow:0 0 0 ' + (n === undefined ? 4 : n) + 'px var(--surface)!important;border-radius:' + (r || 8) + 'px!important}'; }
  var FRAME = {
    home: FR('#scr > header h1', 0) + '#scr > header h1{padding:2px 10px!important;flex:0 1 auto!important;width:fit-content!important;margin-right:auto!important}',   // 2026-12-11: 題の札を字の長さに合わせる（右に長くのびていた）
    hibi: FR('#app > header h1') + FR('.mon', 0) + '.mon{padding-left:10px!important;margin:6px 0 4px!important}' + FR('#moreDays', 0, 999) + '.gapd > summary{background-color:var(--surface)!important;border-radius:12px!important;padding-left:10px!important;padding-right:10px!important;margin-bottom:4px!important}' +
      '.day.none{background-color:var(--surface)!important;border-radius:10px!important;padding:3px 10px!important;margin-bottom:3px!important;border-bottom:0!important}',
    sanpo: FR('#ttl', 0) + '#ttl{padding-left:8px!important;margin-right:4px!important}' + FR('#gear.ib,#back.ib', 0, 999) + FR('#podMsg') + FR('p.ask'),
    squat: FR('#btnSettings.ib', 0, 999) + FR('.dh', 0) + '.dh{padding-left:8px!important;margin-bottom:4px!important}',
    sakuhin: FR('#sub.sub', 2) + 'html:not(.pc) #app.wrap > .subrow{padding-right:40px!important}' + FR('.nextw h3', 2) + FR('.nmore', 0, 999) + FR('.avgnote') + FR('h3.chead') + FR('.setcol a.linkbtn', 0, 999),
    kondate: FR('.h2row h2') + FR('#moreBtn', 0, 999) + FR('p.note'),
    kakeibo: FR('.monthnav.mn2.stk strong', 6, 999) + FR('.ios .ihd') + FR('.lifehead') + FR('p.note.nmkl') + FR('.group > h3') + FR('.whoh') + FR('.cath'),
    shiori: FR('#top header h1', 2) + FR('#stamp', 0, 999) + '.icon{' + 'width:34px!important;height:34px!important;border-radius:999px!important;padding:0!important' + '}' +
      // 旅（2026-12-11 3回目・本人の希望）：時刻だけの小さい札が黒い地に散らばって「穴ぼこ」に見えたので、やめた。
      //   予定1つを「左に時刻、右に中身」の横1本の帯（枠）にする。移動の前後の時刻と「徒歩10分」は、枠にせず黒い地の上の字にする。
      //   高さは元のまま（行の高さ・すき間を足さない）＝ 1枚に収めてスクロールさせない、というこのアプリの考え方を守る
      '#list,html.pc .dcol{background:none!important}' +
      '.seg.row{background-color:var(--surface)!important;border-radius:12px!important;border-top:1.5px solid transparent!important;border-bottom:1.5px solid transparent!important;background-clip:padding-box!important;box-sizing:border-box!important;margin:0!important}' +
      '.seg.row.now{background-color:var(--fill)!important}' +
      '.seg.row .box{background:transparent!important;box-shadow:none!important;border-color:transparent!important}' +
      '.seg.row .at,.seg.row .em span,.seg.leg .em,.seg.leg .txt{background:transparent!important}' +
      '.at:not(.s):not(.f){background:transparent!important;color:var(--sub)!important}' +
      // 2026-12-11（本人の希望）：予定の印（絵）を、始まりと終わりの時刻の間から、時刻と題名の間の空いていた所へ移す。題名の左はしの位置は変えない
      '.seg.row:not(#_){grid-template-columns:37px 20px 1fr!important;column-gap:2px!important}.seg.row > .at:not(#_){width:37px!important}' +
      // 印の丸い囲みはやめて、絵だけを大きく出す（移動の行も同じ大きさ）
      '.seg.row .em > span:not(#_){border:0!important;width:auto!important;height:auto!important;border-radius:0!important;font-size:17px!important;line-height:1!important}' +
      '.seg.row .em .mt-e:not(#_):not(#_):not(#_){width:20px!important;height:20px!important;vertical-align:0!important}' +
      '.seg.row > .em:not(#_){grid-column:2!important;grid-row:1 / -1!important}.seg.row > .box:not(#_){grid-column:3!important}.seg.row .in:not(#_){padding-left:0!important}' +
      // 上のもや対策と、縦にがくがく動くのを止める：上に黒い帯（#mtBand）を固定したので、もや対策で2pxはみ出させていたのをやめる
      // 「あと◯日」は、はんこ風に斜めにしていたが、今の見た目ではがたついて見えるので、まっすぐにする（本人の希望）
      '#stamp:not(#_){transform:none!important}' +
      // 予定の間の「徒歩10分」：靴の絵はやめて字だけに（本人の希望）。字の色は、黒い地に明るい水色で目がちかちかしたので、おだやかな灰色にする。
      //   「つぎの移動」だけは、枠の緑（--fill と同じ色）で少し目立たせる
      '.seg.leg .em .mt-e:not(#_):not(#_):not(#_){display:none!important}.seg.leg:not(#_),.seg.leg .txt:not(#_){color:#8e8e93!important}.seg.leg.next:not(#_),.seg.leg.next .txt:not(#_){color:#88b8a0!important}' +
      '#app::after{display:none!important}#app{overscroll-behavior:none!important}'
  };
  // 2026-12-11: 1文字のボタンの大きさを 34×34 の丸にそろえる（本人の希望。ホームボタンも同じ大きさ）
  var IB = 'width:34px!important;height:34px!important;min-width:0!important;min-height:0!important;padding:0!important;border-radius:999px!important;box-sizing:border-box!important';
  // 2026-12-11: 形の決まりを全アプリでそろえる（本人の希望）。枠の角の丸み 16／枠の中に入る枠 12／見出しの小さい札 8／ボタンは丸。
  //   黒い地の上で枠どうしのすき間は 12、見出しの札とその下の枠は 6。消耗品帳は FRAME.shomo で同じ決まりにしてある
  FRAME.kakeibo += '.ios .icard:not(#_){border-radius:16px!important;margin-bottom:0!important}.ios .ihd:not(#_){margin:12px 0 6px!important}.ios .irow2:not(#_){gap:12px!important}' +
    '.ios .icard + .icard:not(#_),.ios .icard + .irow2:not(#_),.ios .irow2 + .icard:not(#_){margin-top:12px!important}.ios .irow2 .icol > .ihd:first-child:not(#_){margin-top:0!important}';
  FRAME.kondate += '.rlist{gap:12px!important}.dbox,.fixbox,#rQ,.rsrc > summary{border-radius:12px!important}';
  FRAME.sakuhin += '.list,.dlist{gap:12px!important}.nextw{gap:12px!important}.nextw h3{margin-bottom:-6px!important}.dayc,.card{border-radius:16px!important}.dayc .dline,.dayc .cand{border-radius:12px!important}.dayc .dbodyw{gap:8px!important}';
  FRAME.squat += '.grp,.list:not(.days){border-radius:16px!important}.list.days .grp{margin-bottom:12px!important}.list.days .dh{margin-bottom:6px!important}';
  FRAME.hibi += '.today{margin-bottom:12px!important}.mon{margin:0 0 6px!important}.gapd{margin-bottom:12px!important}.gapd > summary{border-radius:16px!important;margin-bottom:0!important}.gapd[open] > summary{margin-bottom:6px!important}' +
    '.day.none{border-radius:8px!important;margin-bottom:6px!important}.day:not(.none){margin-bottom:12px!important}#q{border-radius:16px!important;margin-bottom:10px!important}.chips{padding-bottom:12px!important}';
  FRAME.sanpo += '.ep,.card{border-radius:16px!important;margin-bottom:12px!important}';
  // 2026-12-11: 面と面の明るさの差をおだやかにする（本人の希望）。決まり：
  //   ・黒い地の上の面は、枠の灰色（#a8a8ae）より明るくしない（白い丸ボタンなどは枠と同じ灰色にする）
  //   ・枠の上にのる色つきの面は、枠との明るさの比を 1.5 未満にする（色あいで見分ける。明るさでは見分けない）
  //   ・字と地の比は 4.5 以上を保つ
  //   アプリが直接決めている明るい色（style属性）は、上にうすい黒を重ねて落ち着かせる
  FRAME.kondate += '';   /* 2026-12-13: 在庫の札は濃い色の札にしたので、うすい黒を重ねるのはやめた */   // 札を落ち着かせた分、札の中の色つきの小さい字（今週◯g使う）を濃くして、字と地の比 4.5 を保つ
  FRAME.kakeibo += '.monthnav .navbtn:not(:disabled):not(#_),.monthnav .ssbtn:not(#_){background:#a8a8ae!important;color:#1c1c1e!important;border-color:transparent!important}';
  FRAME.home += '.grid{gap:12px!important}.app{border-radius:16px!important}';
  FRAME.kakeibo += '.monthnav .navbtn:not(#_),.monthnav .ssbtn:not(#_),.navbtn:not(#_),.ssbtn:not(#_){' + IB + '}';
  FRAME.kondate += '#moreBtn{' + IB + '}';
  FRAME.squat += '#btnSettings{' + IB + '}';
  FRAME.sanpo += '#gear,#back{' + IB + '}';
  // 設定の印：どのアプリも同じ歯車・同じ大きさにする（作品鑑賞帳は自分の絵を持っているので、共通の絵に置きかえる）
  FRAME.sanpo += '#gear .mt-e-gear:not(#_):not(#_){width:22px!important;height:22px!important;display:block!important}#gear{display:inline-flex!important;align-items:center!important;justify-content:center!important}';
  FRAME.squat += '#btnSettings .mt-e-gear:not(#_):not(#_){width:22px!important;height:22px!important;display:block!important}#btnSettings{display:inline-flex!important;align-items:center!important;justify-content:center!important}';
  FRAME.sakuhin = (FRAME.sakuhin || '') + '.gearb svg{display:none!important}.gearb::before{content:"";flex:none;width:17px;height:17px;background:currentColor;-webkit-mask:' + IC(ICONS.gear) + ' center/contain no-repeat;mask:' + IC(ICONS.gear) + ' center/contain no-repeat}';
  // 消耗品帳：見出しを別の帯にするのをやめ、「見出し＋中身」を1つの枠にまとめる。角の丸みは 16、枠どうしのすき間は 12 にそろえる（2026-12-11・本人の指摘：丸みとすき間がばらばら、よく分からない枠がある、「1品」が縦になる）
  FRAME.shomo = '#view{gap:12px!important}#view > *{margin-top:0!important;margin-bottom:0!important}' +
    '.group{background-color:var(--surface)!important;border-radius:16px!important;padding:10px!important;gap:8px!important}' +
    '.group.whoblk{padding-left:10px!important}.subblk{display:grid!important;gap:6px!important}' +
    '.group ul.list{box-shadow:none!important;border:1px solid var(--line)!important;border-radius:12px!important;overflow:hidden}' +
    '.card,#isq{border-radius:16px!important}.cpgrid{gap:12px!important}.sbtn{border-radius:999px!important}' +
    '.group > h3,.whoh,.cath{display:flex!important;align-items:center!important;gap:8px!important;margin:0!important}' +
    '.group > h3 > span:first-child,.whoh .t,.cath .t{flex:1 1 auto!important;min-width:0!important}' +
    '.group > h3 .num,.whoh .num,.cath .num,.salesw,.cath .linkbtn{flex:none!important;white-space:nowrap!important}';
  // 読み込み中の見た目（全アプリ共通の決まり・2026-12-11 本人の希望）：「読み込んでいます…」の字や札は出さず、灰色の輪がぐるぐる回る絵を出す。
  //   各アプリが置いた「読み込み中」の札（字だけの .card / .empty / p.note / .loading）を見つけて、印（mt-loading）を付ける。画面にそれ1つだけなら、画面の真ん中に出す
  var loadT = 0, LOADRE = /^(データを|最新の内容を)?読み込(んでいます|み中(です)?)[…。.]*$/;
  function markLoading() {
    var els; try { els = document.querySelectorAll('.card,.empty,p.note,.loading,[data-mt-load]'); } catch (e) { return; }
    for (var i = 0; i < els.length && i < 400; i++) { var e = els[i];
      if (e.classList.contains('mt-loading') || e.firstElementChild) continue;
      var t = (e.textContent || '').trim(); if (t.length > 16 || !LOADRE.test(t)) continue;
      e.classList.add('mt-loading'); var alone = !!e.parentElement, sib = alone ? e.parentElement.children : [];   // ホームボタンなど shim が足した物（id が mt で始まる）は数えない
      for (var j = 0; j < sib.length; j++) if (sib[j] !== e && !/^mt/.test(sib[j].id || '') && !sib[j].hidden && (sib[j].textContent || '').trim()) alone = false;   // 字の無い物（ホームボタン・印）は数えない
      if (alone) e.classList.add('mt-loading-full'); e.setAttribute('role', 'status'); e.setAttribute('aria-label', '読み込み中'); }
    spinSync();
  }
  // 2026-12-11（2回目・本人の希望）: 灰色の輪はやめて、白っぽい弧（はしが丸い線）だけが回る絵にした。
  //   画面いっぱいの読み込みは、札の場所に頼らず、画面そのものの中央に置く（#mtSpin を html の直下に足す。実機で下に寄って見えたため）
  // 3回目（本人の希望）: 線を長く（円の半分弱）して円に見えるように。後ろは、だんだん小さく薄くなる点々（残像）
  var ARC = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' fill='none'><circle cx='20' cy='20' r='15' stroke='black' stroke-width='4.2' stroke-linecap='round' stroke-dasharray='56.3 38.0'/><circle cx='33.70' cy='13.90' r='2.1' fill='black' fill-opacity='0.85'/><circle cx='30.61' cy='9.39' r='1.8' fill='black' fill-opacity='0.65'/><circle cx='26.10' cy='6.30' r='1.5' fill='black' fill-opacity='0.45'/><circle cx='20.79' cy='5.02' r='1.2' fill='black' fill-opacity='0.30'/><circle cx='15.36' cy='5.73' r='0.9' fill='black' fill-opacity='0.18'/></svg>";   // 線は円の6割（215度）
  var ARCURL = 'url("data:image/svg+xml,' + encodeURIComponent(ARC) + '")';
  var LOADCSS = '@keyframes mtSpin{to{transform:rotate(360deg)}}' +
    '.mt-loading:not(#_){background:transparent!important;border:0!important;box-shadow:none!important;font-size:0!important;line-height:0!important;display:grid!important;place-items:center!important;min-height:72px!important;padding:0!important;margin:0!important}' +
    '.mt-loading-full:not(#_){min-height:0!important;height:0!important;visibility:hidden!important}' +
    '.mt-loading::after,#mtSpin::after{content:"";width:40px;height:40px;background:currentColor;-webkit-mask:' + ARCURL + ' center/contain no-repeat;mask:' + ARCURL + ' center/contain no-repeat;animation:mtSpin .85s linear infinite}' +
    '#mtSpin{position:fixed;left:0;right:0;top:0;bottom:0;display:grid;place-items:center;pointer-events:none;z-index:8;color:#d6d6db;padding-bottom:6vh;box-sizing:border-box}' +
    '@media (prefers-reduced-motion:reduce){.mt-loading::after,#mtSpin::after{animation-duration:2.4s}}';
  function spinSync() {
    var need = !!document.querySelector('.mt-loading-full'), sp = document.getElementById('mtSpin');
    if (need && !sp) { sp = document.createElement('div'); sp.id = 'mtSpin'; sp.setAttribute('role', 'status'); sp.setAttribute('aria-label', '読み込み中'); document.documentElement.appendChild(sp); }
    else if (!need && sp) sp.remove();
  }
  // 下から出る画面（シート）を、上の端を持って下へスワイプして閉じる（全アプリ共通・2026-12-11 本人の希望）。
  //   指について動き、90px より下まで引くか、すばやく払うと閉じる。足りなければ元の場所へ戻る。
  //   閉じ方は「後ろに見えている前の画面を押す」のと同じ（そのアプリの閉じる処理をそのまま呼ぶので、書きかけの確認なども同じに出る）。
  //   家計予算帳・消耗品帳は、アプリ自身が同じ動きを持っているので、ここでは何もしない
  // 左上の題（アプリの名前）を、入口の「生活改善帳」と同じ形で全アプリに出す（2026-12-11 本人の希望）。スマホ版だけ。
  //   決まり：いちばん上の段は「左＝題の枠（19px 太字・角8・高さ33・地は枠の灰色）／右＝ホームボタン」。アプリごとの道具（月送り・タブ・絞り込み）はその下の段から。
  //   題の左はしは、そのアプリの中身の枠の左はしにそろえる。題は中身といっしょに流れる（上に張り付かない）。
  //   作り直しで消えないよう、本物の要素ではなく、変わらない入れ物の ::before で出す。日々記録帳・さんぽは、もとからある h1 を同じ形にする。
  //   旅のしおりは入れていない：段を足すと iPhone 13 mini で1画面に収まらなくなるため（本人に相談中）
  // 日々記録帳の月の区切り（2026年11月）：横いっぱいの細い枠だったのを、字の長さの見出しにする（題の枠と同じ角8）。
  //   上は 16（前の月との切れ目。上の枠の下の余白 12 と重なって 16 になる）、下は 6（見出し→その月の枠）。枠どうしは 12 のまま
  var MONCSS = '.mon:not(#_){width:fit-content!important;padding:3px 10px!important;line-height:1.4!important;font-size:13px!important;margin:16px 0 6px!important;border-radius:8px!important;box-shadow:none!important;font-weight:700!important}';
  function titleCss() {
    if (APP === 'home') return '';
    var name = ''; APPS.forEach(function (a) { if (a[0] === FACE) name = a[1]; }); if (!name) return '';
    var SA = 'var(--mtsat,env(safe-area-inset-top,0px))', P = 'html:not(.pc) ';
    var BOX = 'box-sizing:border-box;height:33px;font-size:19px;font-weight:700;line-height:29px;letter-spacing:.02em;padding:2px 10px;border-radius:8px;white-space:nowrap;';
    if (LOOK) BOX = 'box-sizing:border-box;height:33px;font-size:25px;font-weight:800;line-height:33px;letter-spacing:.01em;padding:0 2px;border-radius:0;white-space:nowrap;';
    var T = 'content:"' + name + '";display:block;width:fit-content;' + BOX + 'background:' + (LOOK ? 'transparent' : 'var(--surface)') + ';color:#1c1c1e;flex:none;justify-self:start;align-self:flex-start;';
    var H = imp(BOX) + 'box-shadow:none!important;';
    var M = {
      kondate: P + 'main#app::before{' + T + '}' + P + 'main#app:not(#_):not(#_){padding-top:calc(' + SA + ' + 11px)!important}' + P + '.stkTop .h2row:not(#_){padding-right:0!important}',
      kakeibo: P + '#app.wrap::before{' + T + 'margin-top:1px}',
      shomo: P + '#app.wrap::before{' + T + 'margin-top:calc(' + SA + ' + 11px);margin-bottom:-6px}' + P + '#app #subnav .subtabs:not(#_){padding-right:16px!important}',
      sakuhin: P + '#app.wrap::before{' + T + 'margin-top:-3px}' + P + '#refreshBtn:not(#_){margin-right:0!important}' + P + '#app.wrap > .subrow:not(#_){padding-right:0!important}',
      squat: P + '#scr::before{' + T + 'margin:5px 0 0 8px}',
      hibi: P + '#app>header h1:not(#_){' + H + 'flex:none!important}' + P + '#app>header:not(#_){align-items:flex-start!important;padding-top:5px!important}',
      // 旅のしおり（本人が選んだ案B）：1段目＝題・あと◯日・ボタン、2段目＝旅の名前と日付の小さい枠。
      //   1画面に収める考え方を守るため、2段目は高さ24の細い段にしている（iPhone 13 mini で、はみ出し0を確認）
      shiori: (function () { var Q = P + '#top header'; return Q + ':not(#_){flex-wrap:wrap!important;row-gap:5px!important;column-gap:4px!important;margin-top:5px!important}' +
        Q + '::before{' + T + 'order:0;margin-right:auto}' + Q + ' #stamp:not(#_){order:1!important}' + Q + ' > div:not(#_){order:2!important}' +
        Q + ' #homeBtn:not(#_){order:3!important}' +
        Q + ' h1:not(#_){order:4!important;flex:0 1 auto!important;min-width:0!important;display:flex!important;gap:8px!important;align-items:baseline!important;font-size:13.5px!important;line-height:24px!important;height:24px!important;box-sizing:border-box!important;white-space:nowrap!important;overflow:hidden!important;box-shadow:none!important;border-radius:8px!important;padding:0 10px!important}' +
        Q + ' h1 #title:not(#_){display:inline!important;font-size:13.5px!important;overflow:hidden!important;text-overflow:ellipsis!important}' + Q + ' h1 #sub:not(#_){display:inline!important;font-size:11px!important;flex:none!important}'; })(),
      sanpo: P + '#ttl:not(#_){' + H + 'flex:0 1 auto!important;margin-right:auto!important;overflow:hidden!important;text-overflow:ellipsis!important}'
    };
    return M[FACE] || '';
  }
  // 下から出る入力画面が、iPhone で左右にぐらつくのを止める（2026-12-11 本人の報告：旅のしおりの「予定を直す」）。
  //   iPhone の日付・時刻の入力らんは、決まった幅より細くならず、2つ並べると画面からはみ出す。はみ出すと画面が横にも動いて、ぐらぐらする。
  //   → 入力らんが列の幅まで細くなれるようにし、画面は横に動かないようにする（全アプリ共通）
  var DLGFIX = 'dialog:not(#_),.sheet:not(#_),.sheet-body:not(#_){overflow-x:hidden!important;overscroll-behavior:contain!important}' +
    'dialog label,dialog div,dialog form,.sheet label,.sheet-body label{min-width:0!important}' +
    'dialog input,dialog select,dialog textarea,.sheet input,.sheet select,.sheet textarea,.sheet-body input,.sheet-body select,.sheet-body textarea{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}' +
    'input[type=date]:not(#_),input[type=time]:not(#_),input[type=month]:not(#_){-webkit-appearance:none!important;appearance:none!important;min-width:0!important;max-width:100%!important;min-height:38px;text-align:left!important}' +
    'input::-webkit-date-and-time-value{text-align:left!important;margin:0!important}';
  // ---- 下から出る画面（2026-12-13 本人の希望・iPhoneのカレンダーの予定の画面と同じ形）：
  //   開くときは下から一気にすべり上がり、閉じるときは下へすべり落ちる。左上に白い丸の×。角は大きく丸く。
  //   ×は各アプリの「背景を押して閉じる」と同じ動き（入力中なら確かめる）。下の「閉じる」は×と同じなので出さない

  // 2026-12-13：時計の所を透明（black-translucent）にしたら、iPhoneが画面の高さを時計の分だけ短く測り、下に固定したボタンが浮いた。
  // 2026-12-13：iOS 26 の不具合。ホーム画面から開くと、アプリが描ける場所が時計の分だけ短くなる（下のボタンが浮く）。
  //   ページの高さを画面いっぱい（100vh）にすると、iOSが描ける場所を画面の下まで広げ直す（github.com/LivingSparks10/ios-pwa-status-bar-gap）
  (function () { var st = document.createElement('style'); st.id = 'mtVhFix'; st.textContent = '@media (display-mode: standalone),(display-mode: fullscreen){html.mtTL{height:100vh!important}}'; (document.head || document.documentElement).appendChild(st); })();
  function sheetLook() {
    var OPEN = 'dialog[open]:not(#big):not(.mtShC),.sheet-wrap:not([hidden]):not(.top):not(.mtShC) > .sheet,#sheet:not([hidden]):not(.mtShC) > .sheet-body,.modal.on:not(.mtShC) > .sheet,.ov:not([hidden]):not(.mtShC) > .sheet';
    var CLS = {
      kakeibo: '[data-act="close"]', shomo: '[data-act="close"]', shiori: '[data-act="close"]', hibi: '[data-a="close"]', squat: '#sClose', sanpo: '[data-x="close"]',
      kondate: '#akX,#alX,#cClose,#catClose,#jobX,#moX,#moreX,#nClose,#pkX,#rClose,#rlClose,#sClose,#sgClose,#siClose,#slClose,#tClose,#tdClose,#vsClose,#wcClose,#wsClose,#xClose,#pmQc,.bkpx'
    }[FACE] || '';
    var P = 'html:not(.pc) .mtShP' + TN;
    var css = '@keyframes mtShIn{from{transform:translateY(105%)}}@keyframes mtShBg{from{opacity:0}}@keyframes mtShBc{from{background-color:transparent}}' +
      OPEN.split(',').map(function (s) { return 'html:not(.pc) ' + s; }).join(',') + '{animation:mtShIn .42s cubic-bezier(.32,.72,0,1)!important}' +
      'html:not(.pc) dialog[open]:not(#big)::backdrop,html:not(.pc) .sheet-wrap:not([hidden]) > .sheet-bg,html:not(.pc) #sheet:not([hidden]) > .sheet-bg{animation:mtShBg .3s ease-out}' +
      'html:not(.pc) .modal.on,html:not(.pc) .ov:not([hidden]){animation:mtShBc .3s ease-out}' +
      // 2026-12-13（本人が決めた）：後ろを暗くする濃さと色を、全アプリで黒の35%にそろえる
      'html:not(.pc) dialog::backdrop,html:not(.pc) .sheet-wrap > .sheet-bg,html:not(.pc) #sheet > .sheet-bg,html:not(.pc) .modal.on,html:not(.pc) .ov:not([hidden]),html:not(.pc) #csbk{background-color:rgba(0,0,0,.35)!important;background-image:none!important}' +
      P + '{border-top-left-radius:34px!important;border-top-right-radius:34px!important;padding-top:0!important}' +
      P + ' > .sheet-grip,' + P + ' > .grab{display:none!important}' +
      // 2026-12-13（本人の希望）：上の真ん中に、つかんで上下に動かせると分かる横線（iPhone の地図アプリと同じ）
      '.mtShG{display:none}html:not(.pc) .mtShP > .mtShG' + TN + '{display:block;position:sticky;top:0;height:0;margin:0;padding:0;border:0;z-index:31;pointer-events:none}html:not(.pc) .mtShP > .mtShG' + TN + '::after{content:"";position:absolute;left:50%;top:6px;width:36px;height:5px;margin-left:-18px;border-radius:3px;background:rgba(60,60,67,.3)}' +
      '.mtShX{display:none}html:not(.pc) .mtShP > .mtShX' + TN + '{position:sticky;top:12px;z-index:30;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:0;min-height:0;margin:12px -6px 10px auto;padding:0;border-radius:50%;background:#fff;border:.5px solid rgba(0,0,0,.1);box-shadow:0 2px 10px rgba(0,0,0,.12);color:#1c1c1e;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      'html:not(.pc) .mtShP > .mtShX' + TN + ':active{opacity:1!important;background:#fff!important}.mtShX svg{width:19px;height:19px;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;fill:none;transition:opacity .25s}.mtShX.dn svg{opacity:.2;transition:opacity .12s}';
    if (CLS) {
      var L = CLS.split(','), IN = function (s) { return L.map(function (x) { return P + ' ' + s.replace(/@/g, x.trim()); }).join(','); };
      css += IN('@:not(.flok):not(#fok)') + '{display:none!important}' +   // フィルタの ✓（.flok／#fok）は閉じるボタンを兼ねていても隠さない
        // 「閉じる」と並んでいた物は、空いた分を分け合う。「閉じる」だけの段は消す
        IN(':is(div,footer,p,nav):has(> @):not(:has(> :not(button,a,@)))') + '{display:flex!important;gap:8px!important}' +
        IN(':is(div,footer,p,nav):has(> @):not(:has(> :not(button,a,@))) > :not(@)') + '{flex:1 1 0!important;min-width:0!important}' +
        IN(':is(div,footer,p,nav):has(> @):not(:has(> :not(@)))') + '{display:none!important}';
    }
    var st = document.createElement('style'); st.id = 'mtShCss'; st.textContent = css; document.head.appendChild(st);
    var XSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    function leave(p) {
      if (p.matches('dialog')) { var ev = new Event('cancel', { cancelable: true }); p.dispatchEvent(ev); if (!ev.defaultPrevented && p.open) p.close(); return; }
      var bg = p.parentElement && p.parentElement.querySelector(':scope > .sheet-bg'), tgt = bg || p.parentElement; if (!tgt) return;
      var ce = new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 1, clientY: 1, view: window }); ce.mtOwn = true; tgt.dispatchEvent(ce);
    }
    function look() {
      if (document.documentElement.classList.contains('pc')) return;
      var H = window.innerHeight;
      document.querySelectorAll(OPEN).forEach(function (p) {
        var r = p.getBoundingClientRect(), ok = r.height > 0 && r.bottom >= H - 3 && (r.top >= 40 || r.bottom - r.height >= 40);
        if (!ok) { p.classList.remove('mtShP'); return; }
        p.classList.add('mtShP');
        var g0 = p.querySelector(':scope > .mtShG'); if (!g0) { g0 = document.createElement('i'); g0.className = 'mtShG'; g0.setAttribute('aria-hidden', 'true'); }
        if (p.firstElementChild !== g0) p.insertBefore(g0, p.firstChild);
        // 2026-12-15（本人の希望・全アプリ共通）：フィルタの画面は、iPhoneのメールと同じく右上の ✓ だけ。左上の × は出さない（閉じるのは ✓・背景・下へスワイプ）
        if (p.querySelector('#fok,.flok')) { var ox = p.querySelector(':scope > .mtShX'); if (ox) ox.remove(); return; }
        var x = g0.nextElementSibling; if (x && x.classList.contains('mtShX')) return;
        var b = p.querySelector(':scope > .mtShX'); if (b) { p.insertBefore(b, g0.nextSibling); return; }
        b = document.createElement('button'); b.type = 'button'; b.className = 'mtShX'; b.setAttribute('aria-label', '閉じる'); b.innerHTML = XSVG;
        b.addEventListener('pointerdown', function () { b.classList.add('dn'); });
        ['pointerup', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { setTimeout(function () { b.classList.remove('dn'); }, 200); }); });
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); leave(p); });
        p.insertBefore(b, g0.nextSibling);
      });
    }
    var lt = 0; function lookSoon() { if (!lt) lt = requestAnimationFrame(function () { lt = 0; look(); }); }
    document.addEventListener('scroll', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('mtShP')) t.__mtY = t.scrollTop; }, true);
    function shut(w, removed) {
      if (document.documentElement.classList.contains('pc') || w.classList.contains('mtShC')) return;
      var dlg = w.tagName === 'DIALOG', p = dlg ? w : w.querySelector(':scope > .sheet, :scope > .sheet-body');
      if (!p || !p.classList.contains('mtShP')) return;
      var c = w.cloneNode(true); c.classList.add('mtShC'); c.setAttribute('aria-hidden', 'true'); try { c.inert = true; } catch (e) { }
      if (removed) { c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); }); }
      c.removeAttribute('hidden'); if (c.classList.contains('modal')) c.classList.add('on');
      c.style.pointerEvents = 'none'; c.style.zIndex = '2147482000';
      var bk = null;
      if (dlg) { c.setAttribute('open', ''); c.style.margin = getComputedStyle(w).margin; bk = document.createElement('div'); bk.className = 'mtShC'; bk.style.cssText = 'position:fixed;inset:0;z-index:2147481999;pointer-events:none;background:rgba(0,0,0,.3);transition:opacity .3s ease'; }
      if (removed || !w.parentNode) document.body.appendChild(c); else w.parentNode.insertBefore(c, w.nextSibling);
      if (bk) c.parentNode.insertBefore(bk, c);
      var cp = dlg ? c : c.querySelector(':scope > .sheet, :scope > .sheet-body'); if (!cp) { c.remove(); if (bk) bk.remove(); return; }
      cp.style.animation = 'none'; cp.scrollTop = p.__mtY || 0;
      var cbg = dlg ? bk : c.querySelector(':scope > .sheet-bg');
      void cp.offsetWidth;
      cp.style.transition = 'transform .34s cubic-bezier(.32,.72,0,1)'; cp.style.transform = 'translateY(105%)';
      if (cbg) { cbg.style.animation = 'none'; cbg.style.transition = 'opacity .3s ease'; cbg.style.opacity = '0'; }
      else { c.style.animation = 'none'; c.style.transition = 'background-color .3s ease'; c.style.backgroundColor = 'transparent'; }
      setTimeout(function () { c.remove(); if (bk) bk.remove(); }, 380);
    }
    try {
      new MutationObserver(function (recs) {
        recs.forEach(function (r) {
          var el = r.target;
          if (r.type === 'attributes' && el.nodeType === 1) {
            if (r.attributeName === 'open' && el.tagName === 'DIALOG' && r.oldValue !== null && !el.open) shut(el);
            else if (r.attributeName === 'hidden' && r.oldValue === null && el.hidden && el.matches('.sheet-wrap:not(.top),#sheet,.ov')) shut(el);
            else if (r.attributeName === 'class' && el.classList.contains('modal') && /(^|\s)on(\s|$)/.test(r.oldValue || '') && !el.classList.contains('on')) shut(el);
          } else if (r.type === 'childList') r.removedNodes.forEach(function (n) { if (n.nodeType === 1 && n.classList.contains('ov') && !n.hidden) shut(n, true); });
        });
        lookSoon();
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden', 'class'], attributeOldValue: true });
    } catch (e) { }
    look(); setTimeout(look, 450);
  }
  function sheetSwipe() {
    if (FACE === 'kakeibo' || FACE === 'shomo') return;
    var P = null, y0 = 0, x0 = 0, dy = 0, t0 = 0, on = false, moved = false;
    function panelOf(t) {
      if (!t || !t.closest) return null;
      var c = t.closest('.sheet-body,.sheet,dialog[open],#mtHelp > div');
      if (!c) return null;
      if (c.matches('.sheet') && c.querySelector('.sheet-body')) return null;   // 献立：.sheet は外わく、.sheet-body が中身
      if (c.classList.contains('ms')) return null;   // 献立の食事の画面（マップ形）は、自分で引く動きを持つ
      var r = c.getBoundingClientRect(), H = window.innerHeight;
      if (r.bottom < H - 3 || r.top < 40) return null;   // 下に付いていて、上に前の画面が見えている物だけ
      return c;
    }
    function closeIt(p) {
      var d = p.matches('dialog') ? p : p.closest('dialog[open]'), tgt = d;
      if (!tgt) { var bg = p.parentElement && p.parentElement.querySelector(':scope > .sheet-bg'); tgt = bg || p.parentElement; }
      if (tgt) { var ce = new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 1, clientY: 1, view: window }); ce.mtOwn = true; tgt.dispatchEvent(ce); }
    }
    function reset(p) { p.style.transition = ''; p.style.transform = ''; }
    function mv(e) {
      if (!P) return; var t = e.touches[0], ddx = t.clientX - x0; dy = t.clientY - y0;
      if (!on) { if (Math.abs(dy) < 8 && Math.abs(ddx) < 8) return; if (dy <= 0 || Math.abs(ddx) > Math.abs(dy)) { end0(); return; } on = true; P.style.transition = 'none'; }
      if (e.cancelable) e.preventDefault();
      moved = true; P.style.transform = 'translateY(' + Math.max(0, dy) + 'px)';
    }
    function end0() { document.removeEventListener('touchmove', mv, { passive: false }); document.removeEventListener('touchend', up, true); document.removeEventListener('touchcancel', up, true); if (P && !on) P = null; }
    function up() {
      var p = P, did = on; end0(); P = null; on = false; if (!p || !did) return;
      var fast = dy > 40 && (Date.now() - t0) < 260;
      if (dy > 90 || fast) {
        p.style.transition = 'transform .16s ease-in'; p.style.transform = 'translateY(100%)';
        setTimeout(function () { closeIt(p); setTimeout(function () { reset(p); }, 60); }, 150);
      } else { p.style.transition = 'transform .18s ease-out'; p.style.transform = 'translateY(0)'; setTimeout(function () { reset(p); }, 200); }
      // 引いた後に指を離した所の「押した」は、ボタンに伝えない
      var stop = function (ev) { if (ev.mtOwn) return; ev.stopPropagation(); ev.preventDefault(); };   // 自分が出した「後ろを押す」は通す document.addEventListener('click', stop, true); setTimeout(function () { document.removeEventListener('click', stop, true); }, 350);
    }
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || P) return;
      var p = panelOf(e.target); if (!p) return;
      var t = e.touches[0], r = p.getBoundingClientRect();
      if (t.clientY - r.top > 64 || p.scrollTop > 0) return;   // 上の端（64px）を持ったときだけ
      if (e.target.closest('input,textarea,select,[contenteditable]')) return;
      P = p; y0 = t.clientY; x0 = t.clientX; dy = 0; t0 = Date.now(); on = false; moved = false;
      document.addEventListener('touchmove', mv, { passive: false }); document.addEventListener('touchend', up, true); document.addEventListener('touchcancel', up, true);
    }, { passive: true, capture: true });
  }
  // 色の決まり（お試し）：グラフや印の色（各アプリの中の色の表）を、くすみ色に入れかえる
  function palJs() {
    if (!PAL || APP !== 'kakeibo') return;
    var M = { '#4f9a7c': '#7fa3a3', '#cf8a3c': '#9a8dae', '#2a9d8f': '#a39c90', '#de819d': '#b58e92', '#5b8dd0': '#8c9ab3', '#b38f22': '#c4bfb7', '#9a97a8': '#c7c7cc', '#2f7a5f': '#5f8585', '#c49a2c': '#b0b8c8', '#8a80b0': '#b9b2c8', '#6fbf98': '#a9c4c4' };   // 分類の色。セージ・ベージュ・からしは使わない
    var swap = function (v) { return typeof v === 'string' && M[v.toLowerCase()] || v; };
    var G = g('GCOL'); if (G) Object.keys(G).forEach(function (k) { G[k] = swap(G[k]); });
    var T = g('TAXCOL'); if (T) Object.keys(T).forEach(function (k) { T[k] = swap(T[k]); });
    var I = g('INC_PAL'); if (I) for (var i = 0; i < I.length; i++) I[i] = swap(I[i]);
    var C = g('CWHO'); if (C) C.forEach(function (x) { x[2] = swap(x[2]); });
    var S = g('S'), R = g('render'); if (APP === 'kakeibo' && S && S.ready >= 2 && R) try { R(); } catch (e) { }
  }
  // 2026-12-12: 共通の見た目（字の大きさ・色など）は、ページを読み終わってから当てていたので、アプリを切り替えた直後に、元の小さめの字で一瞬描かれてから大きくなり、ぐらついて見えた。
  //   <body> ができた瞬間（<head> の見た目を全部読んだあと＝今までと同じ順番）に当てる
  function earlyStyle() {
    if (document.getElementById('mtBase') || !document.head) return;
    var stl = document.createElement('style'); stl.id = 'mtBase'; stl.textContent = lk(UICSS + (APP === 'home' ? '' : RAILCSS + (RAILFIX[APP] || '')) + (FIXCSS[APP] || '') + (FACE !== APP && FIXCSS[FACE] || '') + (SHAPE[FACE] || '') + (TABCSS[FACE] || '') + (HOMEPOS[FACE] || '') + (FRAME[FACE] || '') + LOADCSS + EMCSS + EMVAR + DLGFIX + titleCss() + (FACE === 'hibi' ? MONCSS : '')); document.head.appendChild(stl);
    try { lookA(); } catch (e) { }
    try { fadeIn(); } catch (e) { }
    try { fadeNav(); } catch (e) { }
  }
  // 2026-12-13（本人の希望・設定アプリの開き方のように）: アプリを開いたとき・切り替えたとき、中身をばらばらに出さず、そろうまで隠しておいて、まとめてふわっと出す。
  //   そろった＝「読み込み中」の札が無く、画面が 0.15 秒動かなくなったとき。上のアプリの一覧（#mtTop）と上の帯は隠さない。
  //   2026-12-13（本人の希望）: 待っている間も、読み込み中の輪（#mtSpin）は出さない（ぐるぐるせず、そろったらふわっと出すだけ）
  //   何かがおかしくても 5 秒たったら必ず出す
  // 2026-12-13（本人の希望）: アプリの中で画面を切り替えたとき（押した・戻った直後に、画面の大きな部分の中身が別の物に入れ替わったとき）も、
  //   新しい中身がそろうまで隠して、まとめてふわっと出す。チェックを付けたなど、同じ画面の書き直し（中身の始まりが同じ）や、入力中は何もしない
  function fadeNav() {
    if (!window.matchMedia || matchMedia('(prefers-reduced-motion:reduce)').matches || !document.body || !document.body.animate) return;
    var armT = 0, held = [], snap = null;
    // 押した瞬間（アプリが画面を変える前）に、大きな入れ物が見えているかを覚えておく（ページ全体の印で画面を切り替えるアプリのため）
    function boxes() { var out = [], k = document.body.children; for (var i = 0; i < k.length; i++) { var e = k[i]; if (/^mt/.test(e.id || '') || /^(SCRIPT|STYLE|LINK)$/.test(e.tagName)) continue; out.push(e); var k2 = e.children; for (var j = 0; j < k2.length && j < 40; j++) out.push(k2[j]); } return out; }
    function arm(e) { if (e && e.isTrusted === false) return; armT = Date.now(); snap = null; try { snap = new Map(); boxes().forEach(function (b) { snap.set(b, b.getClientRects().length > 0); }); } catch (x) { snap = null; } }
    document.addEventListener('click', arm, true); window.addEventListener('popstate', arm); window.addEventListener('hashchange', arm);
    function norm(t) { return (t || '').replace(/[\s\d,.:\/+\-−%円¥（）()]+/g, '').slice(0, 24); }
    function txt(list) { var t = ''; for (var i = 0; i < list.length && t.length < 200; i++) { var n = list[i]; if (n.nodeType === 1 && /^mt/.test(n.id || '')) continue; t += n.textContent || ''; } return t; }
    function inMt(el) { for (var e = el; e && e !== document.body; e = e.parentElement) if (/^mt/.test(e.id || '')) return true; return false; }
    var mo = new MutationObserver(function (ms) { cb(ms); });
    function cb(ms) {
      var now = Date.now(); if (now - armT > 600) return;
      if (document.documentElement.classList.contains('mtFade') || document.documentElement.classList.contains('mtVT')) return;
      var ae = document.activeElement; if (ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)) return;
      var by = new Map();
      ms.forEach(function (m) { var el = m.target; if (el.nodeType !== 1 || inMt(el)) return;
        var g = by.get(el); if (!g) { g = { o: '', n: '', rem: [], add: [] }; by.set(el, g); }
        if (m.type === 'childList') { g.o += txt(m.removedNodes); g.n += txt(m.addedNodes);
          m.removedNodes.forEach(function (n) { if (n.nodeType === 1) g.rem.push(n); }); m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !/^mt/.test(n.id || '')) g.add.push(n); }); }
        else if (m.attributeName === 'hidden' && m.oldValue !== null && !el.hidden) { g.n += el.textContent || ''; g.show = true; } });
      if (snap && ms.some(function (m) { return m.type === 'attributes' && m.attributeName !== 'hidden'; })) {   // ページ全体の印が変わった：前は隠れていて、今は見える入れ物
        snap.forEach(function (was, b) { if (!was && b.isConnected && b.getClientRects().length && (b.textContent || '').trim().length >= 20) { var g = by.get(b) || { o: '', n: '', rem: [], add: [] }; g.show = true; g.n = 'x'.repeat(20); by.set(b, g); } }); snap = null; }
      var cands = [];
      by.forEach(function (g, el) { if (g.n.trim().length < 20) return; if (!g.show && norm(g.o) === norm(g.n)) return; cands.push(el); });
      cands = cands.filter(function (el) { return !cands.some(function (o) { return o !== el && o.contains(el); }) && !held.some(function (h) { return h.el === el || h.el.contains(el); }); });
      if (!cands.length) return;
      // 入れ替わった中身のうち、前と字が変わった部分だけをふわっとさせる（押した日付の帯・下のボタンなど、変わらない部分はそのまま）
      var pieces = [];
      cands.forEach(function (el) { var g = by.get(el);
        if (g.show || !g.add.length) { pieces.push(el); return; }
        if (!g.rem.length) { pieces = pieces.concat(g.add); return; }
        g.add.forEach(function (n, i) { var o = g.rem[i]; if (!o || o.textContent !== n.textContent) pieces.push(n); }); });
      var vw = innerWidth, vh = innerHeight, area = 0;
      pieces = pieces.filter(function (el) { if (!el.isConnected) return false; var cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.display === 'none') return false;
        var r = el.getBoundingClientRect(); area += Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)); return true; });
      if (!pieces.length || area < vw * vh * 0.2) return;
      // 2026-12-13（本人の指摘：行き来の反応が遅い）: そろうのを待たずに、出した瞬間から短くふわっと（待つ時間をなくし、0.18秒 → 0.14秒）
      held = held.filter(function (h) { return now - h.t < 160; });
      pieces.forEach(function (el) { try { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' }); held.push({ el: el, t: now }); } catch (e) { } });
    }
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    new MutationObserver(function (ms) { cb(ms); }).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  }
  function fadeIn() {
    // 2026-12-13（本人の希望）: 上と下のボタン（上のアプリの一覧・‹ › の段・下のボタン）は先に出し、中身だけを後からふわっと出す。
    //   中身の上に地と同じ色の幕（#mtVeil）をかぶせ、そろったら幕をうすくして消す。前に出ている物（固定のボタンなど）は幕より上なので、すぐ見える
    var R = document.documentElement;
    var st = document.createElement('style'); st.id = 'mtFadeCss';
    st.textContent = 'html.mtFade #mtSpin{display:none!important}' +
      '#mtVeil{position:fixed;left:0;right:0;top:0;bottom:0;z-index:1;pointer-events:none;transition:opacity .2s ease-out}' +
      'html.mtFade .calbar' + TN + '{z-index:3!important}';
    document.head.appendChild(st); R.classList.add('mtFade');
    var bg = '#f2f2f7';
    try { var cs = getComputedStyle(document.body).backgroundColor; if (cs && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs)) bg = cs; else { cs = getComputedStyle(R).backgroundColor; if (cs && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs)) bg = cs; } } catch (e) { }
    var veil = document.createElement('div'); veil.id = 'mtVeil'; veil.setAttribute('aria-hidden', 'true'); veil.style.background = bg; document.body.appendChild(veil);
    var t0 = Date.now(), last = Date.now(), done = false, mo = null;
    function show() { if (done) return; done = true; try { mo && mo.disconnect(); } catch (e) { }
      R.classList.remove('mtFade'); veil.style.opacity = '0'; setTimeout(function () { veil.remove(); }, 260); try { performance.mark('mtShow'); } catch (e) { } }   // 出るまでの時間を測れるように印をつける
    setTimeout(show, 5000);
    try { mo = new MutationObserver(function () { last = Date.now(); }); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) { }
    (function tick() { if (done) return; var now = Date.now();
      var loading = document.querySelector('.mt-loading,.mt-loading-full,#mtSpin');
      var txt = 0; try { var k = document.body.children; for (var i = 0; i < k.length && txt < 10; i++) if (!/^mt/.test(k[i].id || '')) txt += (k[i].textContent || '').trim().length; } catch (e) { }
      var ready = !loading && txt >= 10 && now - last >= 40;   // 画像は待たない（あとから出てよい・2026-12-13 本人）
      // 2026-12-14（本人の画面収録）: 字の形（BIZ UDPゴシック）が届く前に出すと、行の字だけ消えてアイコンだけ見えた。字の形がそろうまで待つ（4秒まで）
      // 2026-12-15（本人の指摘：ゲーム風だと家計予算帳が出るのが遅い）: ゲーム風はドットの字（DotGothic16）だけを使うので、BIZ UDPゴシックは読みこまれない。
      //   それを待ち続けて、毎回4秒の待ち切れで出ていた。ゲーム風のときは、ドットの字を待つ
      try { var FN = R.classList.contains('retro') ? ['16px "DotGothic16"'] : [];
        if (ready && document.fonts && FN.some(function (f) { return !document.fonts.check(f); })) ready = false; } catch (e) { }
      if (ready || now - t0 > 4000) show(); else setTimeout(tick, 20); })();
  }
  // ---- 角の丸みの決まり（2026-12-14 本人の希望・全アプリ共通）: 枠の中の枠やボタンの角は「外の角の丸み − すき間」にする ----
  //   同じ丸み（外16・中12など）にすると、角の所だけすき間が広がって「なんか変」に見える。画面ができるたびに、新しく出た物だけ測ってそろえる。
  //   両端が半円の丸いボタンはそのまま（形の決まり：ボタンは丸）。外の枠に切られている物（すき間0で外が overflow:hidden）もそのまま
  function concentric() {
    if (window !== window.top || APP === 'home') return;
    var seen = new WeakSet(), seenS = new WeakSet(), T = 0, R = document.documentElement;
    var SP = [['paddingTop', 'padding-top'], ['paddingBottom', 'padding-bottom'], ['paddingLeft', 'padding-left'], ['paddingRight', 'padding-right'], ['marginTop', 'margin-top'], ['marginBottom', 'margin-bottom'], ['rowGap', 'row-gap'], ['columnGap', 'column-gap']];
    var KS = [['borderTopLeftRadius', 'border-top-left-radius', 0, 0], ['borderTopRightRadius', 'border-top-right-radius', 1, 0], ['borderBottomLeftRadius', 'border-bottom-left-radius', 0, 1], ['borderBottomRightRadius', 'border-bottom-right-radius', 1, 1]];
    var vis = function (cs) { var bg = cs.backgroundColor; return (bg && bg !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(bg)) || parseFloat(cs.borderTopWidth) > 0 || (cs.boxShadow && cs.boxShadow !== 'none'); };
    var pass = function () { T = 0;
      var all = document.body.querySelectorAll('*'), n = 0;
      // 余白の決まり（2026-12-14 本人の希望）: 字や枠のまわりのすき間は 4 の倍数（4・8・12・16…）。3 以上の半端な数は近い 4 の倍数へ（ちょうど真ん中は小さい方）。
      //   1〜2 の細かいすき間と、横の外側の余白（左右の中央寄せなど）はそのまま。先に全部読んでから書く（読み書きを交互にしない）
      var W = [];
      for (var j = 0; j < all.length && j < 6000; j++) { var e = all[j]; if (seenS.has(e)) continue; seenS.add(e);
        try { if (e.closest('#mtTop,#mtNav,#mtNavM,#mtTopM,#mtVeil,#mtSlide')) continue;
          var c = getComputedStyle(e); if (c.display === 'none' || c.display === 'inline') continue;
          SP.forEach(function (p) { var v = parseFloat(c[p[0]]); if (!(v >= 3)) return; var q = Math.ceil(v / 4 - 0.5) * 4; if (Math.abs(q - v) > 0.3) W.push([e, p[1], q]); });
        } catch (x) { } }
      for (var w = 0; w < W.length; w++) W[w][0].style.setProperty(W[w][1], W[w][2] + 'px', 'important');
      for (var i = 0; i < all.length && n < 4000; i++) { var el = all[i]; if (seen.has(el)) continue; n++;
        try {
          if (el.closest('#mtTop,#mtNav,#mtNavM,#mtTopM,#mtVeil')) { seen.add(el); continue; }
          var cs = getComputedStyle(el); if (cs.display === 'none') continue; if (!vis(cs)) { seen.add(el); continue; }
          var r = el.getBoundingClientRect(); if (!r.width && !r.height) continue; seen.add(el); if (r.width < 8 || r.height < 8) continue;
          var half = Math.min(r.width, r.height) / 2;
          var A = el.parentElement, ac = null; while (A && A !== document.body) { ac = getComputedStyle(A); if (vis(ac)) break; A = A.parentElement; } if (!A || A === document.body) continue;
          var ar = A.getBoundingClientRect(), bw = parseFloat(ac.borderTopWidth) || 0;
          KS.forEach(function (k) {
            var ro = Math.min(parseFloat(ac[k[0]]) || 0, ar.width / 2, ar.height / 2) - bw; if (ro <= 2) return;
            var gx = k[2] ? ar.right - bw - r.right : r.left - ar.left - bw, gy = k[3] ? ar.bottom - bw - r.bottom : r.top - ar.top - bw;
            if (gx < -0.5 || gy < -0.5 || gx >= ro || gy >= ro) return;
            var g = Math.max(0, Math.min(gx, gy)); if (g < 1 && ac.overflow !== 'visible') return;
            var ri = Math.min(parseFloat(cs[k[0]]) || 0, half); if (ri >= half - 1 && ri > 0) return;   // 丸いボタン
            var want = Math.max(0, Math.round(ro - g)); if (Math.abs(ri - want) <= 2) return;
            el.style.setProperty(k[1], want + 'px', 'important');
          });
        } catch (e) { }
      }
      if (n >= 4000) T = setTimeout(pass, 0);
    };
    // 2026-12-14: 画面に出たあとで形が動いて見えた（本人の指摘）。新しい物が足された直後、iPhoneが描く前（同じ流れの中）にそろえる
    var kick = function () { if (T) clearTimeout(T); pass(); };
    try { new MutationObserver(kick).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    window.addEventListener('load', kick); kick();
  }
  // ---- unslop の直し（2026-12-14 本人の希望・消耗品帳だけ）。お試しで見て、7つ全部を本番にした ----
  //   スキル unslop の点検で見つけた7つ：2人の札の色の地・青い棒・青い印・行ごとの丸いボタン3つ・使い道の🛒とだいだいの枠・長いくり返しの説明・急ぎの行の字全体の色
  function unslopTry() {
    try { localStorage.removeItem('mtUnslop'); } catch (e) { }
    if (FACE !== 'shomo') return;
    var R = document.documentElement; R.classList.add('unslop');
    var U = 'html.unslop' + new Array(16).join(':not(#_u)') + ' ';
    var css = [
      // 1. 2人の札：地は白、数字だけ大きく濃く、補う字は灰色
      U + '.ptile{background:#fff!important;color:#1c1c1e!important;box-shadow:none!important}',
      U + '.ptile .ptn{color:#1c1c1e!important;font-weight:700!important}',
      U + '.ptile .ptl,' + U + '.ptile .pts{color:#6e6e73!important;font-weight:400!important}',
      // 4. 行ごとのボタン：「買った」だけ札、ほかは字だけ
      U + '.ibtns .sbtn.ghost2{background:none!important;box-shadow:none!important;border:0!important;color:#6e6e73!important;padding-left:4px!important;padding-right:4px!important}',
      // 5. 使い道：🛒は灰色の線の印、お知らせは白い地に灰色の字
      U + '.htw{color:#8e8e93!important}',
      U + '.htwait{background:#fff!important;border:0!important;color:#3a3a3c!important}',
      U + '.htwait .mt-e{background-color:#8e8e93!important}',
      // 7. 急ぎの行：行の地と字全体の色をやめ、なくなる日だけ茶色
      U + '.lowst{background:#fff!important}',
      U + '.lowst .ibtn .sub{color:#8a8a8e!important}',
      U + '.lowst .ibtn .sub .lf{color:#b25e00!important;font-weight:600}'
    ].join('');
    var st = document.createElement('style'); st.id = 'mtUnslop'; st.textContent = css; (document.head || R).appendChild(st);
  }
  // ---- 印と棒の色（2026-12-14 本人の決まり・全アプリ共通）: 一覧の行の印と、進み具合の棒は灰色。青は押せる所・選んだ所だけ、赤は超えた・足りない所だけ ----
  function quietMarks() {
    if (window !== window.top) return;
    var U = 'html' + new Array(16).join(':not(#_q)') + ' ', G = '#8e8e93';
    var css = [
      U + '.hrow > i,' + U + '.hrow > svg.mt-ic{color:' + G + '!important}',                       // 作品鑑賞帳・消耗品帳のトップの一覧
      U + '.lrows > button > i,' + U + '.lrows > button > svg{color:' + G + '!important}',        // ニュースとレーニングのトップの一覧
      U + '.ln > .ic > .mt-e,' + U + '.ln > .mt-e{background-color:' + G + '!important;color:' + G + '!important}',      // 日々記録帳の行の印
      U + '.cpbar i{background:' + G + '!important}'                                               // 消耗品帳の進み具合の棒（足りない分の赤はそのまま）
    ].join('');
    var st = document.createElement('style'); st.id = 'mtQuiet'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  }
  // ---- 裏技：昔のゲーム風の見た目（2026-12-14 本人の希望・お試し・全アプリ） ----
  //   上のタブの長押しメニューで切り替え（この端末に覚える）。1990年代のゲームの雰囲気：明るい黄緑の地、濃い色の窓に太いクリーム色の枠、ドットの字。
  //   色あいは本人の好きなゲームの雰囲気（黄緑・黄土・うすい紫）を参考に自前で決めた。ゲームの絵・字・窓の模様は写さない。
  //   画面ができるたびに、新しく出た物だけ色を置きかえる（描く前に済ませる）。戻すときは開き直す
  var RETRO = false; try { RETRO = RS.getItem('mtRetro') === '1'; } catch (e) { }   // 全アプリで同じ（アプリごとの保存場所ではなく、共通の場所に覚える）
  var RETRO_IC = '<svg viewBox="0 0 8 8" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true" style="vertical-align:-3px;margin-right:8px;pointer-events:none"><path fill="#c8a020" d="M3 0h2v2h3v2h-1v1h1v3h-2v-1h-2v1h-2v-3h1v-1h-1v-2h3z"/><path fill="#101010" d="M2 3h1v1h-1zM5 3h1v1h-1z"/></svg>';
  function retroTheme() {
    if (!RETRO || window !== window.top) return;
    document.documentElement.classList.add('retro');
    // 2026-12-14（本人の希望）: もっとマザーっぽい色合いに。地はくすんだ赤（本人：マザー2は赤っぽい）、窓は黒に白い太い枠（角は少し丸く、外側に黒いふち）、字は白
    var PAGE = '#cf6a5c', WIN = '#101010', LINE = '#f8f8f8', INK = '#f8f8f8', MUTE = '#b4b4cc', ACC = '#f8d860', RED = '#ff8fb8', GRN = '#94ea7c', BRN = '#d99a5a';
    // 2026-12-14（本人が決めた色の決まり）: 地が赤なので、強調の2色は ふだんの「赤と青」→「ピンクと黄色」。黄色は押せる所・選んでいる所だけ、ピンクは急ぎ・超えた。
    //   緑（稼げた分）とオレンジ（積立などのプラス）は黄色とまざらないように少し暗め。強調の色は黒い窓の中だけで使い、赤い地の上にじかに置く字は白にする
    var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=DotGothic16&display=block'; document.head.appendChild(lk);
    var st = document.createElement('style'); st.id = 'mtRetro';
    st.textContent = 'html.retro,html.retro body{background:' + PAGE + '!important}' +
      'html.retro body,html.retro body *{font-family:"DotGothic16",monospace!important;letter-spacing:0!important}' +
      'html.retro *{box-shadow:none!important;text-shadow:none!important}' +
      'html.retro #topband{background:' + PAGE + '!important}' +
      'html.retro [data-rp=b]::before,html.retro [data-rp=a]::after{background:' + WIN + '!important;border:2px solid ' + LINE + '!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-sizing:border-box}' +
      'html.retro #mtTop nav,html.retro #mtTop nav::before{background:' + WIN + '!important;border:2px solid ' + LINE + '!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}html.retro #mtTop nav::before{inset:-2px!important}html.retro #mtTop nav button{color:' + INK + '!important}html.retro #mtTop nav button::before{border:0!important}html.retro #mtTop nav button.cur::before{background:' + ACC + '!important}html.retro #mtTop nav button.cur{color:' + WIN + '!important}' +   // スマホの形の上のアプリの並び（白い板だった）も窓に。今いるアプリは黄色
      'html.retro img{image-rendering:pixelated}html.retro svg path[stroke=none]{shape-rendering:crispEdges}';
    document.head.appendChild(st);
    // 2026-12-15（点検）: スクワットニュースの一覧は部品が約1万個あり、1つずつ色を調べると数秒かかった。一覧の行の中は、決まった色を書いた CSS でぬり、調べない
    var RSEL = FACE === 'squat' ? '*:not(#list > .row):not(#list > .row *)' : '*';
    if (FACE === 'squat') { var sq = document.createElement('style'); sq.textContent = 'html.retro .dot:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:' + ACC + '!important}html.retro #list > .row{background:' + WIN + '!important;border:2px solid ' + LINE + '!important;border-radius:8px!important}html.retro #list > .row *{color:' + INK + '!important}html.retro #list > .row .tm,html.retro #list > .row .ld{color:' + MUTE + '!important}html.retro #list > .row .rbg{background:' + WIN + '!important}html.retro #list > .row .fg{background:rgba(248,248,248,.12)!important}html.retro #list > .row .dot{background:' + MUTE + '!important}'; document.head.appendChild(sq); }
    var seen = new WeakSet();
    var rgb = function (c) { var m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(c || ''); if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
      m = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(c || ''); return m ? [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]] : null; };   // 家計予算帳の「トップ・ライフ」の札は color(srgb …) の書き方で、読めずに白いまま残っていた
    var lum = function (v) { return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255; };
    var RL = function (v) { var f = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]); };
    var CR = function (a, b) { var x = RL(a), y = RL(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var bgOf = function (e) { for (var p = e; p && p !== document.documentElement; p = p.parentElement) { var v = rgb(getComputedStyle(p).backgroundColor); if (v && v[3] > 0.4) return v; } return rgb('rgb(207, 106, 92)'); };
    var INKV = rgb('rgb(248, 248, 248)'), WINV = rgb('rgb(16, 16, 16)');
    // 字と地の見やすさ：字・線の絵・印の色が地と近すぎたら（2026-12-14 本人の指摘：黒い地に黒い字）、地が暗ければクリーム色、明るければ濃い紫にする
    var fixInk = function (e) {
      if (e.closest('#mtTop')) return;   // 上のアプリの並びは CSS で色を決めている
      var tg = e.tagName.toLowerCase(), isE = e.classList.contains('mt-e'), isS = tg === 'svg';
      var own = false; for (var k = e.firstChild; k; k = k.nextSibling) if (k.nodeType === 3 && k.nodeValue.trim()) { own = true; break; }
      if (!own && !isE && !isS && tg !== 'input' && tg !== 'textarea' && tg !== 'select') return;
      var cs = getComputedStyle(e), fg = rgb(isE ? cs.backgroundColor : cs.color); if (!fg) return;
      var bg = bgOf(isE ? e.parentElement : e); if (CR(fg, bg) >= 3.2) return;
      var to = RL(bg) < 0.25 ? INKV : WINV, col = 'rgb(' + to[0] + ',' + to[1] + ',' + to[2] + ')';
      if (CR(fg, bg) < 3.2) e.style.setProperty(isE ? 'background-color' : 'color', col, 'important');
    };
    var isBlue = function (v) { return v && v[2] > 200 && v[0] < 60 && v[1] > 90 && v[1] < 160; };
    var isRed = function (v) { return v && v[0] > 180 && v[1] < 90 && v[2] < 90; };
    var isGrn = function (v) { return v && v[1] > 110 && v[0] < 110 && v[2] < 110; };
    var isBrn = function (v) { return v && v[0] > 150 && v[1] > 80 && v[1] < 130 && v[2] < 60; };
    var RT = window.__mtRetro = { ms: 0, n: 0 };   // ゲーム風の色の置きかえにかかった時間（点検用）
    // 2026-12-15（中の画面の点検）: 大きな白い地を透明にしてよいのは、中に白い札を並べるだけの「地」のときだけ。
    //   献立買物帳の買い物リストのように、行をじかにのせた白い板まで透明にして、赤い地の上に行がばらばらに出ていた
    // 固定の板（下から出る画面・ポップアップ）の中にある物か。日々記録帳の絞りこみの見出しの板が透明になっていた（2026-12-15）
    var underFixed = function (e) { for (var p = e.parentElement; p && p !== document.body; p = p.parentElement) { var ps = getComputedStyle(p).position; if ((ps === 'fixed' || ps === 'sticky') && p.getBoundingClientRect().height < innerHeight * 0.9) return true; } return false; };
    var holdsCards = function (e) { var k = e.querySelectorAll(':scope > *, :scope > * > *'), c = 0;
      for (var i = 0; i < k.length && i < 60; i++) { var x = k[i], b2 = rgb(getComputedStyle(x).backgroundColor); if (b2 && b2[3] > 0.4 && lum(b2) > 0.84 && x.offsetHeight > 40 && x.offsetWidth > e.offsetWidth * 0.3 && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(x.tagName)) { if (++c >= 1) return true; } }
      return false; };
    // 選んでいる印（aria-current や class の on など）があるか。地の色でくらべると、調べる順番で答えが変わった
    var isSel = function (e) { if (/^(page|true|step|location)$/.test(e.getAttribute('aria-current') || '') || e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true') return true; return /(^|[\s-])(on|active|sel|selected|cur|current|is-on)($|\s)/.test(typeof e.className === 'string' ? e.className : ''); };
    // 選ぶ物が変わった（class が変わった）ら、前に置いた色を外して、もう一度調べる。家計予算帳でライフを選ぶと、白い地にうすい字のままだった（2026-12-15）
    var redo = function (t) { if (!seen.has(t)) return; var l = [t]; for (var k = t.firstElementChild; k; k = k.nextElementSibling) l.push(k); l.forEach(function (x) { seen.delete(x); ['background-color', 'color'].forEach(function (pr) { if (x.style.getPropertyPriority(pr) === 'important') x.style.removeProperty(pr); }); x.removeAttribute('data-rk'); }); };
    var pass = function () { var t0 = performance.now(); try { pass0(); } finally { RT.ms += performance.now() - t0; RT.n++; } };
    var pass0 = function () {
      document.documentElement.style.setProperty('background-color', PAGE, 'important'); document.body.style.setProperty('background-color', PAGE, 'important');
      var all = document.body.querySelectorAll(RSEL);
      for (var i = 0; i < all.length; i++) { var e = all[i]; if (seen.has(e)) continue;
        try {
          var tg = e.tagName.toLowerCase(); if (tg === 'path' || tg === 'g' || tg === 'circle' || tg === 'rect' || tg === 'line' || tg === 'polyline' || tg === 'polygon') { seen.add(e); var pcs = getComputedStyle(e), pst = rgb(pcs.stroke), pfl = rgb(pcs.fill), pw = null; if (isBlue(pst)) e.style.setProperty('stroke', ACC, 'important'); if (isBlue(pfl)) e.style.setProperty('fill', ACC, 'important'); if ((pst && pst[3] > 0.4 && lum(pst) < 0.2) || (pfl && pfl[3] > 0.4 && lum(pfl) < 0.2 && pcs.fill !== 'rgb(0, 0, 0)')) { pw = e.closest('[data-rw]'); if (pw) { if (pst && lum(pst) < 0.2) e.style.setProperty('stroke', INK, 'important'); if (pfl && lum(pfl) < 0.2 && pcs.fill !== 'rgb(0, 0, 0)') e.style.setProperty('fill', INK, 'important'); } } continue; }   /* 窓の中で、絵の線に暗い色が付いている物（メニューの「このアプリの使い方」などの絵）は白に */   // 絵の線そのものに付いた青（献立買物帳の残る物の絵）も黄色に
          if (e.closest('#mtTop')) { seen.add(e); continue; }
          var cs = getComputedStyle(e); if (cs.display === 'none') continue;
          var sty = e.style, r = e.getBoundingClientRect(); if (r.width === 0 && r.height === 0) continue;   // 2026-12-15: 閉じている画面（設定など）の中は、開いてから調べる（閉じている間に「済み」にして、開いても白いままだった）
          seen.add(e);
          var b = rgb(cs.backgroundColor), c = rgb(cs.color), inWin = !!(e.parentElement && e.parentElement.closest('[data-rw]'));
          if (inWin && /gradient/.test(cs.backgroundImage) && r.width > 40 && r.height > 40) { var g0 = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(cs.backgroundImage); if (g0) { var gk = 0.42; sty.setProperty('background-image', 'none', 'important'); sty.setProperty('background-color', 'rgb(' + Math.round(g0[1] * gk) + ',' + Math.round(g0[2] * gk) + ',' + Math.round(g0[3] * gk) + ')', 'important'); sty.setProperty('border', '2px solid ' + LINE, 'important'); sty.setProperty('border-radius', '6px', 'important'); sty.setProperty('text-shadow', 'none', 'important'); b = null; e.setAttribute('data-rg', '1'); } }   // 2026-12-15: 窓の中の色の流れる札（献立買物帳の残る物など）は、その色を暗くした平らな色に、白い枠をつけて（ゲーム風）
          if (!inWin && /gradient/.test(cs.backgroundImage) && r.width > 40 && r.height > 24 && r.height < innerHeight * 0.55) { sty.setProperty('background-image', 'none', 'important'); b = [255, 255, 255, 1]; }   // 色の流れる札（旅のしおりの予定など）も窓に
          // 小さい窓（旅のしおりの予定など、たくさん並ぶ物）は枠を細くして、重たく見えないように（2026-12-14 AIっぽさの点検）
          if (b && b[3] > 0.4 && !e.classList.contains('mt-e')) {   // 線の絵（.mt-e）は地の色で絵をぬっているので、地としてあつかわない（旅のしおりのポケットの絵がうすくなっていた）
            var L = lum(b);
            if (isBlue(b) && (r.width > 240 || r.height > 64)) { sty.setProperty('background-color', WIN, 'important'); }   // 2026-12-14（AIっぽさの点検）: 大きな青い地（スクワットニュースの行の裏の色など）まで黄色にして、全部の行が黄色く光っていた。押せる大きさの物だけ黄色に
            else if (isBlue(b)) { sty.setProperty('background-color', ACC, 'important'); sty.setProperty('color', WIN, 'important'); e.setAttribute('data-rk', '1'); }
            else if (L > 0.75 && r.height < 64 && (isSel(e) || (c && isBlue(c)))) { sty.setProperty('background-color', ACC, 'important'); sty.setProperty('color', WIN, 'important'); e.setAttribute('data-rk', '1'); }   // 選んでいるボタン（窓の外の札も）は黄色に
            else if (isRed(b)) { sty.setProperty('background-color', RED, 'important'); sty.setProperty('color', WIN, 'important'); e.setAttribute('data-rk', '1'); }   // 赤い丸や札（今日の日付など）は、赤い地にまぎれるのでピンクに
            else if (L > 0.955 && !inWin && cs.position !== 'fixed' && cs.position !== 'sticky' && !e.closest('dialog,[role=dialog],.sheet,.sheet-wrap,#sheet,.modal,.ov') && !underFixed(e) && (r.height > innerHeight * 0.55 || e === document.body || e.id === 'app') && (e === document.body || e.id === 'app' || (!(e.tagName === 'TABLE' || e.querySelector('table')) && holdsCards(e)))) sty.setProperty('background-color', 'transparent', 'important');   // 2026-12-15（本人の指摘：地が透明になる）: 下から出る画面や固定の板まで透明にして、うしろが透けていた。ふつうの流れの大きな地だけ透明に
            else if ((L > 0.955 || (L > 0.84 && Math.max(b[0], b[1], b[2]) - Math.min(b[0], b[1], b[2]) > 12)) && r.width > 40 && r.height > 24 && !inWin)  { sty.setProperty('background-color', WIN, 'important'); var sm = r.height < 120 || r.width < 420;   /* 並んだ札は、高さがちがっても同じ細い枠に（献立買物帳の器具一覧で太い・細いがまざっていた） */ sty.setProperty('border', (sm ? '2px' : '3px') + ' solid ' + LINE, 'important'); sty.setProperty('border-radius', sm ? '8px' : '10px', 'important'); sty.setProperty('outline', sm ? '0' : '2px solid ' + WIN, 'important'); sty.setProperty('outline-offset', '0', 'important'); sty.setProperty('color', INK, 'important'); e.setAttribute('data-rw', '1'); }
            else if (L > 0.86 && L <= 0.955 && !inWin && r.width > 200 && r.height > 120 && ((r.width < innerWidth * 0.9 && (cs.position === 'fixed' || underFixed(e))) || e.closest('dialog,[role=dialog],.sheet,.sheet-wrap,#sheet,.modal,.ov'))) { sty.setProperty('background-color', WIN, 'important'); sty.setProperty('border', '3px solid ' + LINE, 'important'); sty.setProperty('border-radius', '10px', 'important'); sty.setProperty('color', INK, 'important'); e.setAttribute('data-rw', '1'); }   // ポップアップの灰色の地は、透明にせず窓に
            else if (L > 0.86 && L <= 0.955 && !inWin && r.width > 200 && !e.closest('dialog,[role=dialog],.sheet,.sheet-wrap,#sheet,.modal,.ov')) sty.setProperty('background-color', 'transparent', 'important');   // 下から出る画面の中は透明にしない（献立買物帳の器具を開いた画面で、うしろの一覧が透けていた）
            else if (L > 0.75 && inWin && (cs.position === 'sticky' || cs.position === 'fixed')) sty.setProperty('background-color', WIN, 'important');   // 表の固定の列・行は、うしろが透けないように窓と同じ黒
            else if (L > 0.75 && inWin) sty.setProperty('background-color', 'rgba(248,248,248,.12)', 'important');
          }
          if (c && !e.hasAttribute('data-rk')) {
            var cc = null, w = inWin || e.hasAttribute('data-rw');
            if (isBlue(c)) cc = ACC; else if (isRed(c)) cc = RED; else if (isGrn(c)) cc = GRN; else if (isBrn(c)) cc = BRN;
            else if (w) { var cl = lum(c); if (cl < 0.35) cc = INK; else if (cl < 0.7) cc = MUTE; }
            if (cc && w) sty.setProperty('color', cc, 'important');
            else if (cc && !w) sty.setProperty('color', INK, 'important');   // 窓の外（赤い地の上）の色つきの字は白に
          }
          if (parseFloat(cs.borderTopWidth) > 0 && isBlue(rgb(cs.borderTopColor))) sty.setProperty('border-color', ACC, 'important');   // 選んでいる所の青い枠も黄色に
          if (/rgba?\((0|10), (122|132), 255/.test(cs.boxShadow)) sty.setProperty('box-shadow', cs.boxShadow.replace(/rgba?\((0|10), (122|132), 255(, [\d.]+)?\)/g, ACC), 'important');   // 選んでいる所の青い輪（影で描いた枠）も黄色に
          if (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none' && isBlue(rgb(cs.outlineColor))) sty.setProperty('outline-color', ACC, 'important');
          else if (inWin && parseFloat(cs.borderTopWidth) > 0 && !e.hasAttribute('data-rw') && !e.hasAttribute('data-rg')) sty.setProperty('border-color', 'rgba(248,248,248,.35)', 'important');
          if (!inWin && !e.hasAttribute('data-rp') && !e.closest('#mtTop,#mtNav,#mtTopM,#mtNavM')) { for (var pi = 0; pi < 2; pi++) { var pcs = getComputedStyle(e, pi ? '::after' : '::before'), pb = rgb(pcs.backgroundColor); if (pcs.content !== 'none' && pb && pb[3] > 0.4 && lum(pb) > 0.84 && r.width > 40 && r.height > 24) { e.setAttribute('data-rp', pi ? 'a' : 'b'); break; } } }   // 地を ::before などで描いた白い板（下のタブなど）も窓に
          fixInk(e);
        } catch (x) { }
      }
    };
    var again = function () { var all = document.body.querySelectorAll(RSEL); for (var i = 0; i < all.length; i++) { try { fixInk(all[i]); } catch (x) { } } };
    try { new MutationObserver(function (ms) { var need = false; for (var i0 = 0; i0 < ms.length; i0++) { var m0 = ms[i0]; if (m0.type !== 'attributes') { need = true; continue; } var tt = m0.target; if (m0.attributeName === 'style') { if (seen.has(tt) && !tt.getAttribute('style')) { seen.delete(tt); tt.removeAttribute('data-rw'); tt.removeAttribute('data-rk'); need = true; } } else { need = true; if (m0.attributeName !== 'open' && m0.attributeName !== 'hidden') { try { redo(tt); } catch (x) { } } } } if (!need) return; pass(); for (var i = 0; i < ms.length; i++) if (ms[i].type === 'attributes' && ms[i].attributeName !== 'style') { var t = ms[i].target; try { fixInk(t); var d = t.querySelectorAll('*'); for (var j = 0; j < d.length && j < 200; j++) fixInk(d[j]); } catch (x) { } } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open', 'hidden', 'aria-current', 'aria-selected', 'aria-pressed', 'aria-checked', 'style'] }); } catch (e) { }
    // 固定の板（下の切りかえなど）は、最初に調べたときはまだ地の色がなく、あとで html の class で色が付くことがある。そのときは調べ直す（献立買物帳の下の切りかえが白いままだった 2026-12-15）
    var refix = function () { var k = document.body.querySelectorAll(':scope > *, :scope > * > *'); for (var i = 0; i < k.length; i++) { var x = k[i]; if (!seen.has(x) || x.style.getPropertyValue('background-color')) continue; var p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') { seen.delete(x); for (var y = x.firstElementChild; y; y = y.nextElementSibling) seen.delete(y); } } pass(); };
    try { new MutationObserver(function () { refix(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
    setTimeout(refix, 1200);
    document.addEventListener('click', function () { setTimeout(refix, 500); setTimeout(pass, 30); setTimeout(pass, 450); setTimeout(again, 30); setTimeout(again, 450); setTimeout(again, 1000); }, true);
    window.addEventListener('load', function () { pass(); again(); }); pass();
  }
  function start() {
    try { palJs(); } catch (e) { }
    try { retroTheme(); } catch (e) { }
    try { quietMarks(); } catch (e) { }
    try { unslopTry(); } catch (e) { }
    try { concentric(); } catch (e) { }
    earlyStyle(); paintScopes(); window.addEventListener('load', paintScopes); setTimeout(paintScopes, 1500);   // 消耗品帳は data-app=kakeibo・data-face=shomo なので、FACE の分も足す
    // 上のもや対策（全アプリ共通の決まり）：iPhoneのホーム画面アプリは、いちばん上に「不透明で固定の帯」が無いと、ステータスバーの下にグラデーションのもやをかける。
    //   自分で帯を持っていないアプリには、ここで地と同じ黒の帯を足す（作品鑑賞帳・日々記録帳・献立買物帳・スクワットニュースは自分の #topband を持っている）
    if (!document.getElementById('topband') && !document.getElementById('mtBand')) { var bd = document.createElement('div'); bd.id = 'mtBand'; bd.setAttribute('aria-hidden', 'true'); bd.style.cssText = 'position:fixed;top:0;left:0;right:0;height:var(--mtsat,env(safe-area-inset-top,0px));background:' + (LOOK ? '#f2f2f7' : '#000') + ';z-index:40;pointer-events:none'; document.body.appendChild(bd); }
    place(); markLoading(); emojiWatch(); sheetSwipe(); try { sheetLook(); } catch (e) { }
    lookA();
    // 2026-12-12: 画面が少し変わるたびに place()（位置を測る＝描き直しを待たせる）をその場で呼んでいて重かった。1こまに1回にまとめる
    try { new MutationObserver(function () { placeSoon(); clearTimeout(loadT); loadT = setTimeout(markLoading, 120); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); } catch (e) { }
    setTimeout(place, 2600);
    window.addEventListener('resize', function () { paint(); place(); }); document.addEventListener('click', function () { placeSoon(); }, true);
    askWho(); checkUpd();
    setTimeout(firstHelp, 900);
  }
  function lookA() {
    if (!LOOK) return;
    var N = ':not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)', SH = 'box-shadow:0 1px 6px rgba(0,0,0,.10)!important;border:0!important;';
    var BIG = 'background:transparent!important;box-shadow:none!important;font-weight:800!important;height:auto!important;line-height:1.25!important;padding:0 2px!important;color:#000!important;';
    var css = 'html' + N + ',body' + N + ',#mtBand' + N + ',#topband' + N + '{background:#f2f2f7!important}*' + N + ',*' + N + '::before,*' + N + '::after{corner-shape:round!important}';
    // 全アプリ共通：アプリ一覧のボタンと1文字のボタンは白い正円＋うすい影。下のタブは、白いカプセルが浮いた形
    css += '#mtHome .mt-hi' + N + '{background:#fff!important;color:#000!important;' + SH + 'border-radius:999px!important}#gear' + N + ',#back' + N + ',#btnSettings' + N + ',.navbtn' + N + ',.ssbtn' + N + '{background:#fff!important;color:#000!important;' + SH + '}';
    var NAV = { kondate: '#tabs', kakeibo: 'nav.tabs.bottom', shomo: 'nav.tabs.bottom', sakuhin: 'nav.tabs' }[FACE];
    if (NAV) css += 'html:not(.pc) ' + NAV + N + '{border-top:0!important;padding-left:16px!important;padding-right:16px!important}html:not(.pc) ' + NAV + N + ' button:not(#add)' + N + '{border-radius:999px!important}' +
      'html:not(.pc) ' + NAV + N + '::before{content:"";position:absolute;z-index:-1;left:10px;right:10px;top:1px;height:52px;border-radius:999px;background:#fff;box-shadow:0 1px 8px rgba(0,0,0,.10)}';
    if (FACE === 'hibi') css += '.mon' + N + '{box-shadow:none!important;border:0!important;color:#000!important;font-size:17px!important;padding:0 2px!important}';
    if (PAL) css += '.lifet td.ev' + N + ',.shopl li.now' + N + '{background:#f0e6dc!important}.schip' + N + '{background:#f0e6dc!important;color:#6b5640!important}' +
      '.notice' + N + '{background:#efe9d3!important;color:#1c1c1e!important}.mstate.now' + N + '{background:#e5e9f2!important;color:#007aff!important}' +
      '.ios .gr' + N + '{color:#2f8a4e!important;font-weight:700!important}.ios .yl' + N + '{color:#b0651d!important;font-weight:700!important}' +
      '.pgnav.bud .pgtag' + N + '{background:#e5e5ea!important;color:#3a3a3c!important}.pgnav.act .pgtag' + N + '{background:#ecdcdd!important;color:#6b4a4e!important}' +
      '.ios .mjm' + N + '{color:#b0651d!important}.ios .mjm .neg' + N + ',.ios .mjm .gr' + N + ',.ios .mjm .yl' + N + ',.ios .neg' + N + '{font-weight:700!important}.ios .mjm .neg' + N + '{color:#ff3b30!important}.ios .imsg i' + N + '{background:#ff3b30!important}' +
      // ライフ表：入るお金＝セージ、出るお金＝ローズ、貯蓄とNISA＝ベージュ。NISAの「積立を減らす・止める」だけ、そろそろ注意のからし（どれも、くすみ色。赤は「注意」だけに使うので、出るお金には使わない）
      '.lifet tr.lsec.in th' + N + ',.lifet tr.lsec.in td' + N + '{background:#e7eee5!important;color:#4a5f45!important}.lifet tr.lsec.out th' + N + ',.lifet tr.lsec.out td' + N + '{background:#f0e3e4!important;color:#6b4a4e!important}.lifet tr.lsec.nx th' + N + ',.lifet tr.lsec.nx td' + N + '{background:#f0e6dc!important;color:#6b5640!important}' +
      'tr.rin > th.lh' + N + '{box-shadow:inset 4px 0 0 #8fa88a!important}tr.rout > th.lh' + N + '{box-shadow:inset 4px 0 0 #b58e92!important}.lifet tr.rnx th.lh' + N + '{border-left-color:#b89878!important}' +
      '.lifet td.nmk-up' + N + ',.nmkl i.nmk-up' + N + '{background:#d5e1d2!important}.lifet td.nmk-down' + N + ',.nmkl i.nmk-down' + N + '{background:#e6dfc3!important}.lifet td.nmk-sell' + N + ',.nmkl i.nmk-sell' + N + '{background:#ead6d8!important}' +
      '.lifet td.actm' + N + ',.lifet th.mo.actm' + N + '{background:#f0e3e4!important}.lifet td.drop' + N + '{background:#e7eee5!important}' +
      '.rvp.new' + N + '{border-color:#8fa88a!important;background:#eef2ec!important;color:#4a5f45!important}.rvnote' + N + '{border-color:#8fa88a!important;background:#eef2ec!important;color:#4a5f45!important}';
    // 家計予算帳のトップ：字の大きさは2種類だけ（2026-12-12 本人の希望）。大＝収入・支出・貯蓄・証券の金額と、その中の金額（20px・太字）。小＝説明・予算・プラスマイナス（12px）
    if (FACE === 'kakeibo') css += '.ios .iht' + N + ',.ios .ihv' + N + ',.ios .ipc b' + N + ',.ios .mjc b' + N + '{font-size:20px!important;font-weight:700!important}' +
      '.ios .ihd small' + N + ',.ios .iht small' + N + ',.ios .ipc small' + N + ',.ios .ipc em' + N + ',.ios .mjc small' + N + ',.ios .mjn' + N + ',.ios .mjm' + N + ',.ios .mjm span' + N + ',.ios .xfbtn' + N + ',.ios .xfh' + N + ',.ios .topmsg' + N + '{font-size:12px!important}';
    // 色の決まり：ほかのアプリ（分類はくすみ色、そろそろ注意はからし、強い色は青と赤だけ）
    if (PAL && FACE === 'hibi') css += '.day .rel small.sun' + N + ',.ln>.dt small.sun' + N + '{color:#a0646b!important}.day .rel small.sat' + N + ',.ln>.dt small.sat' + N + '{color:#5f6f8f!important}';
    if (PAL && FACE === 'kondate') css += '.s-朝 .slabel' + N + '{background:#dce7e7!important;color:#3f5f5f!important}.s-昼 .slabel' + N + '{background:#dfe3eb!important;color:#46526b!important}.s-おやつ .slabel' + N + '{background:#e4e0eb!important;color:#4f4566!important}.s-夜 .slabel' + N + '{background:#e8e5e0!important;color:#57514a!important}';
    if (PAL && FACE === 'shomo') css += 'html.shomo' + N + ':not(#_):not(#_) .pt-miho{background:linear-gradient(150deg,#c9a3a8,#a3777d)!important}html.shomo' + N + ':not(#_):not(#_) .pt-kazu{background:linear-gradient(150deg,#a9b4c8,#7c8ba6)!important}';
    if (PAL && FACE === 'squat') {
      // 2026-12-17（本人「ウェブ版をアプリ版の見た目と同じに」）: 上の2つの札はライフブックと同じく白い札・黒い字。達成した札だけうすい青緑。開始ボタンは青、±はうすい灰色
      css += '.goal' + N + ',.mini' + N + ',#gLike' + N + '{background:#fff!important;color:#1c1c1e!important;border-radius:14px!important}.goal.ok' + N + '{background:#e5ecec!important}' +
        '.goal .gv' + N + ',.goal .gv small' + N + ',.mtxt' + N + ',.mtxt .mar' + N + ',.fold' + N + '{color:#1c1c1e!important}.goal .gv small' + N + ',.glb small' + N + '{color:#8e8e93!important}.gic svg' + N + '{stroke:#8e8e93!important}' +
        '.top .adj' + N + '{background:rgba(120,120,128,.16)!important;color:#007aff!important}.top .sqbtn' + N + '{background:#007aff!important;color:#fff!important}.goal.ok .glb' + N + ',.goal.ok .gv' + N + '{color:#46605f!important}';
      [['#d93025', '#b58e92'], ['#1e8e3e', '#8fa88a'], ['#f29900', '#b89878'], ['#1a73e8', '#8c9ab3'], ['#a142f4', '#9a8dae'], ['#e8710a', '#a39c90'], ['#12b5cb', '#7fa3a3'], ['#c5221f', '#a07479']].forEach(function (p) { css += '.av[style*="' + p[0] + '"]' + N + '{background:' + p[1] + '!important}'; });
    }
    // 青は「押す所・選んでいる所」だけ。押せない飾りや、2番目のボタンは灰色にする（2026-12-12 本人の希望）
    if (PAL && FACE === 'sakuhin') css += '.dline' + N + '{border-left-color:#d1d1d6!important}.dday' + N + ',.dhead .dnm' + N + ',.panel h3' + N + ',.tonight h3' + N + ',.bubble.ai strong' + N + '{color:#1c1c1e!important}.tonight' + N + ',.netbox' + N + '{border-color:#d8d8dc!important}' +
      '.newb' + N + '{background:#8e8e93!important}.watch' + N + '{color:#6c6c70!important;border-color:#c7c7cc!important}.numb' + N + '{color:#1c1c1e!important;border-color:#c7c7cc!important}';
    if (PAL && (FACE === 'kakeibo' || FACE === 'shomo')) css += '.sbtn.ghost2' + N + '{color:#3a3a3c!important;box-shadow:inset 0 0 0 1px #c7c7cc!important}';
    if (PAL && FACE === 'kondate') css += '.kcalrow b.kok' + N + '{color:#1c1c1e!important}';
    if (PAL && FACE === 'shiori') css += '#stamp' + N + '{color:#8e8e93!important;border-color:#c7c7cc!important}';
    // 2026-12-12: スクワットニュースは記事が800件近く並ぶ。画面の外の記事は描かずにおく（スクロールのカクつき対策。高さは覚えておくので、位置はずれない）
    if (FACE === 'squat') css += '#list > .row' + N + '{content-visibility:auto;contain-intrinsic-size:auto 69px}';
    // スクワットニュースのフラグ：小さな印なので、くすみ色でなく、はっきりした茶色（家計の「積立などのプラス」と同じ #b0651d。純正メールのオレンジに近い。2026-12-12 本人の希望）
    if (PAL && FACE === 'squat') css += '.st.on' + N + ',.bigstar.on' + N + ',.flr svg.flagc:first-child' + N + '{color:#b0651d!important}.rbg.fl' + N + ',#dsw .r.go b' + N + '{background:#b0651d!important}';
    if (PAL && FACE === 'squat') css += '.dot' + N + '{background:#007aff!important}.tag' + N + '{color:#6c6c70!important;background:#ececf0!important}';
    if (FACE === 'kakeibo') css += '.ios' + N + '{--ink2:#000!important;--mut2:#8a8a8e!important;--sep:#d8d8dc!important}';
    if (FACE === 'shomo') css += 'html:not(.pc) #subnav' + N + '{background:#f2f2f7!important;border:0!important;box-shadow:none!important}html:not(.pc) #subnav .subtabs' + N + '{background:#e3e3e8!important;border-radius:999px!important;border:0!important;padding:3px!important;gap:0!important;margin:0 16px!important}#subnav .subtabs > *' + N + '{background:transparent!important;color:#000!important;border-radius:999px!important}#subnav .subtabs > [aria-current="page"]' + N + ',#subnav .subtabs > [aria-selected="true"]' + N + ',#subnav .subtabs > .on' + N + ',#subnav .subtabs > .active' + N + '{background:#fff!important;box-shadow:0 1px 4px rgba(0,0,0,.12)!important}';
    if (FACE === 'sakuhin') css += '.pbar i.av' + N + '{background:#e5e5ea!important}.nmore' + N + ',.setcol a.linkbtn' + N + '{box-shadow:none!important;background:transparent!important}.dline' + N + ',.dayc' + N + '{border-top:0!important;border-right:0!important;border-bottom:0!important}.dayc' + N + '{border:0!important}';
    if (FACE === 'sanpo') css += '.pick i .mt-e' + N + '{color:#007aff!important;width:26px!important;height:26px!important;margin:0!important}.pick i' + N + '{color:#007aff!important;background:#e3efff!important}';
    // 2026-12-12 色の決まり（本人の希望）：在庫の材料の色は、材料そのものの色みを残したまま、くすんだ色にする（あざやかさを半分ほどに）
    // 2026-12-13: 在庫の札を純正ショートカットアプリの札のような見た目に（本人の希望）。くすんだ色（あざやかさ半分ほど）の決まりはそのまま、濃いめのグラデーションに白い字。
    //   字がのる下の方は明るさ44%にして、白い字との比 4.5 を保つ
    if (FACE === 'kondate') css += '.tilebtn' + N + '{background:linear-gradient(160deg,hsl(var(--h) calc(var(--s) * .75) 66%),hsl(var(--h) calc(var(--s) * .75) 52%))!important;color:#fff!important}.tilebtn .tuse' + N + '{color:rgb(255 255 255 / .9)!important}.tilebtn .tname' + N + '{color:#fff!important}';
    // 2026-12-13（本人の指摘：小さくて気持ち悪い）: 家計予算帳のトップの数字の上の顔の絵は、字の大きさに合わせず 22px にする
    if (FACE === 'kakeibo') css += ':is(.ipc,.mjn) .mt-e:is(.mt-e-kazu,.mt-e-miho,.mt-e-people):not(#_):not(#_):not(#_){width:22px!important;height:22px!important;vertical-align:middle!important}';
    if (FACE === 'kondate') css += '.tilebtn .tuse' + N + ',.tilebtn .tname' + N + '{filter:none!important}';
    // 2026-12-13（本人の希望・iPhoneの入力欄のように）: 右上の数量の札は、札の色を透かさず、決まった薄い灰色の地に黒い字。足りない物だけ赤い字
    if (FACE === 'kondate') css += '.tilebtn .tqty' + N + '{background:#f2f2f7!important;color:#1c1c1e!important;font-weight:500!important}.tile.lack .tilebtn .tqty' + N + '{color:#ff3b30!important;font-weight:700!important}';
    if (FACE === 'home') css += '#grid .app img' + N + '{flex:0 1 66px!important;max-height:66px!important;border-radius:15px!important}';
    css += '#mtSheet img' + N + '{border-radius:12px!important}';
    if (FACE === 'home') css += '#scr > header h1' + N + '{' + BIG + 'font-size:25px!important}' +
      '#who' + N + '{border-radius:999px!important;width:40px!important;height:40px!important;padding:0!important;justify-content:center!important;' + SH + 'background:#fff!important}' +
      '#grid .app' + N + '{border:0!important;box-shadow:none!important;border-radius:26px!important}#grid .app svg' + N + ',#grid .app .mt-e' + N + '{color:#007aff!important}' +
      '#todo a' + N + '{background:#fff!important;border:0!important;color:#007aff!important;border-radius:999px!important}#todo h2' + N + '{color:#8a8a8e!important}';
    if (FACE === 'shiori') css += 'html:not(.pc) #top header' + N + '::before{' + BIG + 'font-size:25px!important}' +
      'html:not(.pc) #top header' + N + '{border-bottom:0!important;padding-bottom:0!important}' +
      '.icon' + N + ',#homeBtn' + N + ',#mtHome' + N + ',.dvh .bk' + N + '{' + SH + 'background:#fff!important;color:#000!important;border-radius:999px!important;width:36px!important;height:36px!important;min-width:36px!important;padding:0!important}.dvh .bk' + N + '{padding:0 0 3px!important}' +
      'html:not(.pc) #top header h1' + N + '{background:transparent!important;padding:0 2px!important;color:#000!important}#top header h1 #sub' + N + '{color:#8a8a8e!important}' +
      '#stamp' + N + '{background:transparent!important;border:0!important;color:#007aff!important;font-weight:700!important;box-shadow:none!important}' +
      // 2026-12-17（本人「アプリ版の見た目と同じに」）: 日のタブはライフブックと同じく、1日ずつ白い丸い札。選んでいる日は青い札に白い太字
      'html:not(.pc) .tabs' + N + '{background:transparent!important;border-radius:0!important;padding:0!important;gap:6px!important}.tabs button' + N + '{background:#fff!important;color:#000!important;border-radius:999px!important;box-shadow:none!important;min-height:38px!important;font-size:14px!important;font-weight:400!important}.tabs button.on' + N + '{background:#007aff!important;color:#fff!important;font-weight:700!important;box-shadow:none!important}.tabs button.on .mt-e' + N + '{color:#fff!important}' +
      // ポケットの札：ライフブックと同じく、いつも左に青い絵・右に名前（高さが足りなくても絵を消さない）。角は16
      '.tile' + N + '{flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important;border-radius:16px!important;box-shadow:none!important;padding:0 14px!important}.tile i' + N + '{display:inline-flex!important;flex:none!important;font-size:24px!important;color:#007aff!important}.tile i .mt-e' + N + '{color:#007aff!important}.tile b' + N + '{margin:0!important;min-width:0!important}' +
      '.blk' + N + '{border-radius:26px!important;padding:16px 20px!important}.blk .bh small' + N + ',.blk .bd' + N + '{color:#8a8a8e!important}.blk.now' + N + '{background:#007aff!important;color:#fff!important}.blk.now .bh small' + N + ',.blk.now .bd' + N + '{color:rgba(255,255,255,.85)!important}' +
      '.dvh b' + N + '{background:transparent!important;font-size:20px!important;padding:0!important}' +
      '.seg.leg' + N + ',.seg.leg .txt' + N + '{color:#8a8a8e!important}.seg.leg.next' + N + ',.seg.leg.next .txt' + N + '{color:#007aff!important}' +
      '.row .at' + N + '{color:#000!important}.row>.at.f' + N + '{color:#8a8a8e!important}.dvl .row' + N + '::before{color:#8a8a8e!important}.top small' + N + ',.row .m' + N + '{color:#8a8a8e!important}' +
      '.card' + N + ',.dvl .row' + N + '{border:0!important;border-radius:18px!important}' +
      '.bar button' + N + '{' + SH + 'border-radius:999px!important;background:#fff!important;min-height:43px!important}.bar .add' + N + '{background:#007aff!important;color:#fff!important;width:43px!important;padding:0!important}.bar .fun' + N + '{background:#fff!important;color:#007aff!important;width:43px!important;padding:0!important;justify-content:center!important}' +
      '.row.now .card' + N + ',.row.now' + N + '{background:#007aff!important}.row.now .card' + N + ',.row.now .card b' + N + ',.row.now .card small' + N + ',.row.now .card .m' + N + ',.row.now>.at' + N + '{color:#fff!important}.row.now .em .mt-e' + N + ',.dvl .row.now' + N + '::before{color:#fff!important}';
    var x = document.getElementById('mtLookA'); if (!x) { x = document.createElement('style'); x.id = 'mtLookA'; document.head.appendChild(x); }
    x.textContent = css;
    try { var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = '#f2f2f7'; } catch (e) {}
  }
  // 上のアプリのタブは、ページを読み始めてすぐ（中身より先に）出す。あとから出すと、移った直後に一瞬消えて見えるため
  if (APP !== 'home') { if (document.body) topPaint(); else try { var tmo = new MutationObserver(function () { if (document.body) { tmo.disconnect(); try { topPaint(); } catch (e) { } } }); tmo.observe(document.documentElement, { childList: true }); } catch (e) { } }
  if (document.body) earlyStyle(); else try { var emo = new MutationObserver(function () { if (document.body) { emo.disconnect(); try { earlyStyle(); } catch (e) { } } }); emo.observe(document.documentElement, { childList: true }); } catch (e) { }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  core.navMenu = function (ex) { try { navMenu(ex); } catch (e) { } };
  window.MATOME = core;
})();
