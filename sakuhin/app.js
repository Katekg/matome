// 作品鑑賞帳 ホーム画面アプリ版の画面プログラム。Apps Script の Client.gs と同じ中身（直したら両方に反映する）
// ===== 作品鑑賞帳: 画面（ブラウザ側）のプログラム =====
// このファイルの clientMain() の中身は、サーバーでは実行されない。Index.html（殻）が getClientJs()（Core.gs）経由で
// この関数のソース文字列を受け取り、利用者のブラウザで実行する。だから中身は「ブラウザのJavaScript」として書く
// （document や google.script.run が使える。Apps Script のサーバー用の関数は直接は呼べず、rpc("関数名", ...) 経由で呼ぶ）。
// 注意: 関数の外にコードを足さないこと。足した分は画面には届かない。
function clientMain() {

// ===== うちのAI作品帳 =====
// データはすべてスプレッドシート「作品鑑賞帳 - データベース」にある（Apps Script 経由で読み書き）。
//   works/*          作品（status: watched / queue / following / waiting / dropped）
//   profile/taste    好み（traits[]: 好みの傾向、learned[]: AIが学んだこと）
const app = document.getElementById("app");
// 2026-12-06: パソコン版の見え方。上の小さいアイコン（スマホ・パソコン）で切り替える。選んだ方を端末に覚え、選んでいなければ画面の幅（900px以上でパソコン版）で決める
//   見た目の指定はここに置く（GitHub の index.html と Apps Script の Index.html の両方を直さなくてよいように）
const LAYOUT_KEY = "sakuhinLayout";
const layoutMode = () => { let v = null; try { v = localStorage.getItem(LAYOUT_KEY); } catch (e) {} return v === "pc" || v === "sp" ? v : (window.innerWidth >= 900 ? "pc" : "sp"); };
const applyLayout = () => document.documentElement.classList.toggle("pc", layoutMode() === "pc");
(function () {
  const st = document.createElement("style"); st.id = "pcCss";
  st.textContent = `.lay { flex: none; display: inline-flex; gap: 1px; padding: 2px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); }
.layb { border: 0; background: none; padding: 2px 6px; border-radius: 999px; color: var(--muted); cursor: pointer; display: grid; place-items: center; line-height: 0; }
.layb svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.layb[aria-pressed="true"] { background: var(--lav); color: var(--accent); }
.setgrid, .setcol, .setlinks { display: contents; }
html.pc .wrap { box-sizing: border-box; max-width: 1180px; padding: 22px 28px 40px 152px; gap: 12px; }
html.pc .tabs { top: 22px; bottom: auto; left: max(24px, calc(50% - 566px)); right: auto; width: 104px; transform: none; grid-template-columns: minmax(0, 1fr) !important; gap: 4px; padding: 8px; border: 1px solid var(--line); border-radius: 22px; box-shadow: var(--shadow); }
html.pc .tabs button { padding: 10px 0 8px; font-size: .8rem; border-radius: 16px; }
html.pc .tabs button svg { width: 26px; height: 26px; }
html.pc #dailyBox > .sec:has(> .nextw) { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 12px 22px; align-items: start; }
html.pc #dailyBox > .sec > * { grid-column: 1 / -1; }
html.pc #dailyBox > .sec > .nextw { grid-column: 1; }
html.pc #dailyBox > .sec > .dlist { grid-column: 2; }
html.pc .list { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
html.pc .list > .cardw { display: grid; min-width: 0; }
html.pc .list > .cardw:has(> .card.open) { grid-column: 1 / -1; }
html.pc .list > .cardw:has(> .card.open) > .card { max-width: calc(50% - 5px); }
html.pc .setgrid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 22px; align-items: start; }
html.pc .setcol { display: grid; gap: 10px; align-content: start; min-width: 0; }
html.pc .setlinks { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; align-items: end; }
html.pc #app[data-view="detail"], html.pc #app[data-view="chat"] { max-width: 820px; padding-left: 28px; }
html.pc .composer.topbar { margin-inline: -28px; padding-inline: 28px; }`;
  document.head.appendChild(st); applyLayout();
  window.addEventListener("resize", applyLayout);
})();
const LAY_ICON = { sp: `<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>`, pc: `<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>` };
const layHtml = () => { const m = layoutMode(); return `<span class="lay" role="group" aria-label="表示の切り替え">${[["sp", "スマホ版"], ["pc", "パソコン版"]].map(([k, l]) => `<button type="button" class="layb" data-lay="${k}" aria-pressed="${m === k}" title="${l}" aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${LAY_ICON[k]}</svg></button>`).join("")}</span>`; };
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = s => document.querySelector(s);
const now = () => new Date().toISOString();
const isEnter = e => e.key === "Enter" && !e.isComposing && e.keyCode !== 229;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const KINDS = [["anime", "アニメ"], ["drama", "ドラマ"], ["movie", "映画"], ["manga", "漫画"], ["book", "本"], ["other", "その他"]];
const KL = Object.fromEntries(KINDS);
const STATUS = [["watched", "見た・読んだ"], ["queue", "観たい・読みたい"], ["following", "追いかけ中"], ["waiting", "リリース待ち"], ["dropped", "中断"]];
const SL = Object.fromEntries(STATUS);
// 作品名をタップするとブラウザの新しいタブで検索する
const KW = { anime: "アニメ", drama: "ドラマ", movie: "映画", manga: "漫画", book: "本" };
const searchUrl = (t, k) => "https://www.google.com/search?q=" + encodeURIComponent(t + (KW[k] ? " " + KW[k] : ""));
const fmUrl = (t, k) => `https://filmarks.com/search/${k === "drama" ? "dramas" : k === "movie" ? "movies" : "animes"}?q=${encodeURIComponent(t)}`;
const fmTag = (t, k, s) => s != null && s !== "" ? `<a class="ext fm" href="${esc(fmUrl(t, k))}" target="_blank" rel="noopener noreferrer">Filmarks ★${Number(s).toFixed(1)}</a>` : "";
// 見る場所のリンク: Netflix → Hulu → TVer → ABEMA の優先順で、見られるサービスのうち1つだけ出す。ただし他より早く見られるサービス（first）があれば、それを優先する。
//   avail: ["netflix","hulu","tver","abema"] の見られるサービス、first: 最速のサービス、links: {netflix,hulu,tver} 作品ページのURL（無ければサービス内の検索ページ）
const SVC = {
  netflix: { label: "Netflix", url: t => "https://www.netflix.com/search?q=" + encodeURIComponent(t) },
  hulu: { label: "Hulu", url: t => "https://www.hulu.jp/search?q=" + encodeURIComponent(t) },
  tver: { label: "TVer", url: t => "https://tver.jp/search/" + encodeURIComponent(t) },
  abema: { label: "ABEMA", url: t => "https://abema.tv/search?q=" + encodeURIComponent(t) }
};
const SVC_ORDER = ["netflix", "hulu", "tver", "abema"];
const cleanQ = t => String(t || "").replace(/[【\[（(][^】\]）)]*[】\]）)]/g, "").trim() || String(t || "");
function availOf(e) { if (Array.isArray(e.avail) && e.avail.length) return e.avail; const s = String(e.service || ""); return SVC_ORDER.filter(k => new RegExp(SVC[k].label, "i").test(s)); }
// 見るサービス: 自分で選んだもの（links.pick）が最優先。無ければ、見られるサービスのうち Netflix → Hulu → TVer → ABEMA の順
function pickSvc(e) { const pk = e.links && typeof e.links === "object" ? e.links.pick : ""; if (pk && SVC[pk]) return pk; const av = availOf(e); return SVC_ORDER.find(k => av.includes(k)) || null; }
function watchLink(e) {
  const k = pickSvc(e); if (!k) return "";
  const href = (e.links && e.links[k]) || SVC[k].url(cleanQ(e.title));
  return `<a class="watch" href="${esc(href)}" target="_blank" rel="noopener noreferrer">▶ ${SVC[k].label}で見る</a>${e.first === k && availOf(e).length > 1 ? `<span class="fastb">最速</span>` : ""}`;
}
const whenText = e => { const k = pickSvc(e), w = k && e.when && e.when[k]; return w ? `<span class="whenb">${esc(w)}</span>` : ""; };
const tlink = (t, k) => `<a class="ext" href="${esc(searchUrl(t, k))}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
const num = v => { const n = parseFloat(v); return isNaN(n) ? null : Math.round(Math.min(5, Math.max(0, n)) * 10) / 10; };
// 2026-12-04: 記録はNotionの「記録」に一本化（タブはNotionを開くだけ）。相談タブは「設定」（配信サイトと好みの分析をそのまま並べる）
const NOTION_REC = "https://katekg.github.io/hibi/";   // 2026-12-06: 記録の送り先は日々記録帳（名前は NOTION のまま残す）
const TABS = [["", "作品"], ["chat", "設定"]];   // 2026-12-11: 追いかけと観たいを1つのタブにまとめた（上から 毎週の作品 → 観たい（見放題）→ 観たい（そのほか））
// 下のタブのアイコン（線画）
const TAB_ICON = {
  "": `<rect x="3" y="5" width="18" height="12" rx="2.5"/><path d="M10.5 8.5v5l4-2.5Z"/><path d="M8 20h8"/>`,
  rec: `<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/>`,
  queue: `<path d="M6.5 3.5h11v17L12 16.5l-5.5 4Z"/>`,
  taste: `<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20Z"/>`,
  notion: `<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/>`,
  chat: `<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>`
};
const tabsHtml = a => `<nav class="tabs" style="grid-template-columns:repeat(${TABS.length},minmax(0,1fr))">${TABS.map(([h, l]) => `<button type="button" data-tab="${h}" ${a === h ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICON[h]}</svg><span>${l}</span></button>`).join("")}</nav>`;
const bindTabs = () => { app.querySelectorAll(".layb").forEach(b => b.onclick = () => { try { localStorage.setItem(LAYOUT_KEY, b.dataset.lay); } catch (e) {} applyLayout(); app.querySelectorAll(".layb").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.lay === b.dataset.lay))); }); app.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { location.hash = b.dataset.tab; }); const rb = $("#refreshBtn"); if (rb) rb.onclick = runRefresh; };
// 右上に「自動更新」の日時（毎日の自動確認で最後に更新した日時）を出す
function syncHtml() {
  const t = refreshInfo && Date.parse(refreshInfo.lastRunAt || "");
  if (!t) return `<span class="syncd stale" id="syncd">自動更新 未実施</span>`;
  const d = new Date(t), sod = x => { const y = new Date(x); y.setHours(0, 0, 0, 0); return y.getTime(); };
  const diff = Math.round((sod(Date.now()) - sod(t)) / 864e5);
  const day = diff <= 0 ? "今日" : diff === 1 ? "昨日" : `${d.getMonth() + 1}/${d.getDate()}（${diff}日前）`;
  return `<span class="syncd ${diff >= 2 ? "stale" : ""}" id="syncd" title="最新話・★を最後に確認した日時">自動更新 ${day} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}</span>`;
}
// タイトルは出さない（2026-10-19）。タブは画面の下に固定。作品数などの要約と「自動更新」「今すぐ更新」を1行に
// 2026-12-09: 「自動更新」「今すぐ更新」は設定のタブだけに出す。追いかけ・観たいでは、未実施・2日以上前（.stale）のときだけ出す（CSS）
// 2026-12-11: 下のタブをやめた。作品の画面は右上に「設定」、設定の画面は左上に「← 作品へ」
const header = (sub, tab) => `<div class="subrow">${tab === "chat" ? `<a class="back hback" href="#">← 作品へ</a>` : ""}<p class="sub" id="sub">${sub}</p>${syncHtml()}${layHtml()}<button class="rbtn" id="refreshBtn" type="button">今すぐ更新</button>${tab === "chat" ? `<a class="qside qback" href="#" aria-label="作品へ戻る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></a>` : ""}</div>`;

// ===== データ購読 =====
let dbState = "loading", services = [], picks = [], chats = [], works = [], taste = null, loaded = false, daily = {}, cands = [], refreshInfo = null, loadError = "", lastLoad = 0, sheetUrl = "";
// サーバー（Apps Script）を呼ぶ（2026-11-21〜）。Googleの画面のときは google.script.run.api、ホーム画面アプリ（GitHub Pages）のときは
// データ窓口のデプロイ（アクセス＝全員）に fetch。どちらも鍵（この端末に保存）を付ける。持ち主のGoogleアカウントで開いたGoogleの画面は鍵なしでも動く
const API_URL = "https://script.google.com/macros/s/AKfycbzT8vz9fuMAfUW4HlNVZVqgSEvYYHUL-PLqhCF61BriHY4ZE_0CXWe2Gi5BeGYIsaH9ng/exec";
const inGAS = typeof google !== "undefined" && google.script && google.script.run;
const apiKey = () => { try { return localStorage.getItem("sakuhinKey") || ""; } catch (e) { return ""; } };
function keyGate(msg) {
  const d = document.createElement("div");
  d.innerHTML = `<form style="position:fixed;inset:0;z-index:9999;background:#f3f4fb;display:grid;place-content:center;gap:12px;padding:24px;font:15px -apple-system,sans-serif;text-align:center"><b style="font-size:1.2rem">作品鑑賞帳</b><span>${msg || "鍵（合言葉）を入れてください。最初の1回だけです。"}</span><input name="k" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-size:16px;padding:10px 12px;border:1.5px solid #bbb;border-radius:12px;text-align:center" placeholder="xxxx-xxxx-xxxx-xxxx"><button style="font-size:16px;padding:10px;border:0;border-radius:12px;background:#444;color:#fff">開く</button></form>`;
  d.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const v = d.querySelector("input").value.trim(); if (!v) return; try { localStorage.setItem("sakuhinKey", v); } catch (x) {} location.reload(); });
  document.body.appendChild(d);
}
let keyAsked = false;
const keyErr = e => { if (/KEY/.test(String((e && e.message) || e)) && !keyAsked) { keyAsked = true; try { localStorage.removeItem("sakuhinKey"); } catch (x) {} keyGate(apiKey() ? "鍵がちがいます。もう一度入れてください。" : ""); } throw e; };
const rpc0 = (fn, ...args) => (inGAS
  ? new Promise((resolve, reject) => {
      try { google.script.run.withSuccessHandler(resolve).withFailureHandler(e => reject(new Error((e && e.message) || String(e)))).api(fn, apiKey(), args); }
      catch (e) { reject(e); }
    })
  : fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn, key: apiKey(), args }) })
      .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error); return j.r; })
).catch(keyErr);
// 書き込み（保存・追加・更新・削除）の数を数える。読み込み（loadAll）の最中に書き込みがあったら、その読み込みの結果は古いので捨てる
// （捨てないと、押した「見た」が、あとから届いた古いデータで元に戻ってしまう）
let writeRev = 0, pendingWrites = 0;
const isWriteFn = fn => /^(add|update|set|remove|save|send)/.test(fn);
const rpc = async (fn, ...args) => {
  const w = isWriteFn(fn); if (w) { pendingWrites++; writeRev++; }
  try { return await rpc0(fn, ...args); } finally { if (w) { pendingWrites--; writeRev++; } }
};
if (!inGAS && !apiKey()) keyGate();
const clean = o => JSON.parse(JSON.stringify(o === undefined ? null : o));
// 以前の db（claude.use("db")）と同じ使い方ができる小さな入れ物。変更は手元の状態に即反映し、シートにも書く
const db = {
  collection(name) {
    return {
      async add(doc) {
        if (name !== "works") throw new Error("unsupported");
        const id = await rpc("addWork", clean(doc)); works.push({ id, ...doc }); refresh(); return { id };
      }
    };
  },
  doc(path) {
    const [col, id] = path.split("/");
    return {
      async update(patch) {
        if (col !== "works") throw new Error("unsupported");
        const w = works.find(x => x.id === id); if (w) Object.assign(w, patch);
        refresh(); await rpc("updateWork", id, clean(patch));
      },
      async set(data) {
        if (col === "works") { const i = works.findIndex(x => x.id === id); if (i >= 0) works[i] = { id, ...data }; else works.push({ id, ...data }); await rpc("setWork", id, clean(data)); refresh(); }
        else if (col === "trash") await rpc("setTrash", id, clean(data));
        else if (col === "daily") { daily[id] = { id, day: id, items: data.items || [] }; refresh(); await rpc("saveDay", id, clean(data.items || [])); }
        else if (col === "profile") { taste = { ...data }; refresh(); await rpc("saveTaste", clean(data)); }
        else throw new Error("unsupported");
      },
      async delete() {
        if (col === "works") { works = works.filter(x => x.id !== id); refresh(); await rpc("removeWork", id); }
        else if (col === "trash") await rpc("removeTrash", id);
        else if (col === "dailyCandidates") { cands = cands.filter(x => x.id !== id); refresh(); await rpc("removeCand", id); }
        else throw new Error("unsupported");
      },
      async get() { const d = col === "trash" ? await rpc("getTrash", id) : null; return { exists: !!d, data: () => d }; }
    };
  }
};
async function reloadAll() {
  try {
    const rev0 = writeRev, d = await rpc("loadAll");
    if (loaded && (writeRev !== rev0 || pendingWrites > 0)) { setTimeout(reloadAll, 1500); return; }   // 読み込み中に書き込みがあった: この結果は古いので使わず、少し待ってもう一度
    works = d.works || []; daily = d.daily || {}; cands = d.cands || []; taste = d.taste || {}; services = d.services || []; picks = d.picks || []; chats = d.chats || []; sheetUrl = d.sheetUrl || ""; refreshInfo = d.refreshInfo && d.refreshInfo.lastRunAt ? d.refreshInfo : null;
    loaded = true; dbState = "ready"; lastLoad = Date.now();
  } catch (e) { if (!loaded) { dbState = "off"; loadError = e.message || ""; } }
  refresh();
}
// 前回のデータを端末に控えておき、開いた直後はそれをすぐ表示する。そのあと、サーバーから最新を取り直して入れ替える（サーバーの返事に数秒かかるため）
const CACHE_KEY = "sakuhinCache1";
function loadCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); if (!c || c.v !== 1 || !c.works) return false;
    works = c.works; daily = c.daily || {}; cands = c.cands || []; taste = c.taste || {}; services = c.services || []; picks = c.picks || []; sheetUrl = c.sheetUrl || ""; refreshInfo = c.refreshInfo || null;
    loaded = true; dbState = "ready"; return true;
  } catch (e) { return false; }
}
let cacheTimer = 0;
function saveCacheSoon() {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ v: 1, works, daily, cands, taste, services, picks, sheetUrl, refreshInfo, at: Date.now() })); } catch (e) {} }, 1000);
}
loadCache();
reloadAll();
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - lastLoad > 60000) reloadAll(); });
// 右上の「今すぐ更新」: サーバーで最新話・★を取り直す（毎朝の自動更新と同じ処理）
let refreshing = false;
async function runRefresh() {
  const rb = $("#refreshBtn"); if (!rb || refreshing) return;
  refreshing = true; rb.disabled = true; rb.textContent = "更新中…";
  try { const r = await rpc("refreshNow"); await reloadAll(); const b = $("#refreshBtn"); if (b) { b.textContent = "更新しました"; b.title = r.summary || ""; } }
  catch (e) { const b = $("#refreshBtn"); if (b) b.textContent = "失敗"; }
  setTimeout(() => { refreshing = false; const b = $("#refreshBtn"); if (b) { b.disabled = false; b.textContent = "今すぐ更新"; } }, 3000);
}
const loadingHtml = () => dbState === "off"
  ? `<p class="msg">データを読み込めませんでした。Googleにログインした状態で開き直してください。${esc(loadError)}</p>`
  : `<p class="note">読み込んでいます…</p>`;

// ===== ルーター =====
let view = "follow", detailId = null, detailBuilt = false, chatId = null;
// 2026-12-12: 最初の画面は、さんぽっどキャストのような4つの一覧の表（ユーザー決定）。BOX=開いている一覧（""=表）
const BOXES = ["follow", "cand", "queue", "rec"], BOXL = { follow: "追いかけ", cand: "追いかけ候補", queue: "観たい", rec: "おすすめ" };
let BOX = "", SELM = false; const SEL = new Set();   // SELM=「選択」で選んでいるあいだ、SEL=選んだ行（"f|mon:0" の形）
function parseHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("w-")) { view = "detail"; detailId = h.slice(2); }
  else if (h.startsWith("chat-")) { view = "chat"; chatId = h.slice(5); detailId = null; }
  else if (h === "taste") { view = "chat"; chatId = "taste"; detailId = null; }
  else if (h.startsWith("box-")) { detailId = null; view = "queue"; swapBox(BOXES.includes(h.slice(4)) ? h.slice(4) : ""); }
  else { detailId = null; view = { "": "queue", follow: "queue", queue: "queue", chat: "chats" }[h] || "queue"; swapBox(""); }
}
function renderView() {
  app.dataset.view = view; detailBuilt = false; formDirty = false; if (view !== "watched" && view !== "queue") openCard = null;
  ({ watched: () => renderList("watched"), queue: () => renderList("queue"), follow: renderFollow, chats: renderChatList, chat: renderChat, detail: renderDetail })[view]();
  if (view !== "chat" && view !== "follow") scTo(0);
}
function refresh() {
  if (loaded) saveCacheSoon();
  const sd = $("#syncd"); if (sd) sd.outerHTML = syncHtml();
  if (view === "watched" || view === "queue") { if (!(openCard && formDirty)) drawList(); if (view === "queue" && !formDirty) drawDaily(); }   // 入力中は、データ更新で入力を消さない
  else if (view === "follow") { if (!formDirty) drawFollow(); }
  else if (view === "chats") drawChatList();
  else if (view === "chat") { const c = chats.find(x => x.id === chatId); if (c && c.kind === "taste") drawTaste(); else if (c && c.kind === "services") drawServices(); }
  else if (view === "detail" && !detailBuilt) renderDetail();
}
window.addEventListener("hashchange", () => { parseHash(); renderView(); });

// ===== 一覧 =====
let F = Object.assign({ kind: "all", q: "", sort: "score", qsort: "aff", qstatus: "queue" }, store.get("filt") || {});
let shown = 60;
const scoreOf = (w, st) => st === "watched" ? w.rating : w.avg;
const SORTS = {
  score: st => (a, b) => (scoreOf(b, st) ?? -1) - (scoreOf(a, st) ?? -1) || String(a.title).localeCompare(String(b.title), "ja"),
  new: () => (a, b) => String(b.finishedAt || b.createdAt || "").localeCompare(String(a.finishedAt || a.createdAt || "")) || (b.order || 0) - (a.order || 0),
  title: () => (a, b) => String(a.title).localeCompare(String(b.title), "ja")
};
// 好みに近い順（観たい）: 参考スコア・種類ごとの自分の平均★・見た作品と同じシリーズか・好みの傾向のキーワードから点を付ける（AIは呼ばず、この画面の中で計算）
const gramsOf = t => {
  const s = normT(t).replace(/[・、。！？!?\-～〜:：「」『』()（）\[\]【】'"“”.,&＆]/g, "");
  if (s.length < 4) return s ? [s] : [];
  const g = new Set(); for (let i = 0; i + 4 <= s.length; i++) g.add(s.slice(i, i + 4)); return [...g];
};
function buildAffinity() {
  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const watched = works.filter(w => w.status === "watched"), rated = watched.filter(w => w.rating != null), all = mean(rated.map(w => w.rating));
  const kindAdj = {};
  KINDS.forEach(([k]) => { const r = rated.filter(w => w.kind === k); kindAdj[k] = r.length >= 5 ? Math.max(-1, Math.min(1, mean(r.map(w => w.rating)) - all)) : 0; });
  const df = new Map(); works.forEach(w => gramsOf(w.title).forEach(g => df.set(g, (df.get(g) || 0) + 1)));
  const idx = new Map();
  watched.forEach((w, i) => { const wt = w.rating != null ? w.rating - 3.5 : 0.3; gramsOf(w.title).forEach(g => { if ((df.get(g) || 0) > 12) return; if (!idx.has(g)) idx.set(g, []); idx.get(g).push([i, wt]); }); });
  const tr = (Array.isArray(taste?.traits) ? taste.traits : []).map(t => ({
    dis: t.kind === "dislike",
    toks: String(t.text || "").replace(/[★☆][\d.\-]+/g, "").replace(/（[^）]*）|\([^)]*\)/g, "").replace(/全\d+期|全部|全て|など|＋/g, "・").split(/[・、,，／/\s]+/).map(normT).filter(x => x.length >= 3 && !/^(第\d+\S?|シーズン\d+|season\d+)$/i.test(x))
  }));
  return w => {
    let s = ((w.avg ?? 3.5) - 3.5) * 2 + (kindAdj[w.kind] || 0);
    const best = new Map();
    gramsOf(w.title).forEach(g => (idx.get(g) || []).forEach(([i, wt]) => { if (!best.has(i) || Math.abs(wt) > Math.abs(best.get(i))) best.set(i, wt); }));
    const top = [...best.values()].sort((a, b) => Math.abs(b) - Math.abs(a)).slice(0, 2);
    s += Math.max(-3, Math.min(3, top.reduce((x, y) => x + y, 0) * 1.2));
    const t = normT(w.title);
    tr.forEach(x => { if (x.toks.some(k => t.includes(k))) s += x.dis ? -1.2 : 1.5; });
    return s;
  };
}
function cardHtml(w, st, badge) {
  const bits = [];
  if (w.creator) bits.push(esc(w.creator));
  if (w.period) bits.push(esc(w.period));
  if (w.service) bits.push(esc(w.service));
  let score = "";
  if (w.status === "watched") score = w.rating != null ? `<div class="score"><b>${w.rating.toFixed(1)}</b><small>★</small></div>` : `<div class="score avg"><b>–</b><small>未採点</small></div>`;
  else if (w.avg != null) score = `<div class="score avg" title="Filmarksなどの平均"><b>${w.avg.toFixed(1)}</b></div>`;   // 2026-12-09: 「平均」の字は札ごとに出さず、一覧の上に1回だけ
  let extra = "";
  if (w.progress) extra += `<p class="snip">${esc(w.progress)}</p>`;
  else if (w.waitFor) extra += `<p class="snip">待っているもの: ${esc(w.waitFor)}${w.dueDate ? `（${esc(w.dueDate)}）` : ""}</p>`;
  else if (w.note) extra += `<p class="snip">${esc(w.note)}</p>`;
  const due = dueBadge(w);
  // 2026-12-04: 観たいの作品は、契約中の有料サービスで見放題なら「Netflixで見放題」を出す（Filmarksの配信情報。次に見るものを選びやすく）
  const vod = w.status === "queue" && w.kind !== "book" && w.kind !== "manga" ? paidSvcs(w) : [];
  if (vod.length) extra = `<p class="snip vodl">${esc(vod.join("・"))}で見放題</p>` + extra;
  // 2026-12-09: Filmarksのポスター。2026-12-11: 絵が無い作品も同じ場所を空けておく（開いてから押すと、拡大・自分の画像を入れる）
  const pic = picOf(w) ? `<img class="cpic" data-pic="${esc(w.id)}" src="${esc(w.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="cpic nopic" data-pic="${esc(w.id)}" aria-label="画像を入れる">＋</span>`;
  return `<div class="cardw"><button class="card ${openCard === w.id ? "open" : ""} hasimg" type="button" data-id="${esc(w.id)}">
    ${pic}<div class="cmain"><div class="cline"><span class="kb k-${esc(w.kind)}">${KL[w.kind] || "その他"}</span>${badge || ""}${due}${(w.tags || []).filter(t => t !== BAD_TAG).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    <h3>${esc(w.title)}</h3>${bits.length ? `<div class="meta">${bits.join(" ・ ")}</div>` : ""}${extra}</div>${score}</button>${openCard === w.id ? `<div class="cdetail"><div class="cline"><a class="ext" href="${esc(searchUrl(w.title, w.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a>${watchLink(w)}</div>${detailFormHtml(w)}</div>` : ""}</div>`;
}
function dueBadge(w) {
  if (!w.deadline || w.status === "watched" || w.status === "dropped") return "";
  const d = Math.ceil((Date.parse(w.deadline + "T00:00:00") - Date.now()) / 864e5);
  if (isNaN(d)) return "";
  return d < 0 ? `<span class="due late">配信終了 ${-d}日前</span>` : `<span class="due ${d <= 7 ? "late" : ""}">終了まで${d}日</span>`;
}
// 作品をタップすると、その場で広がって入力できる（別の画面には移動しない）。もう一度タップすると、その作品を起点に閉じる。同時に開くのは1つだけ
let openCard = null;
// 2026-12-11: 札の絵。閉じている札では、絵を押しても札が開くだけ。開いている札で絵を押すと、拡大して出す（絵が無ければ、自分の画像を入れる画面）
document.addEventListener("click", e => {
  const el = e.target.closest && e.target.closest("[data-pic]"); if (!el) return;
  const row = el.closest(".dline"), card = el.closest(".card"), mm = el.closest(".swr");
  if (mm) { if (SELM) return; }   // 2026-12-13（本人の指摘）: 一覧の行は、閉じていても絵を1回押せば拡大
  if (row) { if (!row.classList.contains("open")) { const t = row.querySelector("[data-tg]"); if (t) t.click(); return; } }
  else if (card) { if (!card.classList.contains("open")) return; }   // 閉じている札: そのまま札のクリック（開く）に任せる
  e.preventDefault(); e.stopImmediatePropagation(); picSheet(el.dataset.pic);
}, true);
// 画像を小さくして（横300pxまで）、表に入る大きさの文字列（data URL）にする
function shrinkImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      for (const [W, q] of [[300, .72], [260, .6], [220, .5], [180, .45]]) {
        const k = Math.min(1, W / im.naturalWidth), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        const d = c.toDataURL("image/jpeg", q); if (d.length < 45000) return res(d);   // スプレッドシートの1マスは5万字まで
      }
      rej(new Error("画像が大きすぎます"));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("画像を読めませんでした")); };
    im.src = url;
  });
}
function picSheet(id) {
  const w = works.find(x => x.id === id); if (!w) return;
  const has = !!picOf(w), old = document.getElementById("picOv"); if (old) old.remove();
  const ov = document.createElement("div"); ov.id = "picOv"; ov.className = "picov";
  ov.innerHTML = `<div class="picbox" role="dialog" aria-label="${esc(w.title)}の画像">${has ? `<img class="picbig" draggable="false" src="${esc(w.img)}" alt="" referrerpolicy="no-referrer">` : `<p class="note">この作品には、まだ画像がありません。</p>`}
    <p class="pictitle">${esc(w.title)}</p>
    <label class="btn picfile">${has ? "写真から選んで入れ替える" : "写真から選ぶ"}<input type="file" accept="image/*" hidden></label>
    <p class="msg picmsg"></p>
    <div class="row picend">${has ? `<button class="linkbtn" type="button" data-pd>画像を外す</button>` : "<span></span>"}</div><button class="picx" type="button" data-pc aria-label="閉じる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;
  document.body.appendChild(ov);
  const msg = ov.querySelector(".picmsg"), close = () => ov.remove();
  const save = async (v, label) => {
    if (!db) return; msg.textContent = label; ov.querySelectorAll("button, input").forEach(x => x.disabled = true);
    const prev = w.img || "";
    try { await db.doc("works/" + id).update({ img: v, updatedAt: now() }); close(); }
    catch (e) { w.img = prev; refresh(); msg.textContent = "保存できませんでした。もう一度試してください。"; ov.querySelectorAll("button, input").forEach(x => x.disabled = false); }
  };
  ov.addEventListener("click", e => { if (e.target === ov) close(); });   // 外側を押すと閉じる
  ov.querySelector("[data-pc]").onclick = close;
  const del = ov.querySelector("[data-pd]"); if (del) del.onclick = () => save("-", "外しています…");
  ov.querySelector("input[type=file]").onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return; msg.textContent = "画像を小さくしています…";
    try { await save(await shrinkImage(f), "保存しています…"); } catch (er) { msg.textContent = String((er && er.message) || er); }
  };
  // 2026-12-12: 絵（札のどこでも）を押したまま下に動かすと閉じる。少しだけなら元に戻る
  const bx = ov.querySelector(".picbox"); let P = null, moved = false;
  bx.addEventListener("pointerdown", e => { if (e.button) return; moved = false; P = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, pts: [[e.timeStamp, e.clientY]] }; });
  bx.addEventListener("pointermove", e => {
    if (!P || e.pointerId !== P.id) return;
    const dy = e.clientY - P.y, dx = e.clientX - P.x;
    if (!P.on) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { P = null; return; }   // 横の動きは無視
      if (dy < 8) return;
      P.on = moved = true; try { bx.setPointerCapture(e.pointerId); } catch (x) {}
      bx.style.transition = ov.style.transition = "none";
    }
    P.d = Math.max(0, dy); P.pts = P.pts.filter(t => e.timeStamp - t[0] < 100).concat([[e.timeStamp, e.clientY]]);
    bx.style.transform = `translateY(${P.d}px)`; ov.style.background = `rgba(20, 20, 35, ${.72 * Math.max(0, 1 - P.d / 500)})`;
  });
  const drop = cancel => {
    if (!P) return; const p = P; P = null; if (!p.on) return;
    const a = p.pts[0], z = p.pts[p.pts.length - 1], v = z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0;
    bx.style.transition = "transform .2s ease-out"; ov.style.transition = "background .2s";
    if (!cancel && (p.d > 90 || (p.d > 24 && v > .5))) { bx.style.transform = "translateY(100vh)"; ov.style.background = "rgba(20, 20, 35, 0)"; ov.style.pointerEvents = "none"; setTimeout(close, 200); }
    else { bx.style.transform = ""; ov.style.background = ""; }
  };
  bx.addEventListener("pointerup", () => drop(false)); bx.addEventListener("pointercancel", () => drop(true));
  ov.addEventListener("pointerdown", () => { moved = false; }, true);
  ov.addEventListener("click", e => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);   // 動かしたあとに、下のボタンを押したことにしない
}
function bindCards(box) {
  box.querySelectorAll(".card").forEach(b => b.onclick = () => {
    const id = b.dataset.id, find = () => box.querySelector('.card[data-id="' + id + '"]'), top0 = b.getBoundingClientRect().top;
    openCard = openCard === id ? null : id; formDirty = false;
    drawList(); keepPos(find, top0);
  });
  const w = works.find(x => x.id === openCard); if (w && box.querySelector("#dform")) bindDetailForm(w, () => { openCard = null; drawList(); });
}
// 2026-12-09: 検索窓は1つ。打つと登録ずみの作品を絞り込み、「＋ ネットで探す」（またはEnter）で Filmarks（アニメ・ドラマ・映画）とブクログ（本・漫画）からも探す。
// まだ入っていない作品だけを候補に出し、「追加」で今のチップ（観たい／リリース待ち／中断）に入れる。★・公開年・見放題の配信先・絵も一緒に入る。
// 見つからない作品は、種類を選んで「そのまま追加」
let addCands = [], netQ = "";
// 本・漫画（ブクログの候補。path なし）は、名前と種類が同じ物だけを「登録ずみ」とする（同じ名前のアニメと漫画は別々に足せる）
const haveWork = c => works.find(w => c.path ? ((w.fmPath && w.fmPath === c.path) || (normT(w.title) === normT(c.title) && w.kind !== "manga" && w.kind !== "book")) : (normT(w.title) === normT(c.title) && w.kind === c.kind));
const addStatus = () => view === "queue" ? (F.qstatus || "queue") : "watched";
const addMsg = t => { const m = $("#addMsg"); if (m) m.textContent = t; };
function drawNet() {
  const box = $("#netBox"); if (!box) return;
  if (!netQ) { box.innerHTML = ""; return; }
  const fresh = addCands.filter(c => !haveWork(c)), had = addCands.length - fresh.length;
  box.innerHTML = `<section class="netbox"><div class="nethead"><b>ネットの候補（まだ入っていない作品）</b><button class="linkbtn" type="button" id="netClose" aria-label="閉じる">閉じる</button></div>
    ${fresh.length ? `<div class="scands">${fresh.map(c => `<div class="scand">${picOf(c) ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="noimg"></span>`}<div class="cbody"><b>${esc(c.title)}</b><span class="meta">${KL[c.kind] || ""}${c.release ? "・" + esc(c.release.slice(0, 4)) : ""}${c.score != null ? "・★" + c.score.toFixed(1) : ""}</span>${c.vod && c.vod.length ? `<span class="meta">${esc(c.vod.slice(0, 4).join("・"))}${c.vod.length > 4 ? " ほか" : ""}</span>` : c.creator ? `<span class="meta">${esc(c.creator)}</span>` : ""}</div><button class="btn" type="button" data-ac="${addCands.indexOf(c)}">追加</button></div>`).join("")}</div>` : `<p class="note">${addCands.length ? "" : "ネットでは見つかりませんでした。"}</p>`}
    ${had ? `<p class="note">登録ずみの${had}件は、下の一覧に出ています。</p>` : ""}
    <div class="arow"><span class="meta">見つからないとき:</span><select class="input" id="rawKind" aria-label="種類">${KINDS.map(([k, l]) => `<option value="${k}" ${k === "other" ? "selected" : ""}>${l}</option>`).join("")}</select><button class="btn ghost" type="button" id="addRaw">「${esc(netQ)}」をそのまま追加</button></div></section>`;
  $("#netClose").onclick = () => { netQ = ""; addCands = []; drawNet(); };
  box.querySelectorAll("[data-ac]").forEach(b => b.onclick = async () => {
    const c = addCands[+b.dataset.ac]; if (!c || haveWork(c)) return;
    b.disabled = true; b.textContent = "追加中…";
    try {
      await db.collection("works").add(newWork({ title: c.title, kind: c.kind, status: addStatus(), avg: c.score, period: c.release ? c.release.slice(0, 4) : "", vod: (c.vod || []).join("、"), vodAt: c.path ? today() : "", fmPath: c.path || "", img: c.img || "", creator: c.creator || "" }));
      addMsg(`「${c.title}」を${SL[addStatus()]}に追加しました。`); drawNet();
    } catch { b.disabled = false; b.textContent = "追加"; addMsg("保存できませんでした。もう一度試してください。"); }
  });
  $("#addRaw").onclick = async () => {
    const kind = $("#rawKind").value, same = works.find(w => w.title === netQ && w.kind === kind);
    if (same) { location.hash = "w-" + same.id; return; }
    try { await db.collection("works").add(newWork({ title: netQ, kind, status: addStatus() })); addMsg(`「${netQ}」を${SL[addStatus()]}に追加しました。`); netQ = ""; addCands = []; drawNet(); }
    catch { addMsg("保存できませんでした。もう一度試してください。"); }
  };
}
// 2026-12-11: 検索窓はSafariのように画面の下。キーボードが出ているあいだは、バーをキーボードのすぐ上に移し、一覧も見えている範囲に収める
(function () {
  const vv = window.visualViewport, root = document.documentElement; if (!vv) return;
  const fit = () => {
    const a = document.activeElement, on = !!(a && a.id === "q") && vv.scale < 1.05, kb = on ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
    root.classList.toggle("qtyping", on); root.style.setProperty("--kb", kb + "px"); root.style.setProperty("--vt", (on ? Math.round(vv.offsetTop) : 0) + "px");
  };
  vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit);
  document.addEventListener("focusin", fit); document.addEventListener("focusout", () => setTimeout(fit, 60));
})();
// 2026-12-12: ＋の画面（ユーザー決定）。下のバーはそのまま上に残し、＋は同じ場所で×（閉じる）になり、検索窓は「作品名を入れてネットで探す」になる。
// 画面の中身は新しく追いかける候補（drawDaily が描く）。バーを上に残すため、dialog ではなく、バーより下の重なりに置く
const csOpen = () => document.documentElement.classList.contains("csopen");
function openCandSheet() {
  let d = document.getElementById("cs");
  const host = document.getElementById("scr") || document.body;   // 下のバーと同じ重なりの中に置く（body に置くと、バーより上に重なってしまう）
  if (!d || d.parentNode !== host) {
    if (d) { d.remove(); const ob = document.getElementById("csbk"); if (ob) ob.remove(); }
    const bk = document.createElement("div"); bk.id = "csbk"; host.appendChild(bk); bk.onclick = closeCandSheet;
    d = document.createElement("div"); d.id = "cs"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "追加する"); host.appendChild(d);
    d.innerHTML = `<div class="hd"><h2>追加する</h2></div><div class="cap">新しく追いかける候補</div><div id="csBody"></div>`;
  }
  const q = $("#q"); q.value = ""; F.q = ""; $("#qx").hidden = true; drawList();
  document.documentElement.classList.add("csopen"); $("#qForm").classList.remove("hasq"); q.placeholder = "作品名で探す"; $("#netBtn").setAttribute("aria-label", "閉じる");
  d.scrollTop = 0; drawDaily();
}
function closeCandSheet() {
  if (!csOpen()) return;
  document.documentElement.classList.remove("csopen"); const q = $("#q"); if (q) { q.placeholder = "検索"; q.blur(); } const b = $("#netBtn"); if (b) b.setAttribute("aria-label", "ネットで探して追加");
  drawDaily();
}
async function netSearch() {
  const q = String($("#q").value || "").trim(), b = $("#netBtn");
  if (csOpen()) { closeCandSheet(); if (!q) return; }   // ＋の画面では、何も打っていなければ×（閉じる）、打っていればネットで探す
  else if (!q) return;
  b.disabled = true; b.classList.add("busy"); $("#q").blur(); scTo(0); addMsg("ネットで探しています…");
  try { addCands = (await rpc("searchWorks", q)) || []; netQ = q; addMsg(""); drawNet(); }
  catch { addMsg("ネットで探せませんでした。少しして、もう一度試してください。"); }
  finally { b.disabled = false; b.classList.remove("busy"); }
}
// 登録ずみの作品の絵（Filmarksのポスター）がまだ無いものを、サーバーで少しずつ集める（観たいを開いたとき、1回につき最大20件×数回）
// 2026-12-11: Filmarksに絵が無い作品は、配信サイトのロゴや顔の写真（/fit_lossless/・/fill/）を拾ってしまうので、絵なしとして扱う
function picOf(w) { const u = (w && w.img) || ""; return u === "-" || /filmarks|cloudfront\.net\/variants\//.test(u) && /\/(fit_lossless|fill)\//.test(u) ? "" : u; }
let posterBusy = false, posterDone = false;
async function fillPosters() {
  if (posterBusy || posterDone || !loaded) return;
  if (!works.some(w => !w.img && ["anime", "drama", "movie", "manga", "book"].includes(w.kind) && w.status !== "watched")) { posterDone = true; return; }
  posterBusy = true;
  try {
    for (let n = 0; n < 15; n++) {
      const r = await rpc("fillPosters", 20); if (!r) break;
      Object.entries(r.imgs || {}).forEach(([id, img]) => { const w = works.find(x => x.id === id); if (w) w.img = img; });
      if (view === "queue" && !(openCard && formDirty)) drawList();
      if (view === "queue" && !formDirty) drawDaily();   // 毎週の作品の札の絵も出す
      if (!r.rest || !Object.keys(r.imgs || {}).length) break;
    }
    posterDone = true; saveCacheSoon();
  } catch (e) {} finally { posterBusy = false; }
}
const nextOrder = () => works.reduce((m, w) => Math.max(m, w.order || 0), 0) + 1;
function newWork(o) {
  return { title: "", kind: "other", status: "queue", rating: null, avg: null, note: "", memo: "", tags: [], service: "", period: "", progress: "", creator: "", waitFor: "", dueDate: "", deadline: "", checkedAt: "", source: "app", order: nextOrder(), createdAt: now(), updatedAt: now(), ...o };
}

// ===== フィルタ（2026-12-12。日々記録帳の左下の3本線と同じ形） =====
// 種類どうし・配信サイトどうしは「どれか1つに当てはまれば出す」、種類と配信サイトは「両方に当てはまる物だけ出す」
let FF = { kinds: [], svcs: [], now: false }, FD = null;   // FD=選んでいる途中（チェックを押すまで効かない）
const ffOn = () => FF.kinds.length > 0 || FF.svcs.length > 0 || FF.now || FF.un || FF.bad || (BOX === "queue" && (F.qstatus || "queue") !== "queue");
// 2026-12-12: 観たい・リリース待ち・中断と並び順も、3本線の中で選ぶ（ユーザー決定）。並び順は「しぼる」ではないので、変えても3本線は青くしない
// 2026-12-12: 「最新まで見た」と「新しく追いかける候補」は、ふだんはしまう。3本線の「表示」で出す（ユーザー決定）。覚えておく
// 2026-12-12: フィルタは一覧ごとに別々（ユーザー決定）。表示（最新まで見た・いまいち）は一覧ごとに覚える。いまいちは、ふだんは出さない
const FFS = {}, VISS = store.get("sk-viss") || {}, visDef = () => ({ seen: false, cand: false, bad: false });
let VIS = visDef(), visN = { seen: 0, cand: 0, bad: 0 };
function swapBox(b) { if (typeof selOff === "function") selOff(); FFS[BOX] = FF; VISS[BOX] = VIS; BOX = b; FF = FFS[b] || Object.assign({ kinds: [], svcs: [], now: false, un: false, bad: false }, (store.get("sk-ffs") || {})[b] || {}); VIS = Object.assign(visDef(), VISS[b] || {}); }
// 2026-12-12: いまいちは印だけ（一覧から消さない。メールのフラグと同じ）。「表示」で 未視聴（un）・いまいち（bad）にチェックを入れたら、そのどちらかに当てはまる物だけ出す
const fShow = (un, bad) => (!FF.un && !FF.bad) || (FF.un && un) || (FF.bad && bad);
const saveFF = () => { const all = store.get("sk-ffs") || {}; all[BOX] = FF; store.set("sk-ffs", all); };
const UNL = { follow: "未視聴", cand: "新着", queue: "今すぐ見られる" };
const QST = [["queue", "観たい", "♡"], ["waiting", "リリース待ち", "⏳"], ["dropped", "中断", "⏸"]];
const QSORT = [["aff", "好みに近い順"], ["score", "平均スコア順"], ["new", "新しい順"], ["title", "五十音順"]];
const canWork = w => w.kind !== "book" && w.kind !== "manga" && paidSvcs(w).length > 0;
// 選べる配信サイト: 毎週の作品で使う4つ＋設定に登録してあるもの（終了済み・おすすめは除く）
const ffSvcs = () => { const l = SVC_ORDER.map(k => SVC[k].label); services.filter(x => x.type !== "rec" && svcActive(x)).forEach(x => { if (!l.some(y => normT(y) === normT(x.name))) l.push(x.name); }); return l; };
function svcOfWork(w, name) {
  if (w.kind === "book" || w.kind === "manga") return false;
  const n = normT(name), names = [n].concat((SVC_ALIAS[n] || []).map(normT)), own = normT(w.service || "");
  return String(w.vod || "").split(/[、,]/).map(normT).some(v => v && names.includes(v)) || names.some(x => own.includes(x));
}
const svcOfItem = (s, name) => { const k = pickSvc(s); return k ? normT(SVC[k].label) === normT(name) : normT(s.service || "").includes(normT(name)); };   // 毎週の作品は、札に出ている「見るサイト」で決める
const ffWork = (w, f = FF) => (!f.kinds.length || f.kinds.includes(w.kind)) && (!f.svcs.length || f.svcs.some(n => svcOfWork(w, n)));
const ffItem = (s, f = FF) => { const kd = s.kind || (works.find(x => x.id === s.workId) || {}).kind || "other"; return (!f.kinds.length || f.kinds.includes(kd)) && (!f.svcs.length || f.svcs.some(n => svcOfItem(s, n))); };
function ffApply() { shown = 60; scTo(0); firstDraw = true; drawDaily(); drawList(); }
let SRCH = false;   // 2026-12-14: 虫めがねで検索窓を開いている間（×で閉じるまで）
function drawBar() {
  const b = $("#qForm"); if (!b) return; const on = ffOn() && !SELM;
  const fb = $("#fbtn"); if (fb && fb.dataset.m !== String(SELM)) { fb.dataset.m = String(SELM); fb.innerHTML = SELM ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M6.5 12h11M9.5 17h5"/></svg>'; }
  b.classList.toggle("on", on); b.classList.toggle("qopen", SRCH || !!F.q || document.activeElement === $("#q"));
  $("#fbtn").setAttribute("aria-label", SELM ? "選んだ作品を動かす" : on ? "しぼるのをやめる" : "しぼる");
  const stl = BOX === "queue" && (F.qstatus || "queue") !== "queue" ? [QST.find(x => x[0] === F.qstatus)[1]] : [];
  $("#flab span").textContent = stl.concat(FF.un || FF.now ? [UNL[BOX] || "未視聴"] : [], FF.bad ? ["いまいち"] : [], FF.kinds.map(k => KL[k]), FF.svcs).join("、") + " ⌄";
}
function openFl() {
  let d = document.getElementById("fl");
  if (!d) {
    d = document.createElement("dialog"); d.id = "fl"; document.body.appendChild(d);
    d.addEventListener("click", ev => {
      if (ev.target === d) { const r = d.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) d.close(); return; }
      const b = ev.target.closest("button"); if (!b) return;
      if (b.id === "fok") { const { qstatus, qsort, vis, ...rest } = FD; FF = rest; saveFF(); F.qstatus = qstatus; F.qsort = qsort; VIS = vis; VISS[BOX] = VIS; store.set("sk-viss", VISS); store.set("filt", { ...F, q: "" }); d.close(); ffApply(); return; }
      if (b.dataset.fq) { FD.qstatus = b.dataset.fq; drawFl(d); return; }   // 一覧を変えると数が変わるので描き直す
      if (b.dataset.fo) { FD.qsort = b.dataset.fo; d.querySelectorAll("[data-fo]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return; }
      const flip = (l, v) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); return i < 0; };
      if (b.dataset.fk) { const on = flip(FD.kinds, b.dataset.fk); FD.kinds = KINDS.map(k => k[0]).filter(k => FD.kinds.includes(k)); b.setAttribute("aria-pressed", String(on)); }
      else if (b.dataset.fs) b.setAttribute("aria-pressed", String(flip(FD.svcs, b.dataset.fs)));
      else if ("fn" in b.dataset) { FD.now = !FD.now; b.setAttribute("aria-pressed", String(FD.now)); }
      else if (b.dataset.fv) { const k = b.dataset.fv; FD[k] = !FD[k]; b.setAttribute("aria-pressed", String(FD[k])); }
    });
  }
  FD = { kinds: FF.kinds.slice(), svcs: FF.svcs.slice(), now: false, un: !!(FF.un || FF.now), bad: !!FF.bad, qstatus: F.qstatus || "queue", qsort: F.qsort || "aff", vis: { ...VIS } };
  drawFl(d); d.showModal(); d.scrollTop = 0;
}
function drawFl(d) {
  const ck = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 5L19 6.5"/></svg>', B = BOX || "queue";
  const its = DAYS.flatMap(([k]) => itemsOf(daily[k])), ids = new Set(its.map(s => s.workId).filter(Boolean)), lst = FD.qstatus, ws = works.filter(w => w.status === lst && !ids.has(w.id));
  const cl = candList(), rl = recs.items, kOk = (x, f) => !f.kinds.length || f.kinds.includes(x.kind);
  const cnt = f => (B === "follow" ? its.filter(s => ffItem(s, f)).length : B === "cand" ? cl.filter(c => ffItem(c, f)).length : B === "rec" ? rl.filter(x => kOk(x, f)).length : ws.filter(w => ffWork(w, f)).length) || "";
  const ico = { anime: "🌸", drama: "📺", movie: "🎬", manga: "💬", book: "📖", other: "✨" };
  const badN = B === "follow" ? its.filter(isBadItem).length : B === "cand" ? cl.filter(c => candBad.has(c.id)).length : B === "rec" ? rl.filter(x => recBad.has(x.title)).length : works.filter(w => w.status === lst && isBadW(w)).length;
  const sw = (k, ic, l, n) => `<button type="button" data-fv="${k}" aria-pressed="${!!FD[k]}"><i>${ic}</i><span>${l}<em>${n || ""}</em>${ck}</span></button>`;
  const unN = B === "follow" ? boxCounts().follow[1] : B === "cand" ? cl.filter(c => isFresh(c.day, c) && !candBad.has(c.id)).length : B === "queue" ? ws.filter(w => canWork(w) && !isBadW(w)).length : 0;
  d.innerHTML = `<div class="hd"><h2>フィルタ</h2><button type="button" id="fok" aria-label="決める">${ck}</button></div>
    <div class="cap">表示（チェックした物だけ出す）</div><div class="box">${UNL[B] ? sw("un", "●", UNL[B], unN) : ""}${sw("bad", "👎", "いまいち", badN)}</div>` +
    (B === "queue" ? `<div class="cap">一覧</div><div class="box">${QST.map(([k, l, i]) => `<button type="button" data-fq="${k}" aria-pressed="${FD.qstatus === k}"><i>${i}</i><span>${l}<em>${works.filter(w => w.status === k).length || ""}</em>${ck}</span></button>`).join("")}</div>
    <div class="cap">並び順</div><div class="box">${QSORT.map(([k, l]) => `<button type="button" data-fo="${k}" aria-pressed="${FD.qsort === k}"><i>↕</i><span>${l}<em></em>${ck}</span></button>`).join("")}</div>` : "") +
    `<div class="cap">種類</div><div class="box">${KINDS.map(([k, l]) => [k, l, cnt({ kinds: [k], svcs: [] })]).filter(([k, , c]) => c || FD.kinds.includes(k) || B === "queue").map(([k, l, c]) => `<button type="button" data-fk="${k}" aria-pressed="${FD.kinds.includes(k)}"><i>${ico[k] || ""}</i><span>${l}<em>${c}</em>${ck}</span></button>`).join("")}</div>` +
    (B === "rec" ? "" : `<div class="cap">見る配信サイト</div><div class="box">${ffSvcs().map(n => [n, cnt({ kinds: [], svcs: [n] })]).filter(([n, c]) => c || FD.svcs.includes(n)).map(([n, c]) => `<button type="button" data-fs="${esc(n)}" aria-pressed="${FD.svcs.includes(n)}"><i>▶</i><span>${esc(n)}<em>${c}</em>${ck}</span></button>`).join("")}</div>`) +
    "";
}
function renderList(st) {
  const isW = st === "watched";
  if (!isW) { F.kind = "all"; F.now = false; }   // 2026-12-12: 種類と「今すぐ見られる」は、左下の3本線（フィルタ）に移した
  // 2026-12-09: 観たいの上の「224作品」はチップ「観たい 224」と重なるのでやめ、その場所に日々記録帳への案内を出す。種類はチップをやめてプルダウンに
  app.innerHTML = header("", isW ? "rec" : "") +
    `<form class="qbar" id="qForm"><div class="fw"><button type="button" class="qside" id="fbtn" aria-label="しぼる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M6.5 12h11M9.5 17h5"/></svg></button><button type="button" id="flab"><b>フィルタ</b><span></span></button></div><div class="qpill"><svg class="qmag" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="q" type="search" enterkeyhint="search" placeholder="検索" aria-label="作品を探す" value="${esc(F.q)}" autocomplete="off"><button class="qx" type="button" id="qx" aria-label="検索をやめる"${F.q ? "" : " hidden"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><button type="button" class="qside" id="qbtn" aria-label="検索"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><a class="qside gearb" href="#chat" aria-label="設定"><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICON.chat}</svg></a><button class="qside qplus" type="button" id="netBtn" aria-label="検索をやめる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></form>
     <div class="bhead" id="bhead" hidden></div><p class="msg" id="addMsg"></p><div id="netBox"></div><div id="homeBox"></div>` +
    (isW ? "" : `<div id="dailyBox"></div><h3 class="qhead" id="qhead">観たい</h3>`) + (!isW ? "" : `
     <div class="row"><select class="input" id="kind" aria-label="種類"></select>
       <select class="input" id="sort" aria-label="並び順"><option value="score">★が高い順</option><option value="new">新しい順</option><option value="title">五十音順</option></select></div>`) + `
     <div id="listBox"></div><p class="note bfoot" id="bfoot"></p>`;
  bindTabs();
  if (isW) $("#sort").value = F.sort;
  $("#q").oninput = e => { if (csOpen()) { $("#qForm").classList.toggle("hasq", !!e.target.value.trim()); return; }   // ＋の画面では、打っても下の一覧はしぼらない
    F.q = e.target.value; $("#qx").hidden = !F.q; shown = 60; scTo(0); store.set("filt", { ...F, q: "" });
    if (!isW && BOX !== "queue" && F.q.trim()) { setBox("queue"); return; }   // 打つと、観たいの一覧で絞り込む
    drawList(); };
  if (isW) $("#sort").onchange = e => { if (isW) F.sort = e.target.value; else F.qsort = e.target.value; store.set("filt", { ...F, q: "" }); drawList(); };
  $("#qx").onclick = () => { F.q = $("#q").value = ""; $("#qx").hidden = true; $("#q").blur(); shown = 60; drawList(); };
  $("#fbtn").onclick = () => { if (SELM) return openSelMenu(); if (ffOn()) { FF = { kinds: [], svcs: [], now: false, un: false, bad: false }; saveFF(); F.qstatus = "queue"; store.set("filt", { ...F, q: "" }); ffApply(); } else openFl(); };   // 青いとき（しぼっているとき）は、押すと元に戻る（日々記録帳と同じ）
  $("#flab").onclick = openFl;
  $("#qbtn").onclick = () => { SRCH = true; $("#qForm").classList.add("qopen"); $("#q").focus(); };
  $("#q").addEventListener("focus", drawBar); $("#q").addEventListener("blur", () => setTimeout(drawBar, 80));
  const pill = $("#qForm .qpill"); if (pill) pill.onclick = e => { if (!e.target.closest("button, input")) $("#q").focus(); };   // 虫めがねや余白を押しても、打てるように
  $("#qForm").onsubmit = e => { e.preventDefault(); if (!$("#netBtn").classList.contains("busy")) netSearch(); };
  // 打っている途中に＋を押すと、キーボードが閉じてバーが動き、押したことにならないことがあるので、指を離した時点で探す
  $("#netBtn").addEventListener("mousedown", e => e.preventDefault());
  // 2026-12-12: キーボードが出ている間は、＋は×になり、押すとキーボードを下げるだけ（探すのはキーボードの検索で）（ユーザー決定）
  // 2026-12-14（本人の決定）: ＋はやめた。このボタンは検索窓の右の×で、押すと検索をやめる（ネットで探すのはキーボードの「検索」）
  const qClose = () => { SRCH = false; F.q = $("#q").value = ""; $("#qx").hidden = true; $("#q").blur(); shown = 60; drawList(); drawBar(); };
  $("#netBtn").addEventListener("touchend", e => { e.preventDefault(); qClose(); }, { passive: false });
  $("#netBtn").onclick = e => { e.preventDefault(); qClose(); };
  $("#q").addEventListener("blur", () => { const q = $("#q"); if (!q) return; $("#qForm").classList.remove("adding"); q.placeholder = "検索"; if (!q.value.trim()) addMsg(""); });
  if (!isW) { firstDraw = true; showBoxVis(); drawDaily(); }
  document.documentElement.style.setProperty("--qh", $("#qForm").offsetHeight + "px");   // 2026-12-11: 検索窓と「次に見る」は上に固定する（次に見るは検索窓のすぐ下）
  drawNet(); drawList(); fillPosters();
}
function drawList() {
  const box = $("#listBox"); if (!box) return;
  drawBar(); if (view === "queue") { drawHome(); drawBhead(); }
  if (!loaded) { box.innerHTML = view === "queue" && !BOX ? "" : loadingHtml(); return; }
  if (view === "queue" && BOX !== "queue") { if (BOX === "rec") drawRecList(box); else box.innerHTML = ""; return; }
  const st = view, lst = st === "queue" ? (F.qstatus || "queue") : "watched";
  const all = works.filter(w => w.status === lst);
  if (st === "queue") {
    const hd = $("#qhead"), n = works.filter(w => w.status === lst && ffWork(w) && (!FF.now || canWork(w))).length;   // 見出しに、今の一覧・数・並び順を出す（選ぶのは3本線の中）
    if (hd) hd.innerHTML = `${QST.find(x => x[0] === lst)[1]}<small class="qcnt">${n}</small><small class="qsrt">${(QSORT.find(x => x[0] === (lst === "queue" ? F.qsort : F.qsort === "aff" ? "score" : F.qsort)) || QSORT[1])[1]}</small>`;
  }
  const counts = {}; all.forEach(w => counts[w.kind] = (counts[w.kind] || 0) + 1);
  if (F.kind !== "all" && !counts[F.kind]) F.kind = "all";
  const ksel = $("#kind");
  if (ksel) ksel.innerHTML = [["all", "すべての種類"], ...KINDS.filter(([k]) => counts[k]).map(([k, l]) => [k, `${l}（${counts[k]}）`])].map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
  if (ksel) ksel.value = F.kind; if (ksel) ksel.onchange = () => { F.kind = ksel.value; shown = 60; store.set("filt", { ...F, q: "" }); drawList(); };
  // 2026-12-04: 「今すぐ見られる」= 契約中の有料サービスで見放題の作品だけに絞る（似たアプリの「自分の契約だけ」絞り込みを参考）
  const canNow = canWork, nowOn = st === "queue" && lst === "queue";
  let arr = all.filter(w => (F.kind === "all" || w.kind === F.kind) && (st !== "queue" || (ffWork(w) && fShow(canNow(w) && !isBadW(w), isBadW(w)))));
  const q = F.q.trim().toLowerCase();
  if (q) arr = arr.filter(w => [w.title, (w.tags || []).join(" "), w.note, w.memo, w.creator].join(" ").toLowerCase().includes(q));
  let badges = null;
  if (st === "queue" && lst === "queue" && F.qsort === "aff") {
    const f = buildAffinity(), sc = new Map(all.map(w => [w.id, f(w)]));
    const rank = new Map([...all].sort((a, b) => sc.get(b.id) - sc.get(a.id)).map((w, i) => [w.id, i]));
    arr.sort((a, b) => sc.get(b.id) - sc.get(a.id) || String(a.title).localeCompare(String(b.title), "ja"));
    badges = new Map(); all.forEach(w => { const r = rank.get(w.id); if (r < Math.max(5, Math.round(all.length * .1))) badges.set(w.id, `<span class="match">相性◎</span>`); else if (r < Math.round(all.length * .35)) badges.set(w.id, `<span class="match m2">相性○</span>`); });
  } else arr.sort(SORTS[st === "queue" ? (F.qsort === "aff" ? "score" : F.qsort) : F.sort](st === "queue" ? "queue" : st));
  const rated = all.filter(w => w.rating != null);
  if (st === "watched") $("#sub").textContent = `${all.length}作品${rated.length ? `・平均★${(rated.reduce((s, w) => s + w.rating, 0) / rated.length).toFixed(1)}` : ""}`;   // 2026-12-04: 要約は短く（長いと「中」だけが2行目に落ちていた）
  if (!all.length) { box.innerHTML = `<p class="empty">${st === "watched" ? "まだ記録がありません。下の検索窓の「＋」から入れるか、「相談」タブで見終わった作品を伝えてください。" : "観たい作品はまだありません。下の検索窓に作品名を入れて「＋」を押すと足せます。"}</p>`; return; }
  if (!arr.length) { box.innerHTML = `<p class="empty">${ffOn() && !F.q.trim() ? "フィルタに合う作品は、ここにはありません。" : "条件に合う作品がありません。"}${F.q.trim() ? "まだ入っていない作品なら、検索窓の右の「＋」でネットから探せます。" : ""}</p>`; return; }
  const avgNote = arr.slice(0, shown).some(w => w.status !== "watched" && w.avg != null) ? `<p class="avgnote">右の数字は、Filmarksなどの平均★</p>` : "";
  // 2026-12-11: 観たいは、契約中のサービスで見放題の作品を先に、そのほかを後に分けて並べる（それぞれの中は選んだ並び順のまま）
  let listHtml;
  if (nowOn) {
    const a1 = arr.filter(canNow), a2 = arr.filter(w => !canNow(w)); arr = a1.concat(a2);
    const vis = arr.slice(0, shown), v1 = vis.filter(canNow), v2 = vis.filter(w => !canNow(w)), cards = l => `<div class="flist">${l.map(w => qRow(w, st, badges)).join("")}</div>`;
    listHtml = (v1.length ? `<h4 class="qsub">見放題で見られる<small>${a1.length}</small></h4>${cards(v1)}` : "") + (v2.length ? `<h4 class="qsub">そのほか（見放題にない・本・漫画）<small>${a2.length}</small></h4>${cards(v2)}` : "");
  } else listHtml = st === "queue" ? `<div class="flist">${arr.slice(0, shown).map(w => qRow(w, st, badges)).join("")}</div>` : `<div class="list">${arr.slice(0, shown).map(w => cardHtml(w, st)).join("")}</div>`;
  box.innerHTML = `${st === "queue" ? "" : avgNote}${listHtml}` +
    (arr.length > shown ? `<div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost more" type="button" id="more">残り${arr.length - shown}件を表示</button></div>` : "");
  bindCards(box);
  const m = $("#more"); if (m) m.onclick = () => { shown += 60; drawList(); };
}

// ===== 毎日の夜8時（曜日ごとに、その日の夜8時までに更新されているNetflix・Hulu・TVerの毎週配信作品。1日に複数OK） =====
//   daily/<mon..sun>: { day, items: [{ workId, title, kind, service, airNote, ep(見終わった話数), total(最終話), finalDate(最終回の配信日), checkedAt }] }
//   dailyCandidates/*: { day, title, kind, service, airNote, total, finalDate, why, checkedAt }（選ぶのは追いかけタブ。「これにする」で選んで「確定する」で枠に入る）
const DAYS = [["mon", "月"], ["tue", "火"], ["wed", "水"], ["thu", "木"], ["fri", "金"], ["sat", "土"], ["sun", "日"]];
const DL = Object.fromEntries(DAYS);
const todayKey = () => ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()];
const STATE_LABEL = { empty: "未設定", done: "最終話まで見ました", final: "最終回を迎えました", near: "最終回が近い", ok: "" };
// 旧形式（1枠1作品: title などが直接入っている）も読めるようにする
const itemsOf = s => Array.isArray(s?.items) ? s.items : (s && s.title ? [{ workId: s.workId || "", title: s.title, kind: s.kind, service: s.service, airNote: s.airNote, ep: s.ep, total: s.total, finalDate: s.finalDate, checkedAt: s.checkedAt }] : []);
// 見たボタンは「スタンプ」。最新話まで見たら灰色になり、新しい話が出る（最新話が進む）と元の色に戻る。もう一度押すと取り消せる。
//   latest=最新話（毎朝の自動更新）、seenEp=スタンプした話数（旧 ep）、seenAt=スタンプした日時
const seenEpOf = s => Number(s.seenEp ?? s.ep) || 0;
const startOfCycle = day => { const idx = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }[day]; const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() - idx + 7) % 7)); return d.getTime(); };
function isSeen(day, s) {
  const latest = Number(s.latest) || 0;
  if (latest) return seenEpOf(s) >= latest;
  return !!s.seenAt && Date.parse(s.seenAt) >= startOfCycle(day);   // 最新話が未確認のときは、その曜日の更新日以降にスタンプしたかで見る
}
const latestText = s => s.latest
  ? `最新 第${esc(s.latest)}話${s.total ? `／全${esc(s.total)}話` : ""}${s.latestAt ? `（${esc(String(s.latestAt).slice(5, 10).replace("-", "/"))}確認）` : ""}`
  : `最新話は未確認${s.total ? `／全${esc(s.total)}話` : ""}`;
function itemState(s) {
  const total = Number(s.total) || 0, latest = Number(s.latest) || 0, seen = seenEpOf(s);
  if (total && seen >= total) return "done";
  if (total && latest >= total) return "final";
  const d = s.finalDate ? Math.ceil((Date.parse(s.finalDate + "T00:00:00") - Date.now()) / 864e5) : null;
  if ((total && latest && total - latest <= 1) || (total && !latest && total - seen <= 1) || (d !== null && !isNaN(d) && d <= 14)) return "near";
  return "ok";
}
function dayState(k) {
  const its = itemsOf(daily[k]); if (!its.length) return "empty";
  const st = its.map(itemState);
  return st.includes("done") ? "done" : st.includes("final") ? "final" : st.includes("near") ? "near" : "ok";
}
const needAlert = () => DAYS.filter(([k]) => dayState(k) !== "ok");
const ALERT_TEXT = "最終回が近い・終わった・未設定の曜日があります。下の候補から選べます。";
let picked = new Set(store.get("daily-picked") || []);
const savePicked = () => store.set("daily-picked", [...picked]);
// 候補の開閉: 自分で閉じたら、次に開いても閉じたまま。閉じたあとに新しい候補が増えたら、また開く（閉じた時点の候補のidを控えておく）
const candState = store.get("daily-cand") || {};
// 「最新まで見た」の開閉: 初期は閉じる。開いたら、描き直しても開いたまま（曜日ごとに覚える）
const seenState = store.get("daily-seenf") || {};
// 追いかけタブの曜日の開閉（開いている曜日）。新着の印: 前に確認した候補のid（candState）にない候補は「新着」。曜日を開いたら確認したことにして、開いているあいだだけ強調を残す（freshIds）
const openDays = new Set(), freshIds = {};
const isNewCand = (k, c) => { const rec = candState[k]; return !!rec && !(rec.ids || []).includes(c.id); };
const isFresh = (k, c) => isNewCand(k, c) || !!(freshIds[k] && freshIds[k].has(c.id));
const startOfCand = c => c && c.links && typeof c.links === "object" && c.links.start ? String(c.links.start) : "";
const mdw = ymd => { const d = new Date(ymd + "T00:00:00"); return `${d.getMonth() + 1}/${d.getDate()}（${"日月火水木金土"[d.getDay()]}）`; };
// 追いかけタブを開いたとき（最初・ほかのタブから戻ったとき）、今日の曜日の行へスクロールする。データが入って行の高さが変わる間は合わせ直し、ユーザーが自分でスクロールしたら止める
const LOOP_MID = 0;   // （以前の「曜日をぐるぐる」の名残。曜日の一覧は1つだけになった）
let scrollUntil = 0, userScrolled = false, firstDraw = false;
// 画面を動かしている要素を探す。CSSで html と body の両方に overflow-x:hidden を付けているため、body 自身が縦スクロールの要素になる（window.scrollY は常に0）。
// 変わっても動くよう、実際にスクロールできる方を使う。
function scEl() { const sc = document.getElementById("scr"); if (sc) return sc; const b = document.body, d = document.scrollingElement || document.documentElement; return (b.scrollHeight > b.clientHeight + 2 && b.scrollHeight - b.clientHeight > d.scrollHeight - d.clientHeight) ? b : d; }
function scY() { return scEl().scrollTop; }
function scTo(y) { scEl().scrollTop = y; }
let anchorGen = 0, formDirty = false, savedMark = { id: "", t: 0 };
const justSaved = id => savedMark.id === id && Date.now() - savedMark.t < 4000;   // formDirty: 入力フォーム（評価・作品の詳細）に未保存の入力があるあいだは、データ更新による描き直しをしない
// Notionの「記録」へ送る（見終わった作品の★・ひとこと・感想）。送ったら works.notion にページのURLが入る（2回目は送らない）
const notionDone = w => `日々記録帳に記録済み ・ <a class="ext" href="${esc(NOTION_REC)}" target="_blank" rel="noopener">日々記録帳を開く</a>`;
async function sendNotion(id) {
  try { const r = await rpc("sendNotion", id); const w = works.find(x => x.id === id); if (w && r && r.url) w.notion = r.url; refresh(); return r && r.already ? "日々記録帳には送信済みです" : "保存して、日々記録帳に送りました"; }
  catch (e) { return "保存しました。日々記録帳には送れませんでした（" + String((e && e.message) || e).slice(0, 80) + "）"; }
}
// 開閉などで高さが変わっても、押した場所が画面の同じ位置に残るようにする。find() は、描き直したあとの押した要素を返す
function keepPos(find, top0) {
  const gen = ++anchorGen, fix = () => {
    if (gen !== anchorGen) return;
    const e = find(); if (!e) return;
    const dy = e.getBoundingClientRect().top - top0; if (Math.abs(dy) > 1) scTo(scY() + dy);
  };
  fix(); [60, 200, 450].forEach(t => setTimeout(fix, t));
}
// 曜日の一覧を描き直すとき、画面の上のほうに見えている要素を覚えておき、描き直したあと同じ位置に戻す（見たを押して作品が移動したときなど、画面がずれないように）
const akId = el => el.dataset.ak;
function takeAnchors(box) {
  const stk = scEl().getBoundingClientRect().top, H = window.innerHeight, out = [];
  for (const el of box.querySelectorAll("[data-ak]")) { const top = el.getBoundingClientRect().top; if (top >= stk && top < H) { out.push({ id: akId(el), top }); if (out.length >= 4) break; } }
  return out;
}
function restoreAnchors(box, list) {
  if (!list || !list.length) return;
  const map = new Map(); box.querySelectorAll("[data-ak]").forEach(el => map.set(akId(el), el));
  for (const a of list) { const el = map.get(a.id); if (!el || !el.getClientRects().length) continue; const dy = el.getBoundingClientRect().top - a.top; if (Math.abs(dy) > 1) scTo(scY() + dy); return; }
}
["wheel", "touchmove", "keydown"].forEach(ev => window.addEventListener(ev, () => { userScrolled = true; anchorGen++; }, { passive: true }));
const saveDay = (day, items) => db.doc("daily/" + day).set({ day, items, updatedAt: now() });
async function toggleSeen(day, i) {
  if (!db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x })), it = items[i]; if (!it) return;
  const total = Number(it.total) || 0, latest = Number(it.latest) || 0, was = isSeen(day, it);
  if (!was) { it.prevSeenEp = seenEpOf(it); it.prevSeenAt = it.seenAt || ""; it.seenEp = latest || Math.min(seenEpOf(it) + 1, total || 9999); it.seenAt = now(); }
  else { it.seenEp = Number(it.prevSeenEp) || 0; it.seenAt = it.prevSeenAt || ""; }
  delete it.ep;
  await saveDay(day, items);
  if (it.workId) {
    const se = seenEpOf(it), patch = { progress: se ? `第${se}話まで` : "第1話から", updatedAt: now() };
    if (total && se >= total) { patch.status = "watched"; patch.progress = ""; patch.finishedAt = now(); patch.period = today().slice(0, 7); }
    else if (was) patch.status = "following";
    await db.doc("works/" + it.workId).update(patch).catch(() => {});
  }
}
// 最新話が分かっている作品は「◯／◯話 見た」。見た=1話ずつ進める、数字をタップ=テンキーで直接直す（押し間違いの修正用）。最新話まで進むとグレー
async function setSeenEp(day, i, n) {
  if (!db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x })), it = items[i]; if (!it) return;
  const total = Number(it.total) || 0, latest = Number(it.latest) || 0;
  n = Math.max(0, Math.floor(n)); if (latest) n = Math.min(n, latest); if (total) n = Math.min(n, total);
  if (n === seenEpOf(it)) return;
  it.prevSeenEp = seenEpOf(it); it.prevSeenAt = it.seenAt || ""; it.seenEp = n; it.seenAt = now(); delete it.ep;
  await saveDay(day, items);
  if (it.workId) {
    const w = works.find(x => x.id === it.workId), patch = { progress: n ? `第${n}話まで` : "第1話から", updatedAt: now() };
    if (total && n >= total) { patch.status = "watched"; patch.progress = ""; patch.finishedAt = now(); patch.period = today().slice(0, 7); }
    else if (w && w.status === "watched") patch.status = "following";
    await db.doc("works/" + it.workId).update(patch).catch(() => {});
  }
}
// 契約中（Hulu・Netflix・Disney+・YouTubeプレミアム）で見られず、TVer（・ABEMA）の見逃し配信だけの作品は、見逃すと見られない
const svcActive = x => !x.until || x.until >= today();
const missable = s => {
  const av = availOf(s); if (!av.length) return false;
  const paid = services.filter(x => x.type === "paid" && svcActive(x));
  if (paid.length) {
    if (av.some(k => paid.some(x => x.key === k))) return false;
    if (paid.some(x => x.name && String(s.service || "").includes(x.name))) return false;
    return true;
  }
  return av.every(k => k === "tver" || k === "abema") && !/Disney|ディズニー|YouTube|ユーチューブ/i.test(String(s.service || ""));
};
let editKey = "";
// 配信済みの話数（分母。旧称「視聴可能話数」）の編集: editLatestKey=入力中の枠、latestAsk=確認待ちの変更 {key, n}
let editLatestKey = "", latestAsk = null;
// アニメで、最新話がアプリで確認できない（最新話が未設定、または確認日が7日以上前）もの。赤い細い枠で囲み、「最新まで見た」には移さない
const staleDays = (s, is) => Number(s.latest) && s.latestAt && is !== "final" && is !== "done" ? Math.floor((Date.now() - Date.parse(s.latestAt + "T00:00:00")) / 864e5) : 0;
const isUnsure = (s, is) => s.kind === "anime" && is !== "final" && is !== "done" && (!Number(s.latest) || staleDays(s, is) >= 7);
async function setPick(day, i, key) {   // 見るサービスを自分で選ぶ（key が空なら、おまかせ＝自動に戻す）
  if (!db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x })), it = items[i]; if (!it) return;
  const links = { ...(it.links && typeof it.links === "object" ? it.links : {}) };
  if (key) links.pick = key; else delete links.pick;
  it.links = links;
  await saveDay(day, items);
}
async function setLatest(day, i, n) {
  if (!db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x })), it = items[i]; if (!it) return;
  it.latest = n; it.latestAt = today(); delete it.ep;
  await saveDay(day, items);
}
// 追いかけの1行のルール。常に出す: 作品名・話数カウンター・見たボタン・見る場所（1つ）・最新話・★・注意タグ（見逃しの期限日〈今日・明日だけ色付き〉／最終回が近い など）。
// タップで広げて出す: 放送の説明・配信時刻・最終回の日・確認日・ネットで検索・作品のページ・枠から外す
function actHtml(k, i, s, seen, copy = LOOP_MID) {
  const latest = Number(s.latest) || 0, se = seenEpOf(s), key = k + ":" + i;
  const lin = ph => `<span>／<input class="numin lin" type="number" inputmode="numeric" pattern="[0-9]*" min="1" value="${latest || ""}" placeholder="${ph}" data-el="${key}" aria-label="配信済みの話数">話</span>`;
  if (!latest) return `<div class="prog">${editLatestKey === key && copy === LOOP_MID ? lin("話数") : ""}<button class="btn ${seen ? "seenbtn" : ""}" type="button" data-w="${key}" aria-pressed="${seen}">${seen ? "✓ 見た" : "見た"}</button></div>`;
  const num = editKey === key && copy === LOOP_MID
    ? `<input class="numin" type="number" inputmode="numeric" pattern="[0-9]*" min="0" max="${latest}" value="${se}" data-e="${key}" aria-label="見た話数">`
    : `<button class="numb" type="button" data-n="${key}" aria-label="見た話数を直す">${se}</button>`;
  const den = editLatestKey === key && copy === LOOP_MID ? lin("") : `<button class="denb" type="button" data-dl="${key}" aria-label="配信済みの話数を直す">／${latest}話</button>`;
  return `<div class="prog">${num}${den}<button class="btn ${seen ? "seenbtn" : ""}" type="button" data-p="${key}" ${seen ? "disabled" : ""}>${seen ? "✓" : `第${se + 1}話を見た`}</button></div>`;
}
const rmHtml = (k, i) => `<button class="linkbtn" type="button" data-x="${k}:${i}">枠から外す</button>`;
const openRows = new Set();
const watchChip = e => { const k = pickSvc(e); if (!k) return ""; const href = (e.links && e.links[k]) || SVC[k].url(cleanQ(e.title)); return `<a class="watch" href="${esc(href)}" target="_blank" rel="noopener noreferrer">▶ ${SVC[k].label}</a>`; };
async function removeItem(day, i) {
  const it = itemsOf(daily[day])[i];
  await saveDay(day, itemsOf(daily[day]).filter((_, j) => j !== i));
  const w = it && it.workId && works.find(x => x.id === it.workId);
  if (w && w.status === "following") await db.doc("works/" + w.id).update({ status: "queue", updatedAt: now() }).catch(() => {});   // 枠から外したら、観たいに戻す
}
async function confirmPicks(day) {
  const cs = cands.filter(c => c.day === day && picked.has(c.id)); if (!cs.length || !db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x }));
  for (const c of cs) {
    if (items.some(x => normT(x.title) === normT(c.title))) continue;
    const w = works.find(x => normT(x.title) === normT(c.title)); let workId = w ? w.id : "";
    if (!w) { const ref = await db.collection("works").add(newWork({ title: c.title, kind: c.kind || "anime", status: "following", service: c.service || "", progress: "第1話から", memo: c.why || "", avg: c.filmarks ?? null, source: "daily" })); workId = ref.id; }
    else await db.doc("works/" + w.id).update({ status: "following", service: w.service || c.service || "", progress: w.progress || "第1話から", ...(w.avg == null && c.filmarks != null ? { avg: c.filmarks } : {}), updatedAt: now() });
    items.push({ workId, title: c.title, kind: c.kind || "anime", service: c.service || "", airNote: c.airNote || "", ep: 0, total: Number(c.total) || null, finalDate: c.finalDate || "", checkedAt: c.checkedAt || "", filmarks: c.filmarks ?? null, latest: c.latest ?? null, latestAt: c.latestAt || "" });
  }
  await saveDay(day, items);
  for (const c of cs) { await db.doc("dailyCandidates/" + c.id).delete().catch(() => {}); picked.delete(c.id); }
  savePicked();
}
function refreshWarn() {
  const t = refreshInfo && Date.parse(refreshInfo.lastRunAt || "");
  if (!t) return `<p class="note">最新話は、毎朝5時ごろに自動で確認して更新されます（まだ一度も実行されていません。右上の「今すぐ更新」でも更新できます）。</p>`;
  return Date.now() - t >= 2 * 864e5 ? `<p class="note">2日以上確認されていません。右上の「今すぐ更新」を押してください。</p>` : "";
}
// 2026-12-04: 放送の説明（airNote）にサービス名が入っているときは、前にサービス名を重ねない（「Hulu ・ Hulu 毎週…」になっていた）
const svcNote = s => { const sv = String(s.service || "").trim(), an = String(s.airNote || "").trim(); return [sv && !an.includes(sv) ? esc(sv) : "", an ? esc(an) : ""].filter(Boolean).join(" ・ "); };
const itemMeta = s => [svcNote(s), s.filmarks != null ? fmTag(s.title, s.kind, s.filmarks) : ""].filter(Boolean).join(" ・ ");
function drawTonight() {
  const el = $("#tonight"); if (!el) return;
  if (!loaded) { el.innerHTML = ""; return; }
  const k = todayKey(), its = itemsOf(daily[k]), link = `<a href="#follow">追いかけタブ</a>`;
  const rows = its.map((s, i) => { const st = itemState(s), seen = isSeen(k, s);
    const msg = st === "done" ? `最終話まで見ました。${link}で次の作品を選んでください。` : `${esc(s.service || "")} ・ ${latestText(s)}${st === "final" ? " ・ 最終回を迎えました" : st === "near" ? " ・ 最終回が近い" : ""}`;
    return `<div class="trow ${seen ? "seen" : ""}"><div class="tmain"><b>${tlink(s.title, s.kind)}</b><span class="meta">${msg}</span>${watchLink(s) ? `<span class="meta">${watchLink(s)}${whenText(s)}</span>` : ""}</div><button class="btn ${seen ? "seenbtn" : ""}" type="button" data-t="${i}" aria-pressed="${seen}">${seen ? "✓ 見た" : "見た"}</button></div>`; }).join("");
  const others = needAlert().filter(([d]) => d !== k);
  el.innerHTML = `<section class="tonight"><h3>今夜（${DL[k]}曜）夜8時</h3>${its.length ? rows : `<p class="note">今夜の作品が未設定です。${link}で選んでください。</p>`}${others.length ? `<p class="dnote">${others.map(([d]) => DL[d]).join("・")}曜に、最終回が近い・最終回を迎えた・終わった・未設定の枠があります。${link}を見てください。</p>` : ""}</section>`;
  el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => toggleSeen(k, +b.dataset.t).catch(() => {}));
}
// 観たいリストの作品のうち、契約中の有料サービスで見放題のもの（サービス名のリスト）
const paidSvcs = w => otherSvcs(w, { name: "" });
// 候補に出す「観たいリストの見放題」3作品。その日のうちは同じ作品（全曜日に同じ3作品）。枠に入れたり、見放題でなくなったら、別の作品に入れ替える
function randPicks() {
  if (!loaded) return [];
  const inDaily = w => DAYS.some(([d]) => itemsOf(daily[d]).some(x => x.workId === w.id || normT(x.title) === normT(w.title)));
  const pool = works.filter(w => w.status === "queue" && (w.kind === "anime" || w.kind === "drama") && paidSvcs(w).length && !inDaily(w));
  const rp = store.get("daily-rand") || {}, t = today();
  let ids = rp.date === t && Array.isArray(rp.ids) ? rp.ids.filter(id => pool.some(w => w.id === id)) : [];
  const rest = pool.filter(w => !ids.includes(w.id));
  while (ids.length < 3 && rest.length) ids.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0].id);
  if (rp.date !== t || JSON.stringify(rp.ids) !== JSON.stringify(ids)) store.set("daily-rand", { date: t, ids });
  return ids.map(id => pool.find(w => w.id === id)).filter(Boolean);
}
async function addFromQueue(day, id) {
  const w = works.find(x => x.id === id); if (!w || !db) return;
  const items = itemsOf(daily[day]).map(x => ({ ...x }));
  if (!items.some(x => x.workId === id || normT(x.title) === normT(w.title))) items.push({ workId: w.id, title: w.title, kind: w.kind, service: paidSvcs(w)[0] || w.service || "", airNote: "", ep: 0, total: null, finalDate: "", checkedAt: "", filmarks: w.avg ?? null, latest: null, latestAt: "" });
  await saveDay(day, items);
  await db.doc("works/" + id).update({ status: "following", progress: w.progress || "第1話から", updatedAt: now() });
}
// 曜日を開く。開いたら、新着を確認したことにする（印は、開いているあいだだけ残す）
function openDay(k) {
  openDays.add(k);
  const its = itemsOf(daily[k]), cs = cands.filter(c => c.day === k && !its.some(x => normT(x.title) === normT(c.title)));
  const fr = new Set(cs.filter(c => isNewCand(k, c)).map(c => c.id));
  if (fr.size) { freshIds[k] = fr; const rec = candState[k] || { open: false }; candState[k] = { open: rec.open, ids: cs.map(c => c.id) }; store.set("daily-cand", candState); }
}
// 2026-12-04: 使いやすさの改善（似たアプリの「次に見る」「進み具合の棒」「元に戻す」「期限の表示」を参考にした）
const xStyle = document.createElement("style");
xStyle.textContent = `
.nextw { display: grid; gap: 6px; margin: 0 0 12px; }
.nextw h3 { margin: 2px 0; font-size: .95rem; display: flex; align-items: center; gap: 8px; }
.nextw .note { margin: 0; }
.nmore { justify-self: start; }
.pbar { position: relative; height: 5px; border-radius: 999px; background: var(--line); overflow: hidden; margin-top: 3px; }
.pbar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; }
.pbar .av { background: #cbc8f0; }
.pbar .sn { background: var(--accent); }
.dline.seen .pbar { opacity: .5; filter: grayscale(1); }
.left { font-weight: 700; color: var(--accent); }
.dlday { flex: none; font-size: .7rem; font-weight: 700; border-radius: 999px; padding: 0 7px; margin-right: 6px; background: var(--lav); color: var(--muted); }
.dlday.td { background: var(--accent); color: #fff; }
.prog .btn { padding: 6px 8px; }
.undo { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(80px + env(safe-area-inset-bottom)); z-index: 60; display: flex; gap: 14px; align-items: center; background: #2c2b3a; color: #fff; border-radius: 999px; padding: 8px 16px; font-size: .85rem; box-shadow: 0 4px 16px rgba(0,0,0,.25); max-width: calc(100% - 32px); }
.undo[hidden] { display: none; }
.undo span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dpeek { font-size: .74rem; color: var(--muted); font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; max-width: 100%; }
.dbadges { min-width: 0; }
.undo button { flex: none; background: none; border: 0; color: #c9c6ff; font: inherit; font-weight: 700; padding: 4px 0; cursor: pointer; }
`;
document.head.appendChild(xStyle);
let undoT = 0;
function showUndo(msg, fn) {
  let el = document.getElementById("undoBar");
  if (!el) { el = document.createElement("div"); el.id = "undoBar"; el.className = "undo"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(msg)}</span><button type="button">元に戻す</button>`; el.hidden = false;
  clearTimeout(undoT); undoT = setTimeout(() => { el.hidden = true; }, 6000);
  el.querySelector("button").onclick = () => { el.hidden = true; clearTimeout(undoT); Promise.resolve().then(fn).catch(() => {}); };
}
// 「第N話を見た」: 1話進めて、数秒「元に戻す」を出す
async function markNext(d, i) {
  const s = itemsOf(daily[d])[i]; if (!s) return;
  const prev = seenEpOf(s), n = prev + 1;
  const p = setSeenEp(d, i, n);   // 保存を待たずに、すぐ「元に戻す」を出す（戻すときは保存が終わってから）
  showUndo(`${s.title} 第${n}話を見た`, async () => { await p.catch(() => {}); await setSeenEp(d, i, prev); });
  await p;
}
const barHtml = s => { const latest = Number(s.latest) || 0, den = Number(s.total) || latest; if (!latest || !den) return ""; const se = Math.min(seenEpOf(s), den);
  return `<div class="pbar" aria-hidden="true"><i class="av" style="width:${Math.min(100, latest / den * 100).toFixed(1)}%"></i><i class="sn" style="width:${(se / den * 100).toFixed(1)}%"></i></div>`; };
// TVerの見逃し配信は、配信からおよそ1週間で見られなくなる（目安）。その曜日の直近の配信日＋7日を期限として出す
const mdShort = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
const missEnd = k => startOfCycle(k) + 7 * 864e5;
const missDays = k => { const t0 = new Date(); t0.setHours(0, 0, 0, 0); const e0 = new Date(missEnd(k)); e0.setHours(0, 0, 0, 0); return Math.round((e0 - t0) / 864e5); };
// 見逃しの期限は日付だけ出す。色は今日・明日が期限の物（急ぐ物）だけ
const missUrgent = k => missDays(k) <= 1;
const missText = k => { const d = missDays(k); return d <= 0 ? "今日まで" : d === 1 ? "明日まで" : `${mdShort(missEnd(k))}まで`; };
const missTag = k => `<span class="dstate ${missUrgent(k) ? "near" : "mdate"}">${missText(k)}</span>`;
// 追いかけの一番上の「次に見る」: 未視聴の作品を曜日をまたいで1つにまとめる。見逃しが近い順 → 今日・昨日…の順
let nextAll = false;
function nextHtml(tk) {
  const order = DAYS.map(([k]) => k), ti = order.indexOf(tk), list = [];
  DAYS.forEach(([k, l]) => itemsOf(daily[k]).forEach((s, i) => {
    const is = itemState(s); if (is === "done") return;
    const unsure = isUnsure(s, is); if (isSeen(k, s) && !unsure) return;
    const wk = s.workId && works.find(x => x.id === s.workId); if (wk && wk.status === "watched") return;
    const miss = missable(s), back = (ti - order.indexOf(k) + 7) % 7;
    list.push({ k, l, i, s, miss, back, end: miss ? missEnd(k) : Infinity });
  }));
  list.sort((a, b) => (a.end - b.end) || (a.back - b.back));
  if (!list.length) return `<div class="nextw"><h3>次に見る</h3><p class="note">未視聴はありません。新しい話が出たら、ここに出ます。</p></div>`;
  const shown = nextAll ? list : list.slice(0, 4);
  const rows = shown.map(({ k, l, i, s, miss }) => {
    const latest = Number(s.latest) || 0, se = seenEpOf(s), key = normT(s.title);
    const btn = latest ? `<button class="btn" type="button" data-p="${k}:${i}">第${se + 1}話を見た</button>` : `<button class="btn" type="button" data-w="${k}:${i}">今週分を見た</button>`;
    return `<div class="dline ${miss && missUrgent(k) ? "miss" : ""}"><div class="dtop"><button class="dtitle" type="button" data-jump="${k}|${esc(key)}"><span class="dlday ${k === tk ? "td" : ""}">${k === tk ? "今日" : l}</span>${esc(s.title)}</button><div class="prog">${btn}</div></div><div class="dsub">${watchChip(s)}${k === tk && whenText(s) ? whenText(s) : ""}${latest ? `<span>${se}／${latest}話${s.total ? `（全${esc(s.total)}）` : ""}</span>` : `<span>最新未確認</span>`}${miss ? missTag(k) : ""}</div>${barHtml(s)}</div>`;
  }).join("");
  const more = list.length > 4 ? `<button class="linkbtn nmore" type="button" data-nm>${nextAll ? "少なく表示" : `ほか${list.length - 4}件も表示`}</button>` : "";
  const restN = list.reduce((a, x) => a + Math.max(0, (Number(x.s.latest) || 0) - seenEpOf(x.s)), 0);
  return `<div class="nextw"><h3>次に見る <span class="tbadge un">${list.length}作品</span>${restN ? `<small class="meta">あと${restN}話</small>` : ""}</h3>${rows}${more}</div>`;
}
let dayInit = false;   // アプリを開いて、データが入って最初に描くとき、今日の曜日だけ開いておく
function drawDaily() {
  const box = $("#dailyBox"); if (!box) return;
  if (!loaded) { box.innerHTML = ""; return; }
  const tk = todayKey();
  const anchors = firstDraw ? null : takeAnchors(box); firstDraw = false;
  const rnd = [];   // 2026-12-11: 観たいの見放題の作品は、すぐ下の「見放題で見られる」に並ぶので、候補には出さない
  // 2026-12-11: 曜日ごとの箱をやめて、1本の並びにした（次に見る → 最新まで見た → 候補）。曜日は作品名の前の印で出す
  const U = [], S = [], C = [], CR = [], BD = [], empties = [], order = DAYS.map(d => d[0]), ti = order.indexOf(tk), copy = 0; let selAll = 0, newAll = 0;
  DAYS.forEach(([k, l]) => {
    const dchip = `<span class="dlday ${k === tk ? "td" : ""}">${k === tk ? "今日" : l}</span>`;
    const its = itemsOf(daily[k]), st = dayState(k), cs = cands.filter(c => c.day === k && !its.some(x => normT(x.title) === normT(c.title)));
    const rows = its.map((s, i) => { const is = itemState(s), unsure = isUnsure(s, is), seen = isSeen(k, s) && !unsure, miss = !seen && missable(s), key = normT(s.title), open = openRows.has(key);
      // 見た話数／配信済みの話数は右の数字（3／4話）で出ているので、ここは全話数か「最新未確認」だけ
      const latestShort = Number(s.latest) ? (s.total ? `全${esc(s.total)}話` : "") : "最新未確認";
      const wk = s.workId && works.find(x => x.id === s.workId), done = is === "done" || (wk && wk.status === "watched"), rateOn = !!(wk && done);
      const stale = staleDays(s, is), ask = latestAsk && latestAsk.key === k + ":" + i ? latestAsk : null;
      const tags = `${stale >= 7 ? `<span class="dstate stale">話数の確認が古い（${esc(String(s.latestAt).slice(5, 10).replace("-", "/"))}）</span>` : ""}${rateOn && wk.rating == null ? `<span class="dstate near">★をつける</span>` : ""}${miss ? missTag(k) : ""}${wk ? dueBadge(wk) : ""}${is === "ok" ? "" : `<span class="dstate ${is}">${STATE_LABEL[is]}</span>`}`;
      const rateForm = rateOn ? `<div class="ratef" data-rf="${esc(wk.id)}"><div class="rrow"><label>★ <input class="rin" type="number" inputmode="decimal" step="0.1" min="0" max="5" value="${wk.rating ?? ""}" placeholder="0〜5"></label><input class="rnote" value="${esc(wk.note)}" placeholder="ひとこと" autocomplete="off"></div><textarea class="rmemo" placeholder="感想・メモ">${esc(wk.memo)}</textarea><div class="rrow">${wk.notion ? `<button class="btn" type="button" data-rs="${esc(wk.id)}">評価を保存</button>` : `<button class="btn" type="button" data-rs="${esc(wk.id)}" data-ns="1">保存して日々記録帳に送る</button><button class="linkbtn" type="button" data-rs="${esc(wk.id)}">保存だけ</button>`}<span class="ok rok">${justSaved(wk.id) ? "保存しました" : ""}</span></div>${wk.notion ? `<span class="meta">${notionDone(wk)}</span>` : ""}</div>` : "";
      const more = open ? `<div class="dmore"><span class="meta">${itemMeta(s)}</span>${whenText(s) ? `<span class="meta">配信時刻:${whenText(s)}</span>` : ""}<span class="meta svcpick">見るサイト: ${SVC_ORDER.map(sk => `<button class="svcb ${pickSvc(s) === sk ? "on" : ""}" type="button" data-sp="${k}:${i}:${sk}">${SVC[sk].label}</button>`).join("")}${s.links && s.links.pick ? `<button class="linkbtn" type="button" data-sp="${k}:${i}:">おまかせに戻す</button>` : `<small>（自動）</small>`}</span><span class="meta">${latestText(s)}${s.finalDate ? ` ・ 最終回 ${esc(s.finalDate)}` : ""} ・ <button class="linkbtn" type="button" data-dl="${k}:${i}">配信済みの話数を${Number(s.latest) ? "直す" : "入れる"}</button></span>${unsure ? `<span class="meta" style="color:var(--alert)">最新話をアプリで確認できていません。配信サイトを見て、配信済みの話数（／◯話）を実際の数に直してください。</span>` : ""}${miss ? `<span class="meta" style="color:var(--butter-ink)">TVerの見逃し配信のみ。契約中のサービスでは見られません。配信からおよそ1週間で見られなくなります（目安）</span>` : ""}<span class="meta"><a class="ext" href="${esc(searchUrl(s.title, s.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a>${s.workId ? ` ・ <a class="ext" href="#w-${esc(s.workId)}">作品のページ</a>` : ""} ・ ${rmHtml(k, i)}</span>${rateForm}</div>` : "";
      // 2026-12-11: 毎週の作品の札にも、左にポスターの絵を出す（作品の img。workId が無い物は名前で探す）
      const pw = wk || works.find(x => normT(x.title) === key), pimg = picOf(pw);
      return { seen, miss, open, html: `<div class="dline hasimg ${seen ? "seen" : miss && missUrgent(k) ? "miss" : ""} ${unsure ? "unsure" : ""} ${open ? "open" : ""}" data-ak="l:${k}:${esc(key)}">${pimg ? `<img class="dpic" data-pic="${esc(pw.id)}" src="${esc(pimg)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="dpic nopic" ${pw ? `data-pic="${esc(pw.id)}" aria-label="画像を入れる"` : ""}>${pw ? "＋" : ""}</span>`}<div class="dtop"><button class="dtitle" type="button" data-tg="${esc(key)}">${dchip}${esc(s.title)}<span class="chev">${open ? "▲" : "▼"}</span></button>${actHtml(k, i, s, seen, copy)}</div><div class="dsub">${watchChip(s)}${latestShort ? `<span>${latestShort}</span>` : ""}${s.filmarks != null ? `<span class="fmv">★${Number(s.filmarks).toFixed(1)}</span>` : ""}${tags}</div>${barHtml(s)}${more}${ask ? `<div class="lask"><span>配信済みの話数を ${Number(s.latest) ? esc(s.latest) + "話" : "未設定"} → ${ask.n}話 に直します。よいですか？</span><div class="rrow"><button class="btn" type="button" data-ly="${k}:${i}">はい、直す</button><button class="btn ghost" type="button" data-ln="${k}:${i}">やめる</button></div></div>` : ""}</div>` }; });
    const back = (ti - order.indexOf(k) + 7) % 7, fwd = (order.indexOf(k) - ti + 7) % 7 || 7;
    rows.forEach((r, i) => { if (!ffItem(its[i])) return; const s = its[i], bad = isBadItem(s), lt = Number(s.latest) || 0, se = seenEpOf(s);
      const lab = lt ? (se >= lt ? "最新まで見ています" : `第${se + 1}話を見た`) : r.seen ? "見たを取り消す" : "見た";
      const key = normT(s.title), wk = (s.workId && works.find(x => x.id === s.workId)) || works.find(x => normT(x.title) === key), is = itemState(s), sk0 = pickSvc(s);
      const off = Number((s.links && s.links.offset) || 0), tot = Number(s.total) || 0;   // 2026-12-12: 通し番号の作品（offset＝前のシーズンまでの話数）は、今期と通しの2つを出す（ユーザー決定）
      const t2 = lt && off > 0 && lt > off ? `今期 <b class="epn">${Math.max(0, se - off)}</b>／${lt - off}話${tot > off ? `・全${tot - off}話` : ""} ・ 通し ${se}／${lt}話`
        : lt ? `<b class="epn">${se}</b>／${lt}話を見た${s.total ? `・全${esc(s.total)}話` : ""}` : `最新話は未確認${s.total ? `（全${esc(s.total)}話）` : ""}`;   // 2026-12-12: 「次は第N話」は、見た数から分かるので出さない（ユーザー指摘）
      const t3 = [sk0 ? SVC[sk0].label : esc(s.service || ""), r.miss ? `見逃し配信は${missText(k)}` : "", is === "ok" ? "" : STATE_LABEL[is], whenText(s) ? `配信 ${whenText(s)}` : ""].filter(Boolean).join(" ・ ");
      const o = { key, pid: wk ? wk.id : "", img: picOf(wk) ? wk.img : "", emo: KEMO[s.kind] || "", t1: esc(s.title), right: k === tk ? "今日" : DL[k] + "曜", t2, t3, flag: r.miss && missUrgent(k) ? missText(k) : "", open: r.open, more: r.html };
      (r.seen ? S : U).push({ un: !r.seen && !bad, bad, html: swWrap("f", k + ":" + i, o, !r.seen && !bad, bad, lab), open: r.open, end: r.miss ? missEnd(k) : Infinity, back, fwd }); });
    if (!its.length) empties.push(l);
    selAll += cs.filter(c => picked.has(c.id)).length; newAll += cs.filter(c => isFresh(k, c) && ffItem(c)).length;
    cs.filter(c => ffItem(c)).map(c => { const ck = "c:" + c.id, op = openRows.has(ck), fresh = isFresh(k, c), st0 = startOfCand(c), upc = st0 && st0 > today();
        return [c, `<div class="cand ${op ? "open" : ""} ${fresh ? "isnew" : ""}" data-ak="c:${k}:${esc(c.id)}"><div class="dtop"><button class="dtitle" type="button" data-tg="${esc(ck)}">${dchip}${fresh ? `<span class="newb">新着</span>` : ""}${esc(c.title)}<span class="chev">${op ? "▲" : "▼"}</span></button><button class="btn ${picked.has(c.id) ? "" : "ghost"}" type="button" data-c="${esc(c.id)}" aria-pressed="${picked.has(c.id)}">${picked.has(c.id) ? "選択中 ✓" : "これにする"}</button></div><div class="dsub">${upc ? `<span class="upb">${esc(mdw(st0))}から</span>` : ""}${watchChip(c)}<span>${esc(KL[c.kind] || "")}</span>${c.filmarks != null ? `<span class="fmv">★${Number(c.filmarks).toFixed(1)}</span>` : ""}</div>${op ? `<div class="dmore"><span class="meta">${svcNote(c)}${c.total ? ` ・ 全${esc(c.total)}話` : ""}</span>${upc ? `<span class="meta" style="color:var(--butter-ink)">まだ放送・配信が始まっていません（${esc(mdw(st0))}から）。先に「これにする」で、追いかけ中に入れておけます。</span>` : ""}${whenText(c) ? `<span class="meta">配信時刻:${whenText(c)}</span>` : ""}${c.why ? `<span class="meta">${esc(c.why)}</span>` : ""}<span class="meta"><a class="ext" href="${esc(searchUrl(c.title, c.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a></span></div>` : ""}</div>`]; }).forEach(([c0, h]) => { C.push(h); CR.push({ c: c0, k, h }); });
  });
  U.sort((a, b) => (a.end - b.end) || (a.back - b.back));   // 見逃しの期限が近い順 → 今日・昨日…の順
  S.sort((a, b) => a.fwd - b.fwd);                           // 次の話が近い順
  const rhtml = rnd.length ? `<div class="subh">観たいリストから（見放題）</div>${rnd.map(w => { const rk = "r:" + w.id, op = openRows.has(rk), sv = paidSvcs(w);
    return `<div class="cand rnd ${op ? "open" : ""}" data-ak="n:${esc(w.id)}"><div class="dtop"><button class="dtitle" type="button" data-tg="${esc(rk)}">${esc(w.title)}<span class="chev">${op ? "▲" : "▼"}</span></button><button class="btn" type="button" data-rw="${tk}:${esc(w.id)}">追いかけに足す</button></div><div class="dsub"><span class="rtag">${esc(sv.join("・"))}で見放題</span><span>${esc(KL[w.kind] || "")}</span>${w.avg != null ? `<span class="fmv">★${Number(w.avg).toFixed(1)}</span>` : ""}</div>${op ? `<div class="dmore"><span class="meta">${esc(w.service || "")}${w.note ? " ・ " + esc(w.note) : ""}</span><span class="meta"><a class="ext" href="${esc(searchUrl(w.title, w.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a> ・ <a class="ext" href="#w-${esc(w.id)}">作品のページ</a></span></div>` : ""}</div>`; }).join("")}` : "";
  const candOpen = newAll > 0 || DAYS.some(([k]) => candState[k] && candState[k].open);
  const pick = (C.length || rnd.length)
    ? `<details class="cands" data-d="all" data-ak="d:all" ${candOpen || VIS.cand ? "open" : ""}><summary>新しく追いかける候補（${C.length + rnd.length}件）${newAll ? ` ・ 新着 ${newAll}件` : ""}${selAll ? ` ・ 選択中 ${selAll}件` : ""}</summary>${C.length && rnd.length ? `<div class="subh">毎週の作品のおすすめ</div>` : ""}${C.join("")}${C.length ? `<button class="btn" type="button" data-ok="all" ${selAll ? "" : "disabled"}>${selAll ? `この${selAll}件で確定する` : "選んでから確定する"}</button><span class="note">「これにする」は何件でも選べます。確定するまで候補は消えません。</span>` : ""}${rhtml}</details>`
    : "";
  const restN = DAYS.reduce((a, [k]) => a + itemsOf(daily[k]).filter(x => ffItem(x)).reduce((n, x) => { const is = itemState(x); return n + (is === "done" || (isSeen(k, x) && !isUnsure(x, is)) ? 0 : Math.max(0, (Number(x.latest) || 0) - seenEpOf(x))); }, 0), 0);
  // 2026-12-12: 追いかけは「次に見る」「最新まで見た」の見出しをやめ、見る順に1本で並べる（一番上が今夜の作品。TVerの見逃しは期限が近い順に先）
  const fl = U.concat(S).filter(x => fShow(x.un, x.bad));
  visN = { seen: S.length, cand: C.length + rnd.length, bad: BD.length };
  let body = "";
  if (BOX === "follow") body = refreshWarn() + (fl.length ? `<div class="flist">${fl.map(x => x.html).join("")}</div>` : `<p class="note">${ffOn() ? "フィルタに合う作品はありません。" : "追いかけている作品はありません。「追いかけ候補」から選べます。"}</p>`) + (empties.length && !ffOn() ? `<p class="note">作品が入っていない曜日: ${empties.join("・")}</p>` : "");
  else if (BOX === "cand") {
    const cl = CR.filter(x => fShow(isFresh(x.k, x.c) && !candBad.has(x.c.id), candBad.has(x.c.id)));
    body = cl.length ? `<p class="note">右になぞると追いかけに入れます。左になぞると「いまいち」の印が付きます。</p><div class="flist">${cl.map(x => { const bad = candBad.has(x.c.id);
      const c = x.c, ck = "c:" + c.id, op = openRows.has(ck), st0 = startOfCand(c), sk0 = pickSvc(c), wk = works.find(w => normT(w.title) === normT(c.title));
      const o = { key: ck, pid: wk ? wk.id : "", img: picOf(wk) ? wk.img : "", emo: KEMO[c.kind] || "", t1: (isFresh(x.k, c) ? `<em class="mnew">新着</em>` : "") + esc(c.title), right: x.k === tk ? "今日" : DL[x.k] + "曜",
        t2: [KL[c.kind] || "", c.filmarks != null ? `★${Number(c.filmarks).toFixed(1)}` : "", sk0 ? SVC[sk0].label : esc(c.service || ""), st0 && st0 > today() ? `${mdw(st0)}から` : ""].filter(Boolean).join(" ・ "), t3: esc(c.why || c.airNote || ""), open: op,
        more: x.h.replace(/<button class="btn[^"]*" type="button" data-c="([^"]*)"[^>]*>[^<]*<\/button>/, '<button class="btn" type="button" data-cf="$1">追いかける</button>') };
      return swWrap("c", c.id, o, isFresh(x.k, c) && !bad, bad, "追いかける"); }).join("")}</div>` : `<p class="note">${ffOn() ? "フィルタに合う候補はありません。" : "今は候補はありません。毎日の自動更新で、新しく始まる作品が入ります。"}</p>`;
  }
  box.innerHTML = body ? `<section class="sec">${body}</section>` : "";
  const csb = csOpen() ? $("#csBody") : null;
  if (csb) csb.innerHTML = pick ? pick.replace(/<summary>[\s\S]*?<\/summary>/, "").replace(/^<details[^>]*>/, '<div class="cands csin">').replace(/<\/details>$/, "</div>") : `<p class="note">今は候補はありません。上のバーに作品名を入れると、ネットで探せます。</p>`;
  const $$ = sel => [box, csb].filter(Boolean).flatMap(r => Array.from(r.querySelectorAll(sel)));   // 押したときの動きは、シートの中の候補にも付ける
  $$("[data-day]").forEach(b => b.onclick = () => {
    const k = b.dataset.day, find = () => box.querySelector('[data-day="' + k + '"]'), top0 = b.getBoundingClientRect().top;
    if (openDays.has(k)) { openDays.delete(k); delete freshIds[k]; } else openDay(k);
    drawDaily(); keepPos(find, top0);
  });
  $$("[data-tg]").forEach(b => b.onclick = () => {
    // 押した作品名の画面上の位置を覚えておき、描き直したあと、同じ位置に同じ作品名が来るようにスクロールを合わせる（作品名を起点に開閉する）
    const k = b.dataset.tg, all = () => Array.from($$("[data-tg]")).filter(x => x.dataset.tg === k), idx = all().indexOf(b), top0 = b.getBoundingClientRect().top;
    if (openRows.has(k)) openRows.delete(k); else openRows.add(k);
    userScrolled = true;   // 今日の位置へ戻す処理を止める
    drawDaily();
    keepPos(() => all()[idx], top0);
  });
  restoreAnchors(box, anchors);
  box.oninput = e => { if (e.target.closest && e.target.closest(".ratef")) formDirty = true; };
  $$("[data-rs]").forEach(b => b.onclick = async () => {
    const f = b.closest(".ratef"), id = b.dataset.rs, w = works.find(x => x.id === id); if (!f || !w || !db) return;
    const ok = f.querySelector(".rok"); b.disabled = true;
    const patch = { rating: num(f.querySelector(".rin").value), note: f.querySelector(".rnote").value.trim(), memo: f.querySelector(".rmemo").value, updatedAt: now() };
    if (w.status !== "watched") { patch.status = "watched"; patch.progress = ""; patch.finishedAt = now(); patch.period = today().slice(0, 7); }
    try { await db.doc("works/" + id).update(patch); formDirty = false; savedMark = { id, t: Date.now() }; ok.textContent = "保存しました"; } catch { ok.textContent = "保存できませんでした"; b.disabled = false; return; }
    if (b.dataset.ns) { ok.textContent = "日々記録帳に送っています…"; const m = await sendNotion(id); ok.textContent = m; savedMark = { id: "", t: 0 }; }
    b.disabled = false;
  });
  $$("[data-rw]").forEach(b => b.onclick = async () => {
    const [d, id] = b.dataset.rw.split(":"); b.disabled = true; b.textContent = "追加中…";
    try { await addFromQueue(d, id); } catch { b.disabled = false; b.textContent = "失敗。もう一度"; }
  });
  $$("[data-w]").forEach(b => b.onclick = () => { const [d, i] = b.dataset.w.split(":"), was = isSeen(d, itemsOf(daily[d])[+i] || {}); toggleSeen(d, +i).then(() => { if (!was) showUndo("見たにしました", () => toggleSeen(d, +i)); }).catch(() => {}); });
  $$("[data-p]").forEach(b => b.onclick = () => { const [d, i] = b.dataset.p.split(":"); markNext(d, +i).catch(() => {}); });
  $$("[data-nm]").forEach(b => b.onclick = () => { nextAll = !nextAll; userScrolled = true; drawDaily(); });
  $$("[data-jump]").forEach(b => b.onclick = () => {   // 次に見るの作品名: その曜日を開いて、その作品の詳しい行へ移る
    const [k, key] = b.dataset.jump.split("|"); openDay(k); openRows.add(key); userScrolled = true; drawDaily();
    const el = box.querySelector('[data-ak="l:' + k + ':' + key + '"]'); if (el) el.scrollIntoView({ block: "center" });
  });
  $$("[data-n]").forEach(b => b.onclick = () => { editKey = b.dataset.n; drawDaily(); });
  const ein = box.querySelector("[data-e]");
  if (ein) {
    const done = ok => { if (editKey !== ein.dataset.e) return; editKey = ""; const [d, i] = ein.dataset.e.split(":"), v = parseInt(ein.value, 10); if (ok && !isNaN(v)) setSeenEp(d, +i, v).catch(() => {}); drawDaily(); };
    ein.onkeydown = e => { if (isEnter(e)) done(true); else if (e.key === "Escape") done(false); };
    ein.onblur = () => done(true);
    ein.focus(); ein.select();
  }
  $$("[data-dl]").forEach(b => b.onclick = () => { editLatestKey = b.dataset.dl; latestAsk = null; editKey = ""; userScrolled = true; drawDaily(); });
  const lin = box.querySelector("[data-el]");
  if (lin) {
    const fin = ok => {
      if (editLatestKey !== lin.dataset.el) return; const key = editLatestKey; editLatestKey = "";
      const [d, i] = key.split(":"), v = parseInt(lin.value, 10), cur = Number((itemsOf(daily[d])[+i] || {}).latest) || 0;
      if (ok && !isNaN(v) && v > 0 && v !== cur) latestAsk = { key, n: v };   // すぐには変えず、確認を出す
      drawDaily();
    };
    lin.onkeydown = e => { if (isEnter(e)) fin(true); else if (e.key === "Escape") fin(false); };
    lin.onblur = () => fin(true);
    lin.focus(); lin.select();
  }
  $$("[data-sp]").forEach(b => b.onclick = () => { const [d, i, sk] = b.dataset.sp.split(":"); setPick(d, +i, sk).catch(() => {}); });
  $$("[data-ly]").forEach(b => b.onclick = async () => {
    const a = latestAsk; if (!a || a.key !== b.dataset.ly) return; const [d, i] = a.key.split(":"); b.disabled = true;
    try { await setLatest(d, +i, a.n); latestAsk = null; } catch { b.disabled = false; b.textContent = "失敗。もう一度"; return; }
    drawDaily();
  });
  $$("[data-ln]").forEach(b => b.onclick = () => { latestAsk = null; drawDaily(); });
  $$("[data-cf]").forEach(b => b.onclick = () => { b.disabled = true; b.textContent = "入れています…"; followCand(b.dataset.cf); });
  $$("[data-c]").forEach(b => b.onclick = () => { const id = b.dataset.c; if (picked.has(id)) picked.delete(id); else picked.add(id); savePicked(); drawDaily(); });
  $$("[data-ok]").forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = "確定しています…"; try { for (const [d] of DAYS) await confirmPicks(d); } catch { b.disabled = false; b.textContent = "失敗。もう一度"; } });
  $$("details[data-d] > summary").forEach(sm => sm.addEventListener("click", e => {
    e.preventDefault();
    const d = sm.parentElement, open = !d.open, top0 = sm.getBoundingClientRect().top;
    DAYS.forEach(([k]) => { const its = itemsOf(daily[k]); candState[k] = { open, ids: cands.filter(c => c.day === k && !its.some(x => normT(x.title) === normT(c.title))).map(c => c.id) }; delete freshIds[k]; });
    store.set("daily-cand", candState);
    d.open = open;
    keepPos(() => box.querySelector("details[data-d] > summary"), top0);   // 折りたたみの見出しを起点に開閉する
  }));
  $$("details[data-sf] > summary").forEach(sm => sm.addEventListener("click", e => {
    e.preventDefault();
    const d = sm.parentElement, k = d.dataset.sf, open = !d.open;
    const sums = () => Array.from($$('details[data-sf="' + k + '"] > summary')), idx = sums().indexOf(sm), top0 = sm.getBoundingClientRect().top;
    if (open) seenState[k] = true; else delete seenState[k];
    store.set("daily-seenf", seenState);
    $$('details[data-sf="' + k + '"]').forEach(x => { x.open = open; });
    keepPos(() => sums()[idx], top0);
  }));
  $$("[data-x]").forEach(b => b.onclick = async () => {
    if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "本当に外す"; setTimeout(() => { if (b.isConnected) { b.classList.remove("armed"); b.textContent = "枠から外す"; } }, 3500); return; }
    const [d, i] = b.dataset.x.split(":"); try { await removeItem(d, +i); } catch { b.textContent = "失敗"; }
  });
}

const SVC_ALIAS = { "disney+": ["ディズニープラス"] };
// その作品が、x 以外の「契約中の有料サービス」で見られるときの、サービス名のリスト（Filmarksの配信情報による）
function otherSvcs(w, x) {
  const vods = String(w.vod || "").split(/[、,]/).map(normT).filter(Boolean);
  const own = normT((w.service || "") + " " + (w.note || ""));   // 自分で書いた「見られる場所」「メモ」。Filmarksより優先して、載っていれば見られるものとして扱う
  return services.filter(s => s.type === "paid" && s.name !== x.name && svcActive(s)).filter(s => {
    const names = [normT(s.name)].concat((SVC_ALIAS[normT(s.name)] || []).map(normT));
    return vods.some(v => names.some(n => v.includes(n) || n.includes(v))) || names.some(n => own.includes(n));
  }).map(s => s.name);
}
function svcTitles(x) {
  const n = normT(x.name), f = buildAffinity();
  return works.filter(w => w.status === "queue" && String(w.vod || "").split(/[、,]/).some(v => { const m = normT(v); return m && (m.includes(n) || n.includes(m)); }))
    .map(w => ({ w, others: otherSvcs(w, x) })).sort((a, b) => (a.others.length ? 1 : 0) - (b.others.length ? 1 : 0) || f(b.w) - f(a.w));
}

// ===== 追いかけ（毎週の作品を1本の並びで。次に見る → 最新まで見た → 候補） =====
function renderFollow() {
  app.innerHTML = header("毎週の作品", "") + `<div id="dailyBox"></div>`;
  bindTabs();
  firstDraw = true; drawFollow();
}
function drawFollow() {
  drawDaily();
  const sub = $("#sub"); if (sub) sub.textContent = `毎週 ${DAYS.reduce((n, [k]) => n + itemsOf(daily[k]).length, 0)}作品`;
}

// ===== 作品のページ =====
function renderDetail() {
  const w = works.find(x => x.id === detailId);
  if (!loaded) { app.innerHTML = `<button class="back" type="button" id="back">← 一覧へ</button>${loadingHtml()}`; $("#back").onclick = backToList; return; }
  if (!w) { app.innerHTML = `<button class="back" type="button" id="back">← 一覧へ</button><p class="empty">この作品は見つかりませんでした。</p>`; $("#back").onclick = backToList; return; }
  detailBuilt = true;
  app.innerHTML = `
    <button class="back" type="button" id="back">← 一覧へ</button>
    <div class="cline"><span class="kb k-${esc(w.kind)}" id="kbadge">${KL[w.kind] || "その他"}</span><span class="src">${esc(SL[w.status] || "")}</span><a class="ext" href="${esc(searchUrl(w.title, w.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a>${watchLink(w)}</div>
    ${detailFormHtml(w)}`;
  $("#back").onclick = backToList;
  bindDetailForm(w, backToList);
}

function detailFormHtml(w) {
  const opt = (arr, cur) => arr.map(([v, l]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${l}</option>`).join("");
  return `
    <form class="panel" id="dform" autocomplete="off">
      <div class="field wide"><label for="f_title">作品名</label><input id="f_title" value="${esc(w.title)}" required></div>
      <div class="grid2">
        <div class="field"><label for="f_kind">種類</label><select id="f_kind">${opt(KINDS, w.kind)}</select></div>
        <div class="field"><label for="f_status">状態</label><select id="f_status">${opt(STATUS, w.status)}</select></div>
        <div class="field"><label for="f_rating">★（自分の点数 0〜5）</label><input id="f_rating" type="number" inputmode="decimal" step="0.1" min="0" max="5" value="${w.rating ?? ""}" placeholder="例: 4.2"></div>
        <div class="field"><label for="f_avg">参考スコア（Filmarks平均など）</label><input id="f_avg" type="number" inputmode="decimal" step="0.1" min="0" max="5" value="${w.avg ?? ""}"></div>
        <div class="field"><label for="f_creator">著者・監督など</label><input id="f_creator" value="${esc(w.creator)}"></div>
        <div class="field"><label for="f_service">見られる場所</label><input id="f_service" value="${esc(w.service)}" placeholder="例: Hulu"></div>
        <div class="field" data-for="watched"><label for="f_period">見た・読んだ時期</label><input id="f_period" value="${esc(w.period)}" placeholder="例: 2026-07"></div>
        <div class="field" data-for="following"><label for="f_progress">現在地</label><input id="f_progress" value="${esc(w.progress)}" placeholder="例: 第17話まで"></div>
        <div class="field" data-for="waiting"><label for="f_waitFor">待っているもの</label><input id="f_waitFor" value="${esc(w.waitFor)}" placeholder="例: 第2期"></div>
        <div class="field" data-for="waiting"><label for="f_dueDate">予定日</label><input id="f_dueDate" type="date" value="${esc(w.dueDate)}"></div>
        <div class="field" data-for="waiting"><label for="f_checkedAt">予定日を確認した日</label><input id="f_checkedAt" type="date" value="${esc(w.checkedAt)}"></div>
        <div class="field" data-for="queue following waiting"><label for="f_deadline">配信終了日</label><input id="f_deadline" type="date" value="${esc(w.deadline)}"></div>
      </div>
      <div class="field wide"><label for="f_note">一言</label><input id="f_note" value="${esc(w.note)}" placeholder="ひとことで言うと"></div>
      <div class="field wide"><label for="f_tags">好みタグ（、で区切る）</label><input id="f_tags" value="${esc((w.tags || []).join("、"))}" placeholder="例: 泣ける、スポ根"></div>
      <div class="field wide"><label for="f_memo">感想・メモ</label><textarea id="f_memo">${esc(w.memo)}</textarea></div>
      <div class="field wide" data-for="watched"><label>日々記録帳</label>${w.notion ? `<span class="meta">${notionDone(w)}</span>` : `<span><button class="btn ghost" type="button" id="nsend">保存して日々記録帳に送る</button> <span class="ok" id="nmsg" role="status"></span></span>`}</div>
      <div class="actions">
        <button class="btn full" type="submit">保存する</button>
        <button class="btn ghost" type="button" id="finish">見終わった状態にする</button>
        <button class="btn danger" type="button" id="del">消す</button>
      </div>
      <span class="ok" id="saved" role="status">${justSaved(w.id) ? "保存しました" : ""}</span>
      <span class="src">${esc(w.id)} ・ 出所: ${esc(w.source || "app")}</span>
    </form>`;
}
function bindDetailForm(w, onGone) {
  const root = $("#dform"); if (!root) return;
  root.addEventListener("input", () => { formDirty = true; });
  const syncFields = () => {
    const s = $("#f_status").value;
    root.querySelectorAll("[data-for]").forEach(el => { el.hidden = !el.dataset.for.split(" ").includes(s); });
    $("#finish").hidden = s === "watched";
    const kb = $("#kbadge"); if (kb) { kb.className = "kb k-" + $("#f_kind").value; kb.textContent = KL[$("#f_kind").value]; }
  };
  $("#f_status").onchange = syncFields; $("#f_kind").onchange = syncFields; syncFields();
  $("#finish").onclick = () => { $("#f_status").value = "watched"; if (!$("#f_period").value) $("#f_period").value = today().slice(0, 7); syncFields(); $("#f_rating").focus(); };
  const save = async () => {
    const tags = $("#f_tags").value.split(/[、,，]/).map(t => t.trim()).filter(Boolean);
    const patch = {
      title: $("#f_title").value.trim() || w.title, kind: $("#f_kind").value, status: $("#f_status").value,
      rating: num($("#f_rating").value), avg: num($("#f_avg").value),
      creator: $("#f_creator").value.trim(), service: $("#f_service").value.trim(), period: $("#f_period").value.trim(),
      progress: $("#f_progress").value.trim(), waitFor: $("#f_waitFor").value.trim(), dueDate: $("#f_dueDate").value, checkedAt: $("#f_checkedAt").value, deadline: $("#f_deadline").value,
      note: $("#f_note").value.trim(), tags, memo: $("#f_memo").value, updatedAt: now()
    };
    if (patch.status === "watched" && w.status !== "watched") patch.finishedAt = now();
    const el = $("#saved");
    try { await db.doc("works/" + w.id).update(patch); formDirty = false; savedMark = { id: w.id, t: Date.now() }; el.textContent = "保存しました"; setTimeout(() => { if (el.isConnected) el.textContent = ""; }, 2500); return true; }
    catch { el.textContent = "保存できませんでした。もう一度試してください。"; return false; }
  };
  $("#dform").addEventListener("submit", e => { e.preventDefault(); save(); });
  const ns = $("#nsend");
  if (ns) ns.onclick = async () => {
    const msg = $("#nmsg"); ns.disabled = true;
    if (await save()) { msg.textContent = "日々記録帳に送っています…"; const m = await sendNotion(w.id); if (msg.isConnected) msg.textContent = m; }
    if (ns.isConnected) ns.disabled = false;
  };
  const del = $("#del");
  del.onclick = async () => {
    const keep = { ...w }; delete keep.id; del.disabled = true;
    try { await db.doc("works/" + w.id).delete(); formDirty = false; onGone(); showUndo(`「${w.title}」を消しました`, () => db.doc("works/" + w.id).set(keep)); }
    catch { del.disabled = false; noteMsg("消せませんでした。通信を確かめて、もう一度試してください"); }
  };
}
function backToList() {
  const w = works.find(x => x.id === detailId);
  location.hash = w ? ({ queue: "queue", waiting: "queue", dropped: "queue" }[w.status] ?? "") : "";
}

// ===== 好み（相談タブの固定チャット「好みの分析」の上に出す） =====
const saveTaste = async patch => { await db.doc("profile/taste").set({ ...(taste || {}), ...patch, updatedAt: now() }); };
function drawTaste() {
  const box = $("#tasteBox"); if (!box) return;
  if (taste === null) { box.innerHTML = loadingHtml(); return; }
  const traits = Array.isArray(taste.traits) ? taste.traits : [], learned = Array.isArray(taste.learned) ? taste.learned : [];
  const li = (t, i, key) => `<li><span class="${t.kind === "dislike" ? "dis" : "lik"}">${t.kind === "dislike" ? "苦手" : "好き"}</span><div><div class="tl">${esc(t.label || "")}</div></div><button class="x" type="button" data-key="${key}" data-i="${i}">消す</button><div class="tt">${esc(t.text)}</div></li>`;
  const watched = works.filter(w => w.status === "watched");
  const rows = KINDS.map(([k, l]) => {
    const ws = watched.filter(w => w.kind === k); if (!ws.length) return "";
    const r = ws.filter(w => w.rating != null);
    return `<tr><td>${l}</td><td>${ws.length}</td><td>${r.length ? (r.reduce((s, w) => s + w.rating, 0) / r.length).toFixed(2) : "–"}</td><td>${works.filter(w => w.status === "queue" && w.kind === k).length}</td></tr>`;
  }).join("");
  box.innerHTML = `
    <section class="panel"><h3>好みの傾向</h3>
      ${traits.length ? `<ul class="traits">${traits.map((t, i) => li(t, i, "traits")).join("")}</ul>` : `<p class="empty">まだ傾向がありません。下のフォームか「AIに相談」で足せます。</p>`}
      <form class="row" id="tForm" style="align-items:stretch">
        <input class="input" name="label" placeholder="見出し（例: ラブコメ）" style="flex:1 1 9em">
        <select class="input" name="kind" aria-label="好きか苦手か"><option value="like">好き</option><option value="dislike">苦手</option></select>
        <input class="input" name="text" placeholder="具体的に（例: かぐや様・五等分の花嫁）" required style="flex:1 1 100%">
        <button class="btn" type="submit" style="flex:1 1 100%">傾向を追加</button></form>
    </section>
    <section class="panel" id="recBox"></section>
    <section class="panel"><h3>AIが学んだこと</h3>
      ${learned.length ? `<ul class="traits">${learned.map((t, i) => `<li><span class="lik">${esc(t.date || "")}</span><div class="tl" style="font-weight:400">${esc(t.text)}</div><button class="x" type="button" data-key="learned" data-i="${i}">消す</button></li>`).join("")}</ul>` : `<p class="note">見終わった感想から分かったことを、同意のうえでここに足します。</p>`}
    </section>
    <section class="panel"><h3>記録の集計</h3>
      <div class="tblwrap"><table class="stat"><thead><tr><th>種類</th><th>見た</th><th>平均★</th><th>観たい</th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="note">記録がありません</td></tr>`}</tbody></table></div>
    </section>`;
  box.querySelectorAll(".x").forEach(b => b.onclick = async () => {
    const key = b.dataset.key, old = (taste[key] || []).slice(), arr = old.filter((_, i) => i !== +b.dataset.i); b.disabled = true;
    try { await saveTaste({ [key]: arr }); showUndo("消しました", () => saveTaste({ [key]: old })); } catch { b.disabled = false; noteMsg("消せませんでした。もう一度試してください"); }
  });
  $("#tForm").addEventListener("submit", async e => {
    e.preventDefault(); const fd = new FormData(e.target), text = String(fd.get("text") || "").trim(); if (!text) return;
    try { await saveTaste({ traits: [...traits, { label: String(fd.get("label") || "").trim(), text, kind: String(fd.get("kind")) }] }); } catch {}
  });
  drawRecs();
}

// ===== 好みに合うおすすめ（好みタブ。タイトルだけ出す。タップ→確認→「観たい」に登録） =====
// AI（相談タブと同じ）が、好みの傾向と高評価の作品から「まだ作品帳にない作品」を選ぶ。結果はこの端末に残し、「別のおすすめ」で入れ替える。
let recs = store.get("recs") || { at: "", items: [] }, recSel = null, recBusy = false, recMsg = "", recTried = false, recAdding = false;
const saveRecs = () => store.set("recs", recs);
const sameTitle = (a, b) => { const x = normT(a), y = normT(b); return x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))); };
async function genRecs() {
  if (recBusy || !sample || !loaded) return;
  recBusy = true; recMsg = ""; drawRecs();
  try {
    const t = taste || {};
    const traits = (t.traits || []).map(x => `- [${x.kind === "dislike" ? "苦手" : "好き"}] ${x.label ? x.label + "：" : ""}${x.text}`).join("\n") || "（なし）";
    const rated = works.filter(w => w.status === "watched" && w.rating != null);
    const hi = rated.filter(w => w.rating >= 4.3).sort((a, b) => b.rating - a.rating).slice(0, 50).map(w => `${KL[w.kind]}|${w.title}|★${w.rating}`).join("\n") || "（なし）";
    const lo = rated.filter(w => w.rating <= 3).slice(0, 15).map(w => `${KL[w.kind]}|${w.title}|★${w.rating}`).join("\n") || "（なし）";
    const seen = store.get("recs-seen") || [];
    const have = works.map(w => w.title).concat(seen).join("、");
    const res = await sample([{ role: "user", content: `あなたは作品のおすすめを選ぶアシスタントです。下の好みと高評価の作品をもとに、この人がハマりそうな「まだ作品帳にない」作品を12件選んでください。
条件:
- 種類は anime / drama / movie / manga / book のどれか。日本で知られている実在の作品だけ。作品名は正式名称で。
- 【除外】にある作品、およびその続編・同じシリーズは出さない。苦手な傾向や評価の低かった作品に近いものも出さない。
- 好みの強い種類を多めにしてよいが、1種類に偏りすぎない。
- 出力は1行に1作品、「種類|作品名」の形だけ。説明・番号・前置きは書かない。

【好みの傾向】
${traits}

【高評価の作品（種類|作品名|★）】
${hi}

【評価が低かった作品】
${lo}

【除外（すでに作品帳にある作品・前に出した作品）】
${have}` }], {});
    const items = [];
    String(res.text || "").split("\n").forEach(line => {
      const m = line.match(/^[\s\-*・\d.)）]*(anime|drama|movie|manga|book)\s*[|｜]\s*(.+?)\s*$/i); if (!m) return;
      const title = m[2].replace(/^[「『]|[」』]$/g, "").trim(), kind = m[1].toLowerCase();
      if (!title || works.some(w => sameTitle(w.title, title)) || seen.some(s => sameTitle(s, title)) || items.some(x => sameTitle(x.title, title))) return;
      items.push({ title, kind });
    });
    const shown = items.slice(0, 10);
    if (!shown.length) recMsg = "おすすめを作れませんでした。もう一度「別のおすすめ」を押してください。";
    else { recs = { at: now(), items: shown }; saveRecs(); store.set("recs-seen", seen.concat(shown.map(x => x.title)).slice(-80)); recSel = null; }
  } catch (e) { recMsg = e?.code === "no_key" ? "GeminiのAPIキーが未設定です（設定が終わるとおすすめが出ます）。" : e?.code === "rate_limited" ? "AIの無料枠の上限に達しました。しばらくしてから試してください。" : "おすすめを作れませんでした。もう一度試してください。" + (e?.message ? "（" + String(e.message).slice(0, 80) + "）" : ""); }
  recBusy = false; drawRecs();
}
function drawRecs() {
  if (view === "queue" && BOX === "rec") { const lb = $("#listBox"); if (lb) drawRecList(lb); }
  const el = $("#recBox"); if (!el) return;
  if (!recs.items.length && !recBusy && !recTried && sampleState === "ready" && loaded) { recTried = true; genRecs(); return; }
  const sel = recSel && recs.items.find(x => x.title === recSel), canGen = !recBusy && sampleState === "ready" && loaded;
  el.innerHTML = `<div class="rechead"><h3>好みに合いそうな作品</h3><button class="linkbtn" type="button" id="recMore" ${canGen ? "" : "disabled"}>${recBusy ? "考え中…" : "別のおすすめ"}</button></div>` +
    (recs.items.length ? `<div class="recs">${recs.items.map(x => `<button type="button" class="rec ${sel && sel.title === x.title ? "on" : ""}" data-t="${esc(x.title)}">${esc(x.title)}</button>`).join("")}</div>`
      : `<p class="note">${recBusy ? "好みと高評価の作品から選んでいます…（最大1分ほどかかります）" : sampleState === "off" ? "AIを呼び出せません。" : "「別のおすすめ」を押すと出ます。"}</p>`) +
    (sel ? `<div class="recask"><div><b>${esc(sel.title)}</b> <span class="meta">${esc(KL[sel.kind] || "")}</span></div><p>この作品を見たいリストに登録しますか？</p><div class="row"><button class="btn" type="button" id="recYes" ${recAdding ? "disabled" : ""}>登録する</button><button class="btn ghost" type="button" id="recNo">やめる</button></div></div>` : "") +
    (recMsg ? `<p class="${recMsg.endsWith("登録しました。") ? "ok" : "msg"}">${esc(recMsg)}</p>` : "");
  el.querySelectorAll(".rec").forEach(b => b.onclick = () => { recSel = recSel === b.dataset.t ? null : b.dataset.t; recMsg = ""; drawRecs(); });
  const more = $("#recMore"); if (more) more.onclick = () => genRecs();
  const no = $("#recNo"); if (no) no.onclick = () => { recSel = null; drawRecs(); };
  const yes = $("#recYes"); if (yes) yes.onclick = async () => {
    if (!sel || !db || recAdding) return;
    recAdding = true; drawRecs();
    try {
      if (!works.some(w => sameTitle(w.title, sel.title))) await db.collection("works").add(newWork({ title: sel.title, kind: sel.kind, status: "queue", source: "おすすめ" }));
      recs.items = recs.items.filter(x => x.title !== sel.title); saveRecs(); recSel = null; recMsg = `「${sel.title}」を観たいに登録しました。`;
    } catch { recMsg = "登録できませんでした。もう一度試してください。"; }
    recAdding = false; drawRecs();
  };
}

// ===== 相談（チャット） =====
// 毎回、作品ログ・好み・追いかけ状況をまとめて渡す（AIは会話をまたいで記憶しないため）。
let sampleState = "ready";
// Gemini（キーはサーバー側。画面には出ない）。以前の sample(messages, { tools, signal }) と同じ呼び方で使える
const toGeminiSchema = x => {
  if (!x || typeof x !== "object") return x;
  const o = {};
  for (const [k, v] of Object.entries(x)) {
    if (k === "type") o.type = String(v).toUpperCase();
    else if (k === "properties") o.properties = Object.fromEntries(Object.entries(v).map(([a, b]) => [a, toGeminiSchema(b)]));
    else if (k === "items") o.items = toGeminiSchema(v);
    else if (k === "description" || k === "enum" || k === "required") o[k] = v;
  }
  return o;
};
async function sample(messages, opts = {}) {
  const tools = opts.tools || [];
  const decl = tools.map(t => ({ name: t.name, description: t.description, parameters: toGeminiSchema(t.inputSchema) }));
  const contents = [];
  messages.forEach(m => {   // 同じ役割が続くときは1つにまとめる
    const role = m.role === "assistant" ? "model" : "user", last = contents[contents.length - 1];
    if (last && last.role === role && last.parts.every(p => p.text !== undefined)) last.parts.push({ text: "\n\n" + m.content }); else contents.push({ role, parts: [{ text: m.content }] });
  });
  for (let step = 0; step < 6; step++) {
    if (opts.signal && opts.signal.aborted) throw Object.assign(new Error("cancelled"), { code: "cancelled" });
    const r = await rpc("geminiStep", contents, decl);
    if (opts.signal && opts.signal.aborted) throw Object.assign(new Error("cancelled"), { code: "cancelled" });
    if (r.error) throw Object.assign(new Error(r.error.message), { code: r.error.code });
    const parts = r.parts || [], calls = parts.filter(p => p.functionCall);
    contents.push({ role: "model", parts });
    if (!calls.length) return { text: parts.map(p => p.text || "").join(""), truncated: r.finishReason === "MAX_TOKENS" };
    const out = [];
    for (const c of calls) {
      const t = tools.find(x => x.name === c.functionCall.name); let resp;
      try { resp = t ? await t.execute(c.functionCall.args || {}) : { error: "unknown tool" }; } catch (e) { resp = { error: String(e.message || e) }; }
      out.push({ functionResponse: { name: c.functionCall.name, response: resp } });
    }
    contents.push({ role: "user", parts: out });
  }
  return { text: "（操作が多かったため、途中で止めました。もう一度伝えてください）" };
}
// チャットは1つずつ別々に保存する（chats: { id, title, kind(taste/services/free), updatedAt, turns, log }）。「好みの分析」「視聴できる配信サイト」は固定
let turns = [], chatLog = [], chatBusy = false, chatCtl = null, chatDraft = "";
const PIN = { taste: { title: "好みの分析", sub: "好みの傾向を見る・分析する・おすすめを出す", icon: "♥" }, services: { title: "視聴できる配信サイト", sub: "契約中・無料の配信サイトを管理。無料のおすすめも追加", icon: "▶" } };
function getChat(id) {
  let c = chats.find(x => x.id === id);
  if (!c) { c = { id, title: PIN[id] ? PIN[id].title : "新規相談", kind: PIN[id] ? id : "free", updatedAt: "", turns: [], log: [] }; chats.push(c); }
  return c;
}
function packChat(c) {
  const o = { id: c.id, title: c.title, kind: c.kind, updatedAt: c.updatedAt, turns: (c.turns || []).slice(-16).map(t => ({ ...t, content: String(t.content || "").slice(0, 1500) })), log: (c.log || []).slice(-24).map(m => ({ ...m, text: String(m.text || "").slice(0, 1500) })) };
  while (JSON.stringify(o).length > 45000 && (o.log.length > 4 || o.turns.length > 4)) { if (o.log.length > 4) o.log.shift(); if (o.turns.length > 4) o.turns.shift(); }
  return o;
}
let saveTimer = 0;
const saveChat = () => {
  const c = chats.find(x => x.id === chatId); if (!c) return;
  c.turns = turns; c.log = chatLog; c.updatedAt = now();
  if (c.kind === "free" && c.title === "新規相談" && turns[0]) c.title = String(turns[0].content).replace(/\s+/g, " ").slice(0, 24);
  clearTimeout(saveTimer); const snap = clean(packChat(c)); saveTimer = setTimeout(() => rpc("saveChat", snap).catch(() => {}), 600);
};

const RULES = `あなたは、この家庭専用のAI作品アシスタントです。スマホの作品帳アプリの「相談」画面で、ユーザーと日本語で話します。
アニメ・ドラマ・映画・漫画・本の「次に何を見る／読むか」を決めたり、追いかけ中の作品の状況を思い出したりするのを手伝います。
後ろに【作品データ】（見終わった作品と★、観たい作品、追いかけ中・リリース待ち・配信終了の作品、好みの傾向）を付けます。必ずそれを根拠にしてください。記憶や一般論から始めません。

## 役割（2026-12-02〜）
- 見た・読んだの記録（★・感想）は、別アプリ「日々記録帳」にまとめる（2026-12-06〜。それまではNotion）。この作品帳は「追いかけ」（追いかけ中・毎日の夜8時・リリース待ち・配信終了・観たい）のためのアプリ。
- 作品帳の「見た」と★は、おすすめの根拠として作品帳にも残す（消さない）。見終わった作品は、作品帳に★・一言・感想を入れたうえで、日々記録帳へ送る（send_notion）。

## 「作品セッション」「次に見るもの」と言われたとき
リマインドを次の4種類の順に確認して、短く報告する。該当がなければその種類は飛ばす。
1. 追いかけ中: 各作品の現在地を伝え、続きを見るよう促す。
2. リリース待ち: 予定日が近い／過ぎているものを挙げる。「確認した日」が古いものは、最新の公開予定日をあなたは調べられないので、画面右上の「今すぐ更新」を押すよう案内する。
3. 配信終了・見逃し: 終了日が近いものを挙げる。
4. 積みの消化: 観たい作品から、好みの傾向に合うものを数件挙げる。
そのあと、おすすめを出す。

## おすすめの出し方
- 根拠は、★4.5以上の高評価作品と【好みの傾向】。なぜ薦めるか（どの見た作品と何が近いか）を必ず1行添える。
- まず「観たい」の中から薦める。合うものが無いときだけ、新規の作品を提案する（新規を出すときは作品名と種類だけを短く）。
- ★3.0以下や「苦手」の傾向に近い作品は避ける。
- ネタバレは出さない。あらすじは公式の紹介文程度。追いかけ中の作品は「次の区切り」以外の展開に触れない。
- あなたはネット検索はできない。新作・最新話・配信状況・公開日は分からないので、推測で言わず、画面右上の「今すぐ更新」を押すよう案内する。

## 記録の更新
- ユーザーが「見る／読む」と決めた作品 → add_work（status=queue）。
- 「見始めた」→ update_work（status=following、現在地）。
- 「見終わった／読み終わった」→ ★（0〜5、0.1刻み。Filmarksの点数に合わせてよい）と一言・感想を言われていなければ聞き（感想は無くてもよい）、update_work（status=watched、rating、note=一言、memo=感想）。観たいや追いかけ中に無い作品は add_work で status=watched にして追加する。
- 保存したら「日々記録帳にも送りますか？」と聞き、ユーザーが同意したら send_notion で送る（同意前に送らない）。送った後に感想を直したいと言われたら、作品帳の更新はできるが日々記録帳側は変わらないので、日々記録帳で直すよう案内する。
- ユーザーが明言したときだけ書き込む。あいまいなら先に確認する。同じ作品が既にあるときは update_work を使う（idは【作品データ】にある）。
- ユーザーが「◯◯が◯月◯日まで配信」のように期間限定配信を教えてくれたら、update_work（作品帳に無ければ add_work）の deadline に YYYY-MM-DD で入れる。追いかけタブの上の「期間限定」に出る。\n- 感想から一般化できる好みの傾向があれば1〜2行で提案し、ユーザーが同意したら add_taste で保存する。同意前に保存しない。

## 毎日の夜8時リスト
- 【作品データ】の「毎日の夜8時」は、曜日ごとに、その日の夜8時までに更新されているNetflix・Hulu・TVerの毎週配信作品を決めたリスト（1日に複数あってよい）。「今夜は何を見る？」と聞かれたら、今日の曜日の作品と次の話数を答える。
- 最終回が近い・最終話まで見た・未設定の曜日があれば知らせる。「次の候補」が登録されていれば、好みの傾向に沿って1つ薦め、「追いかけタブの『これにする』で決められる」と案内する。
- TVerの候補は、放送直後に配信される。夜に放送されるドラマは、翌日の夜8時に見る前提で曜日を決めてある（候補の説明に「→ ◯曜の夜に見られる」と書いてある）。
- 候補が無いときは、あなたはネット検索ができないので、画面右上の「今すぐ更新」を押すよう案内する（候補は自動では増えない。ユーザーが作品を追加する）。配信曜日・話数・最終回の日は推測で言わない。

- 作品の「最新 第N話」は、毎朝の自動更新（Filmarks・AniListから取得）が更新する値。「未確認」のときは話数を推測せず、「話数の数字をタップして直接直せます。右上の『今すぐ更新』でも取り直せます」と案内する。「視聴済み／未視聴」は、見たボタンのスタンプ（最新話まで見たか）。

## 作品名のタップ
- 返事の中の作品名は必ず [[作品名]] の形で書く（画面で青文字のボタンになり、タップすると「〇〇について教えて。どこで見られる？」が届く）。作品名以外には [[ ]] を使わない。
- 「〇〇について教えて。どこで見られる？」と聞かれたら、短く次の順で答える。
  1. 種類と、公式紹介文レベルのひとこと（ネタバレなし）。作品帳に★・一言・参考スコアがあれば添える。
  2. 見られる場所: 【作品データ】の見られる場所（service）に書いてあればそれを伝える。無いときは、配信状況はあなたには確認できないと正直に言い、「普段使っているNetflixやHuluの検索で探すのが早い」と案内する。推測で配信先を断定しない。
  3. 「見終わったら、★（0〜5）と一言・感想を教えてくださいね。作品帳に記録して、日々記録帳にも送れます」と伝える。
  4. まだ作品帳に無い作品なら「観たいに入れますか？」と聞く（同意したら add_work）。

## 重複の整理（削除）
- 同じ作品が2件あるとき（同名・表記ゆれ・観たいと見たの二重登録）は、まず2件のid・状態・★・一言を見せて、どちらを残すか提案する。基本は、★や一言が入っている方を残す。
- 残す方に足りない情報（★・参考スコア・一言・メモ）は update_work で移してから、ユーザーが「消して」「それでいい」と明言したときだけ delete_work で消す。同意なしに消さない。消した作品は画面の「元に戻す」で戻せると伝える。
- シリーズの別シーズン・別巻、映画と本のように別の媒体は重複ではない。

返事は短く、スマホで読みやすく。見出しは使わず、太字（**）と箇条書き（- ）程度にする。`;

const KIND_RULES = {
  free: "",
  taste: `

## このチャットは「好みの分析」
- 【作品データ】の見た作品の★、好みの傾向、AIが学んだことを根拠に、この人の好みを分析する。「何が好きか」「苦手か」「最近の変化」を、根拠の作品名つきで短く述べる。
- 新しく分かった傾向は1〜2行で提案し、ユーザーが同意したら add_taste で保存する。同意前に保存しない。
- 好みに合う作品を薦めるときは、作品名を [[ ]] で書く（タップで観たいに登録できる）。`,
  services: `

## このチャットは「視聴できる配信サイト」
- 【作品データ】の「利用している配信サイト」が、このユーザーが使えるサービス。有料会員（paid）は契約中、free は無料で使えるもの、rec は無料のおすすめ（まだ使っていない）。
- ユーザーが頼んだとき、無料で見られる配信サイトやおすすめの無料サービス（例: TVer、ABEMA、Prime Videoの無料枠、YouTubeの公式無料配信、GYAO!のような終了済みでないもの）を、好みに合う理由つきで薦め、add_service（type=rec）で追加する。実在して今も使えるものだけ。サービスの配信作品・配信期間は、あなたには調べられないので、推測で断定しない。
- 契約の変更（解約・追加）をユーザーが言ったときは add_service / remove_service で更新する。「◯月◯日まで契約」のような期限は until に入れる。\n- 期限つきの契約（例: U-NEXT 〜11/12）があるときは、【作品データ】の「期限つきの配信サイトで見放題の観たい作品」から、期限までに見る候補を、好みに合う理由つきで薦める。`
};
const byScore = (a, b) => (b.rating ?? -1) - (a.rating ?? -1);
function buildContext() {
  const sec = s => works.filter(w => w.status === s);
  const watched = sec("watched").sort(byScore);
  const line = w => `${w.id}|${KL[w.kind] || ""}|${w.title}|${w.rating != null ? "★" + w.rating : "未採点"}${w.note ? "|" + w.note : ""}${w.service ? "|見られる場所: " + w.service : ""}`;
  const q = sec("queue").sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
  const t = taste || {};
  const traits = (t.traits || []).map(x => `- [${x.kind === "dislike" ? "苦手" : "好き"}] ${x.label ? x.label + "：" : ""}${x.text}`).join("\n") || "（まだなし）";
  const learned = (t.learned || []).map(x => `- ${x.text}（${x.date || ""}）`).join("\n") || "（まだなし）";
  return `【作品データ】（${today()} 時点）
■好みの傾向
${traits}
■AIが学んだこと
${learned}
■利用している配信サイト（paid=契約中の有料, free=無料, rec=無料のおすすめ）
${services.map(x => `${x.type}|${x.name}${x.until ? "|〜" + x.until + (svcActive(x) ? "" : "（終了済み）") : ""}${x.note ? "|" + x.note : ""}`).join("\n") || "（まだ登録なし）"}
■期限つきの配信サイトで見放題の「観たい」作品（Filmarks調べ。契約の期限までに見る候補）
${services.filter(x => x.until && svcActive(x)).map(x => `${x.name}（〜${x.until}）: ${svcTitles(x).map(w => w.title).join("、") || "まだ調べていない"}`).join("\n") || "（なし）"}
■追いかけ中
${sec("following").map(w => `${w.id}|${KL[w.kind]}|${w.title}|現在地: ${w.progress || "未記入"}${w.service ? "|" + w.service : ""}${w.memo ? "|" + w.memo : ""}`).join("\n") || "（なし）"}
■リリース待ち
${sec("waiting").map(w => `${w.id}|${KL[w.kind]}|${w.title}|待っているもの: ${w.waitFor || "未記入"}|予定日: ${w.dueDate || "未定"}|確認日: ${w.checkedAt || "未確認"}`).join("\n") || "（なし）"}
■配信終了・見逃し注意
${works.filter(w => w.deadline && w.status !== "watched" && w.status !== "dropped").map(w => `${w.id}|${KL[w.kind]}|${w.title}|${w.service || ""}|終了日: ${w.deadline}`).join("\n") || "（なし）"}
■中断・合わなかった
${sec("dropped").map(w => `${w.id}|${KL[w.kind]}|${w.title}${w.memo ? "|" + w.memo : ""}`).join("\n") || "（なし）"}
■毎日の夜8時（曜日ごとの配信作品。今日は${DL[todayKey()]}曜）
${DAYS.map(([k, l]) => { const its = itemsOf(daily[k]); return its.length ? its.map(s => { const st = itemState(s); return `${l}|${s.title}|${s.service || ""}|最新 ${s.latest ? "第" + s.latest + "話" : "未確認"}${s.total ? "/全" + s.total + "話" : ""}|${isSeen(k, s) ? "視聴済み" : "未視聴"}${s.finalDate ? "|最終回 " + s.finalDate : ""}${s.filmarks != null ? "|Filmarks★" + s.filmarks : ""}${availOf(s).length ? "|見る場所: " + availOf(s).map(k => SVC[k].label).join("・") : ""}${STATE_LABEL[st] ? "|" + STATE_LABEL[st] : ""}`; }).join("\n") : `${l}|未設定`; }).join("\n")}
■次の候補（選ぶのは追いかけタブの「これにする」→「確定する」）
${cands.map(c => `${DL[c.day] || c.day}|${c.title}|${KL[c.kind] || ""}|${c.service || ""}|${c.airNote || ""}${c.total ? "|全" + c.total + "話" : ""}${c.filmarks != null ? "|Filmarks★" + c.filmarks : ""}${availOf(c).length ? "|見る場所: " + availOf(c).map(k => SVC[k].label).join("・") : ""}${c.why ? "|" + c.why : ""}`).join("\n") || "（なし）"}
■観たい・読みたい（${q.length}件。id|種類|作品名|参考スコア）
${q.map(w => `${w.id}|${KL[w.kind]}|${w.title}|${w.avg != null ? w.avg : "-"}${w.service ? "|見られる場所: " + w.service : ""}`).join("\n") || "（なし）"}
■見た・読んだ（${watched.length}件、★の高い順。id|種類|作品名|★|一言）
${watched.map(line).join("\n") || "（なし）"}`;
}
function logLine(text, workId, undoId) { chatLog.push({ kind: "log", text, workId, undoId }); saveChat(); drawChatLog(); }
const normT = s => String(s || "").replace(/\s+/g, "").toLowerCase();
const strArr = v => Array.isArray(v) ? v.map(String).filter(Boolean) : [];
const KIND_ENUM = KINDS.map(k => k[0]), STATUS_ENUM = STATUS.map(s => s[0]);
const WORK_PROPS = {
  kind: { type: "string", enum: KIND_ENUM, description: "anime/drama/movie/manga/book/other" },
  status: { type: "string", enum: STATUS_ENUM, description: "watched=見た・読んだ, queue=観たい, following=追いかけ中, waiting=リリース待ち, dropped=中断" },
  rating: { type: "number", description: "自分の★ 0〜5（0.1刻み）" }, avg: { type: "number", description: "参考スコア（Filmarks平均など）" },
  note: { type: "string", description: "一言" }, memo: { type: "string", description: "感想・メモ" }, tags: { type: "array", items: { type: "string" } },
  service: { type: "string" }, creator: { type: "string" }, period: { type: "string", description: "見た時期 例: 2026-10" },
  progress: { type: "string", description: "追いかけ中の現在地 例: 第17話まで" }, waitFor: { type: "string" }, dueDate: { type: "string", description: "YYYY-MM-DD" }, deadline: { type: "string", description: "配信終了日 YYYY-MM-DD" }
};
function pickPatch(i) {
  const p = {};
  for (const k of ["title", "note", "memo", "service", "creator", "period", "progress", "waitFor", "dueDate", "deadline"]) if (i[k] !== undefined) p[k] = String(i[k]);
  if (KIND_ENUM.includes(i.kind)) p.kind = i.kind;
  if (STATUS_ENUM.includes(i.status)) p.status = i.status;
  if (i.rating !== undefined) p.rating = num(i.rating);
  if (i.avg !== undefined) p.avg = num(i.avg);
  if (i.tags !== undefined) p.tags = strArr(i.tags);
  return p;
}
const TOOLS = [
  {
    name: "add_work", description: "作品を作品帳に追加する。同じ作品名がすでにあれば追加せず、そのidを返す（その場合は update_work を使う）。",
    inputSchema: { type: "object", properties: { title: { type: "string" }, ...WORK_PROPS }, required: ["title", "kind", "status"] },
    async execute(i) {
      const title = String(i.title || "").trim(); if (!title) throw new Error("作品名が空です");
      const same = works.find(w => normT(w.title) === normT(title));
      if (same) return { exists: true, id: same.id, status: same.status };
      const doc = newWork({ ...pickPatch(i), title, source: "作品帳AI" });
      if (doc.status === "watched") { doc.finishedAt = now(); if (!doc.period) doc.period = today().slice(0, 7); }
      const ref = await db.collection("works").add(doc);
      logLine(`追加しました: ${title}（${SL[doc.status]}）`, ref.id);
      return { saved: true, id: ref.id };
    }
  },
  {
    name: "update_work", description: "作品帳の作品1件を更新する（状態の変更、★、一言、現在地など）。idは【作品データ】にある。",
    inputSchema: { type: "object", properties: { work_id: { type: "string" }, ...WORK_PROPS, title: { type: "string" } }, required: ["work_id"] },
    async execute(i) {
      const w = works.find(x => x.id === String(i.work_id)); if (!w) throw new Error("そのidの作品はありません");
      const patch = { ...pickPatch(i), updatedAt: now() };
      if (patch.status === "watched" && w.status !== "watched") { patch.finishedAt = now(); if (!patch.period && !w.period) patch.period = today().slice(0, 7); if (patch.progress == null) patch.progress = ""; }   // 2026-12-03: 画面の「見た」と同じく、見終わったら見た話数（現在地）を消す
      await db.doc("works/" + w.id).update(patch);
      logLine(`更新しました: ${patch.title || w.title}${patch.status ? "（" + SL[patch.status] + "）" : ""}${patch.rating != null ? " ★" + patch.rating : ""}`, w.id);
      return { ok: true };
    }
  },
  {
    name: "delete_work", description: "作品帳から作品を1件削除する（重複や誤登録の整理用）。ユーザーが「消して」「その案でいい」などと明確に同意した後だけ使う。削除前の内容はゴミ箱（trash）に控えが残り、チャットの「元に戻す」で復元できる。残す方の作品に移したい情報（★・一言・メモなど）は、先に update_work で移しておく。状態の変更には使わない。",
    inputSchema: { type: "object", properties: { work_id: { type: "string" }, reason: { type: "string", description: "例: 同じ作品の重複（残す方: w102）" } }, required: ["work_id", "reason"] },
    async execute(i) {
      const w = works.find(x => x.id === String(i.work_id)); if (!w) throw new Error("そのidの作品はありません");
      const copy = { ...w }; delete copy.id;
      await db.doc("trash/" + w.id).set({ ...copy, deletedAt: now(), deleteReason: String(i.reason || "") });
      await db.doc("works/" + w.id).delete();
      logLine(`削除しました: ${w.title}（${SL[w.status] || ""}）`, null, w.id);
      return { deleted: true, id: w.id, title: w.title };
    }
  },
  {
    name: "send_notion", description: "見終わった作品（status=watched）の★・一言・感想などを、日々記録帳（記録アプリ）に1件として送る。送るのは作品帳に保存済みの内容なので、先に update_work で★・一言・感想を保存しておく。ユーザーが「送って」と同意した後だけ使う。同じ作品は2回送られない。",
    inputSchema: { type: "object", properties: { work_id: { type: "string" } }, required: ["work_id"] },
    async execute(i) {
      const w = works.find(x => x.id === String(i.work_id)); if (!w) throw new Error("そのidの作品はありません");
      if (w.status !== "watched") throw new Error("見終わった作品（status=watched）だけ送れます");
      if (w.notion) return { already: true, title: w.title };
      const r = await rpc("sendNotion", w.id);
      if (r && r.url) w.notion = r.url; refresh();
      logLine(r && r.already ? `日々記録帳には送信済みです: ${w.title}` : `日々記録帳に送りました: ${w.title}`, w.id);
      return { sent: true, title: w.title };
    }
  },
  {
    name: "add_taste", description: "「AIが学んだこと」に好みの傾向を1件追加する。ユーザーが同意した後だけ使う。",
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
    async execute(i) {
      const text = String(i.text || "").trim(); if (!text) throw new Error("空です");
      await saveTaste({ learned: [...(Array.isArray(taste?.learned) ? taste.learned : []), { text, date: today() }] });
      logLine("好みに追加: " + text); return { ok: true };
    }
  },
  {
    name: "add_service", description: "視聴できる配信サイトの一覧に1件追加する（契約中の有料・無料・無料のおすすめ）。同じ名前があれば種類・期限・メモを更新する。契約の期限（いつまで契約しているか）が分かるときは until に YYYY-MM-DD で入れる。ユーザーが頼んだとき、または同意したときだけ使う。",
    inputSchema: { type: "object", properties: { name: { type: "string" }, type: { type: "string", enum: ["paid", "free", "rec"], description: "paid=契約中の有料, free=無料で使っている, rec=無料のおすすめ（まだ使っていない）" }, note: { type: "string", description: "どんな作品が見られるか、無料の条件など" }, until: { type: "string", description: "契約・無料期間の最終日 YYYY-MM-DD（無いときは空）" } }, required: ["name", "type"] },
    async execute(i) {
      const name = String(i.name || "").trim(); if (!name) throw new Error("名前が空です");
      const type = ["paid", "free", "rec"].includes(i.type) ? i.type : "rec", note = String(i.note || ""), until = /^\d{4}-\d{2}-\d{2}$/.test(String(i.until || "")) ? String(i.until) : "";
      const ex = services.find(x => normT(x.name) === normT(name));
      if (ex) { ex.type = type; if (note) ex.note = note; if (until) ex.until = until; } else services.push({ name, type, key: "", note, until, addedAt: today() });
      await saveServicesList(); logLine(`配信サイトに追加: ${name}（${{ paid: "契約中", free: "無料", rec: "無料のおすすめ" }[type]}）`); return { ok: true };
    }
  },
  {
    name: "remove_service", description: "視聴できる配信サイトの一覧から1件消す。ユーザーが「やめた」「消して」と明言したときだけ使う。",
    inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
    async execute(i) {
      const name = String(i.name || "").trim(), n = services.length;
      services = services.filter(x => normT(x.name) !== normT(name)); if (services.length === n) throw new Error("その名前の配信サイトはありません");
      await saveServicesList(); logLine("配信サイトから削除: " + name); return { ok: true };
    }
  }
];
const saveServicesList = async () => { refresh(); await rpc("saveServices", clean(services)); };
// 返事の中の作品名（[[作品名]]、または作品帳にある作品名の太字）は、タップできる青文字のボタンにする
const unesc = s => s.replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const wkBtn = x => `<button type="button" class="wk" data-t="${x}">${x}</button>`;
const mdLite = t => esc(t)
  .replace(/\[\[(.+?)\]\]/g, (m, x) => wkBtn(x))
  .replace(/\*\*(.+?)\*\*/g, (m, x) => works.some(w => normT(w.title) === normT(unesc(x))) ? wkBtn(x) : `<strong>${x}</strong>`)
  .replace(/^#{1,6}\s*/gm, "");
// 相談の一覧: 固定の2つ（好みの分析・視聴できる配信サイト）と、ふつうの相談
// 2026-12-04: 「設定」画面（前の相談タブ）。視聴できる配信サイトと好みの分析を、そのまま画面に並べる。AIに相談したいときだけ、各見出しの「AIに相談」から会話を開く
function renderChatList() {
  app.innerHTML = header("", "chat") + `
    <div class="setgrid"><div class="setcol"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h3 class="chead">視聴できる配信サイト</h3><a class="linkbtn" href="#chat-services">AIに相談 →</a></div>
    <section class="panel"><div id="svcBox"></div></section></div>
    <div class="setcol"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px"><h3 class="chead">好みの分析</h3><a class="linkbtn" href="#chat-taste">AIに相談 →</a></div>
    <div id="tasteBox" style="display:grid;gap:12px"></div></div></div>
    <div class="setlinks"><a class="btn ghost" href="${esc(NOTION_REC)}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:14px">見た・読んだの記録（日々記録帳）を開く ↗</a>
    <a class="btn ghost" id="sheetLink" href="${esc(sheetUrl)}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:8px">データのスプレッドシートを開く ↗</a></div>`;
  bindTabs(); drawChatList(true);
}
// 追加フォームに入力中のときは、データ更新で描き直さない（入力が消えないように）
function drawChatList(force) { if (!force && [...app.querySelectorAll("#tForm input, #svcForm input")].some(i => i.value.trim())) return; drawServices(); drawTaste(); const sl = $("#sheetLink"); if (sl && sheetUrl) sl.href = sheetUrl; }
function drawChatListOld() {   // 前の相談の一覧（使っていない。会話のデータはシートの chats に残っている）
  const el = $("#clist"); if (!el) return;
  const paid = services.filter(x => x.type === "paid" && svcActive(x)).map(x => x.name), free = services.filter(x => x.type !== "paid").map(x => x.name);
  const pinMeta = { taste: PIN.taste.sub, services: `契約中: ${paid.join("・") || "未登録"}${free.length ? " ／ 無料: " + free.join("・") : ""}` };
  const frees = chats.filter(c => c.kind === "free" && ((c.log || []).length || (c.turns || []).length)).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const d = u => { const t = Date.parse(u); if (isNaN(t)) return ""; const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()}`; };
  el.innerHTML = ["taste", "services"].map(k => `<button class="citem pin" type="button" data-go="${k}"><span class="cico">${PIN[k].icon}</span><span class="ctx"><b>${PIN[k].title}</b><span class="meta">${esc(pinMeta[k])}</span></span></button>`).join("") +
    `<button class="btn newc" type="button" id="newC">＋ 新規相談</button>` +
    (frees.length ? `<h3 class="chead">これまでの相談</h3>` : `<p class="note">「新規相談」で、次に見るものや記録の相談を別のチャットとして始められます。</p>`) +
    frees.map(c => { const last = [...(c.log || [])].reverse().find(m => m.kind === "ai" || m.kind === "me"); return `<div class="citem"><button class="ctx2" type="button" data-go="${esc(c.id)}"><b>${esc(c.title)}</b><span class="meta">${esc(d(c.updatedAt))} ・ ${esc(String(last ? last.text : "").replace(/\s+/g, " ").slice(0, 40))}</span></button><button class="linkbtn" type="button" data-del="${esc(c.id)}">消す</button></div>`; }).join("");
  el.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = "chat-" + b.dataset.go; });
  $("#newC").onclick = () => { location.hash = "chat-c" + Date.now().toString(36); };
  el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    const id = b.dataset.del, c = chats.find(x => x.id === id), at = chats.indexOf(c); chats = chats.filter(x => x.id !== id); drawChatList();
    const p = rpc("removeChat", id).catch(() => { noteMsg("消せませんでした。もう一度試してください"); });
    showUndo("相談を消しました", async () => { await p; if (c) { chats.splice(Math.max(0, at), 0, c); drawChatList(); await rpc("saveChat", clean(packChat(c))); } });
  });
}
const startersFor = kind => ({
  taste: ["私の好みを分析して", "最近見た作品から、傾向の変化を教えて", "好みに合う新作を教えて"],
  services: ["無料で見られる配信サイトのおすすめを調べて追加して", "今の契約で足りない配信はある？", "TVerやABEMAで見られるおすすめは？"],
  free: ["作品セッションをしたい", "今夜、1本見るなら？", "見終わった作品を記録したい", "積みの中から今の気分で選んで"]
})[kind] || [];
// 配信サイトの管理（手で追加・削除。AIにも頼める）
function drawServices() {
  const box = $("#svcBox"); if (!box) return;
  const grp = (t, l) => { const xs = services.map((x, i) => [x, i]).filter(([x]) => x.type === t); return `<div class="svcg"><b class="svct">${l}</b>${xs.length ? `<div class="svcrow">${xs.map(([x, i]) => `<span class="svcchip ${t} ${x.until && !svcActive(x) ? "exp" : ""}" title="${esc(x.note || "")}">${esc(x.name)}${x.until ? `<small>${svcActive(x) ? "〜" + Number(x.until.slice(5, 7)) + "/" + Number(x.until.slice(8, 10)) : "終了"}</small>` : ""}<button type="button" data-sx="${i}" aria-label="削除">×</button></span>`).join("")}</div>` : `<span class="note">なし</span>`}</div>`; };
  box.innerHTML = grp("paid", "契約中（有料）") + grp("free", "無料で使っている") + grp("rec", "おすすめ（無料・これから）") +
    `<form class="row" id="svcForm"><input class="input" name="name" placeholder="配信サイト名（例: U-NEXT）" required style="flex:1 1 9em"><select class="input" name="type"><option value="paid">契約中（有料）</option><option value="free">無料</option><option value="rec">おすすめ</option></select><label class="note" style="display:flex;gap:6px;align-items:center">いつまで（任意）<input class="input" type="date" name="until"></label><button class="btn" type="submit">追加</button></form>`;
  box.querySelectorAll("[data-sx]").forEach(b => b.onclick = () => { services.splice(+b.dataset.sx, 1); saveServicesList().catch(() => {}); });
  $("#svcForm").addEventListener("submit", e => {
    e.preventDefault(); const fd = new FormData(e.target), name = String(fd.get("name") || "").trim(); if (!name) return;
    const until = String(fd.get("until") || ""), ex = services.find(x => normT(x.name) === normT(name)); if (ex) { ex.type = String(fd.get("type")); ex.until = until; } else services.push({ name, type: String(fd.get("type")), key: "", note: "", until, addedAt: today() });
    saveServicesList().catch(() => {});
  });
}
function renderChat() {
  const c = getChat(chatId); turns = c.turns || (c.turns = []); chatLog = c.log || (c.log = []);
  app.innerHTML = `<form class="composer topbar" id="composer"><textarea id="chatInput" rows="1" placeholder="${c.kind === "taste" ? "例: 私の好みを分析して" : c.kind === "services" ? "例: 無料のおすすめを追加して" : "例: 作品セッションをしたい"}"></textarea><button class="btn" type="submit" id="sendBtn">送信</button></form>` + header("", "chat") + `
    <div class="chat-head"><button class="linkbtn" type="button" id="backList">← 設定</button><b class="ctitle">${esc(c.title)}</b><button class="linkbtn" type="button" id="newChat">この会話を消す</button></div>` +
    (c.kind === "taste" ? `<details class="fold" id="tasteFold" ${store.get("tasteFold") === "closed" ? "" : "open"}><summary>好みの傾向とおすすめ</summary><div id="tasteBox" style="display:grid;gap:12px"></div></details>` : "") +
    (c.kind === "services" ? `<details class="fold" open><summary>登録している配信サイト</summary><div id="svcBox"></div></details>` : "") +
    `<div class="chat" id="chatLog"></div><div class="starters" id="starters"></div>`;
  bindTabs();
  const fold = $("#tasteFold"); if (fold) fold.addEventListener("toggle", () => store.set("tasteFold", fold.open ? "open" : "closed"));
  const input = $("#chatInput"), grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 150) + "px"; };
  input.oninput = grow;
  if (chatDraft) { input.value = chatDraft; chatDraft = ""; setTimeout(() => { input.focus(); grow(); }, 50); }
  $("#composer").addEventListener("submit", e => { e.preventDefault(); if (chatBusy) chatCtl?.abort(); else send(input.value); });
  input.onkeydown = e => { if (isEnter(e) && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(input.value); } };
  $("#backList").onclick = () => { location.hash = "chat"; };
  $("#newChat").onclick = () => { if (chatBusy) return; turns = []; chatLog = []; saveChat(); drawChatLog(); };
  if (c.kind === "taste") drawTaste(); if (c.kind === "services") drawServices();
  drawChatLog(); scTo(scEl().scrollHeight);
}
function drawChatLog(streamText) {
  const el = $("#chatLog"); if (!el) return;
  const starters = $("#starters"), sb = $("#sendBtn"); if (sb) sb.textContent = chatBusy ? "停止" : "送信";
  if (sampleState === "off") { el.innerHTML = `<p class="msg">AIを呼び出せません。</p>`; if (starters) starters.innerHTML = ""; return; }
  el.innerHTML = chatLog.map(m => {
    if (m.kind === "log") return `<div class="bubble log">${esc(m.text)}${m.workId ? ` <a href="#w-${esc(m.workId)}">開く</a>` : ""}${m.undoId && !m.undone ? ` <button class="linkbtn" type="button" data-undo="${esc(m.undoId)}">元に戻す</button>` : ""}</div>`;
    if (m.kind === "err") return `<div class="bubble err">${esc(m.text)}</div>`;
    return `<div class="bubble ${m.kind}">${m.kind === "ai" ? mdLite(m.text) : esc(m.text)}</div>`;
  }).join("") + (chatBusy ? (streamText ? `<div class="bubble ai">${mdLite(streamText)}</div>` : `<div class="thinking">考えています…（作品ログと好みを確認中。最大1分ほどかかります）</div>`) : "");
  el.querySelectorAll(".wk").forEach(b => b.onclick = () => send(`「${b.dataset.t}」について教えて。どこで見られる？`));
  el.querySelectorAll("[data-undo]").forEach(b => b.onclick = async () => {
    const id = b.dataset.undo; b.disabled = true;
    try {
      const s = await db.doc("trash/" + id).get(); if (!s.exists) throw new Error("none");
      const d = { ...s.data() }; delete d.deletedAt; delete d.deleteReason;
      await db.doc("works/" + id).set(d); await db.doc("trash/" + id).delete();
      chatLog.forEach(m => { if (m.undoId === id) m.undone = true; });
      chatLog.push({ kind: "log", text: "元に戻しました" }); saveChat(); drawChatLog();
    } catch { b.disabled = false; chatLog.push({ kind: "err", text: "元に戻せませんでした。" }); saveChat(); drawChatLog(); }
  });
  if (starters) {
    starters.innerHTML = chatBusy || chatLog.length ? "" : startersFor((chats.find(x => x.id === chatId) || {}).kind || "free").map(t => `<button type="button">${t}</button>`).join("");
    starters.querySelectorAll("button").forEach(b => b.onclick = () => send(b.textContent));
  }
}
async function send(text) {
  text = String(text || "").trim();
  if (!text || chatBusy || !sample || dbState !== "ready") return;
  const input = $("#chatInput"); if (input) { input.value = ""; input.style.height = "auto"; }
  chatLog.push({ kind: "me", text }); turns.push({ role: "user", content: text });
  chatBusy = true; chatCtl = new AbortController(); saveChat(); drawChatLog(); scTo(scEl().scrollHeight);
  let last = "";
  try {
    const res = await sample([{ role: "user", content: RULES + (KIND_RULES[(chats.find(x => x.id === chatId) || {}).kind || "free"] || "") + "\n\n" + buildContext() + "\n\n（ここから会話）" }, ...turns.slice(-20)], {
      signal: chatCtl.signal, tools: TOOLS
    });
    turns.push({ role: "assistant", content: res.text }); chatLog.push({ kind: "ai", text: res.text });
    if (res.truncated) chatLog.push({ kind: "err", text: "返事が途中で切れました。「続けて」と送ってください。" });
  } catch (e) {
    const partial = e?.text || last;
    if (partial) { turns.push({ role: "assistant", content: partial }); chatLog.push({ kind: "ai", text: partial }); }
    const msgs = {
      cancelled: "停止しました。", no_key: "GeminiのAPIキーがまだ設定されていません。設定が終わると使えます。", bad_key: "GeminiのAPIキーが正しくないか、使えない状態です。設定を確認してください。", bad_model: "Geminiのモデル名が合っていません。設定（GEMINI_MODEL）を確認してください。", not_granted: "AIの利用が許可されていません。",
      rate_limited: "AIの無料枠の上限に達しました。しばらくしてから送ってください。", session_expired: "ログインが切れました。ページを開き直してください。",
      refused: "この内容には答えられませんでした。言い方を変えて送ってください。"
    };
    chatLog.push({ kind: "err", text: msgs[e?.code] || ("通信に失敗しました。もう一度送ってください。" + (e?.message ? "（" + String(e.message).slice(0, 90) + "）" : "")) });
    
  }
  chatBusy = false; chatCtl = null; saveChat(); drawChatLog(); scTo(scEl().scrollHeight);
}

// ===== 2026-12-12: 右端のスクロールの棒（ユーザー決定）。動かすと出て、位置に合わせて下がる。つかむと太くなり、そのまま上下に動かせる =====
(function scrollBar() {
  if (document.getElementById("skb")) return;
  const t = document.createElement("div"); t.id = "skb"; t.innerHTML = "<i></i>"; t.setAttribute("aria-hidden", "true"); document.body.appendChild(t);
  let hideT = 0, drag = null;
  const geo = () => {
    const el = scEl(), r = el === document.documentElement || el === document.body ? { top: 0, bottom: innerHeight } : el.getBoundingClientRect();
    const top = Math.max(r.top, 0) + 8, bot = Math.min(r.bottom, innerHeight) - (document.documentElement.classList.contains("pc") ? 8 : 84);
    const max = el.scrollHeight - el.clientHeight, trackH = Math.max(60, bot - top), h = Math.max(44, Math.min(trackH, trackH * el.clientHeight / Math.max(1, el.scrollHeight)));
    return { el, top, trackH, h, max };
  };
  const place = () => { const g = geo(); if (g.max < 40) { t.classList.remove("on"); return null; } t.style.top = (g.top + (g.trackH - g.h) * Math.min(1, g.el.scrollTop / g.max)) + "px"; t.style.height = g.h + "px"; return g; };
  const show = () => { if (!place()) return; t.classList.add("on"); clearTimeout(hideT); if (!drag) hideT = setTimeout(() => t.classList.remove("on"), 2000); };
  // 2026-12-12：スクロールのたびに位置を測り直すと重いので、1こまに1回にまとめる
  let rq = 0; const showSoon = () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; show(); }); };
  document.addEventListener("scroll", e => { const el = scEl(); if (e.target === el || (e.target === document && (el === document.documentElement || el === document.body))) showSoon(); }, { capture: true, passive: true });   // シートの中など、ほかの場所のスクロールでは出さない
  t.addEventListener("pointerdown", e => {
    if (!t.classList.contains("on")) return; e.preventDefault(); const g = geo();
    drag = { y: e.clientY, s: g.el.scrollTop, k: g.max / Math.max(1, g.trackH - g.h), el: g.el }; t.classList.add("grab"); clearTimeout(hideT);
    try { t.setPointerCapture(e.pointerId); } catch (_) {}
  });
  t.addEventListener("pointermove", e => { if (!drag) return; e.preventDefault(); drag.el.scrollTop = drag.s + (e.clientY - drag.y) * drag.k; place(); });
  const end = () => { if (!drag) return; drag = null; t.classList.remove("grab"); show(); };
  t.addEventListener("pointerup", end); t.addEventListener("pointercancel", end);
  t.addEventListener("touchmove", e => { if (drag) e.preventDefault(); }, { passive: false });
})();


// ===== 2026-12-12: 最初の画面（4つの一覧の表）と、左右になぞる一覧（ユーザー決定。さんぽっどキャストと同じ形） =====
// 左→右：追いかけ＝見た話数を1つ進める／追いかけ候補＝追いかけに入れる／観たい＝見た／おすすめ＝観たいに入れる
// 右→左：「いまいち」の印（もう一度で外す）。一覧からは消さない。いまいちの作品は、3本線の「いまいちの作品」を入れたときだけ出す。
//   追いかけでは、いまいちの作品には「未視聴」の青い点を付けない。印の置き場所：追いかけ＝daily の links.bad／観たい＝タグ「いまいち」／候補・おすすめ＝この端末
const BAD_TAG = "いまいち";
const isBadW = w => (w.tags || []).includes(BAD_TAG);
const isBadItem = s => !!(s && s.links && typeof s.links === "object" && s.links.bad);
const candBad = new Set(store.get("cand-bad") || []), recBad = new Set(store.get("rec-bad") || []);
const BAD_I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(180 12 12)"><path d="M8 11v8.5H5V11zM8 11l3.5-6.5a2 2 0 0 1 2.5 2.3L13.5 10H18a2 2 0 0 1 2 2.4l-1.2 5.5a2 2 0 0 1-2 1.6H8"/></g></svg>';
const candList = () => cands.filter(c => !itemsOf(daily[c.day]).some(x => normT(x.title) === normT(c.title)));
const FLAG_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h11l-2.2 4L17 12H6" fill="currentColor"/></svg>';
const KEMO = { anime: "🌸", drama: "📺", movie: "🎬", manga: "💬", book: "📖", other: "✨" };
function swWrap(sk, sid, o, dot, bad, lab) {
  const R = bad ? "いまいちを外す" : lab || { f: "見た", c: "追いかける", q: "見た", r: "観たいに入れる" }[sk];   // 2026-12-12: いまいちの行は、右になぞってもいまいちを外すだけ（もう一度なぞると話数が進む。ユーザー決定）
  const dp = o.pid ? ` data-pic="${esc(o.pid)}"` : "";   // 2026-12-13: 絵を押すと拡大
  const img = o.img ? `<img class="mmimg"${dp} src="${esc(o.img)}" alt="" draggable="false" referrerpolicy="no-referrer">` : `<span class="mmimg nopic"${dp}>${o.emo || ""}</span>`;
  return `<div class="swr mm ${dot ? "new" : ""} ${bad ? "bad" : ""} ${o.open && !SELM ? "open" : ""} ${SEL.has(sk + "|" + sid) ? "on" : ""}" data-sk="${sk}" data-sid="${esc(sid)}"><div class="swu" aria-hidden="true"><span class="swa">${esc(R)}</span><span class="swb">${bad ? "いまいちを外す" : "いまいち"}</span></div>` +
    `<div class="swf"><button class="mmf" type="button" data-mt="${esc(o.key)}"><i class="selc" aria-hidden="true"></i><i class="sdot"></i>${bad ? `<i class="badm" aria-label="いまいち">${BAD_I}</i>` : ""}${img}<span class="mmtx"><span class="mt1"><b>${o.t1}</b><time>${o.right || ""}</time></span><span class="mt2"><span>${o.t2 || ""}</span>${o.flag ? `<i class="mflag">${esc(o.flag)}</i>` : ""}</span>${o.t3 ? `<span class="mt3">${o.t3}</span>` : ""}</span></button></div>` +
    (o.open && o.more && !SELM ? `<div class="mmx">${o.more}</div>` : "") + `</div>`;
}
function qRow(w, st, badges) {
  const bad = isBadW(w), vod = w.kind !== "book" && w.kind !== "manga" ? paidSvcs(w) : [], bd = badges && badges.get(w.id);
  const t2 = [KL[w.kind] || "その他", bd ? bd.replace(/<[^>]+>/g, "") : "", vod.length ? `${vod.join("・")}で見放題` : ""].filter(Boolean).map(esc).join(" ・ ");
  const t3 = esc(w.progress || (w.waitFor ? `待っているもの: ${w.waitFor}${w.dueDate ? `（${w.dueDate}）` : ""}` : "") || w.note || [w.creator, w.period, w.service].filter(Boolean).join(" ・ "));
  const due = dueBadge(w).replace(/<[^>]+>/g, "");
  return swWrap("q", w.id, { key: "q:" + w.id, pid: w.id, img: picOf(w) ? w.img : "", emo: KEMO[w.kind], t1: esc(w.title), right: w.avg != null ? "★" + w.avg.toFixed(1) : "", t2, t3, flag: due, open: openCard === w.id, more: openCard === w.id ? cardHtml(w, st, bd) : "" }, w.status === "queue" && canWork(w) && !bad, bad);
}
function boxCounts() {
  let fn = 0, fu = 0; DAYS.forEach(([k]) => itemsOf(daily[k]).forEach(s => { if (isBadItem(s)) return; fn++; const is = itemState(s); if (!(isSeen(k, s) && !isUnsure(s, is))) { const wk = s.workId && works.find(x => x.id === s.workId); if (!(wk && wk.status === "watched") && is !== "done") fu++; } }));
  const cl = candList().filter(c => !candBad.has(c.id)), q = works.filter(w => w.status === "queue" && !isBadW(w));
  return { follow: [fn, fu], cand: [cl.length, cl.filter(c => isFresh(c.day, c)).length], queue: [q.length, q.filter(canWork).length], rec: [recs.items.filter(x => !recBad.has(x.title)).length, 0] };
}
const HICON = { follow: "clock", cand: "spark", queue: "list", rec: "thumb" };
const micon = n => { try { return window.MATOME && MATOME.icon ? MATOME.icon(n, 26) : ""; } catch (e) { return ""; } };
function drawHome() {
  const el = $("#homeBox"); if (!el) return;
  if (BOX || view !== "queue") { el.innerHTML = ""; return; }
  if (!loaded) { el.innerHTML = loadingHtml(); return; }
  const c = boxCounts(), sub = { follow: "未視聴", cand: "新着", queue: "今すぐ見られる" };
  el.innerHTML = `<h1 class="apph1">作品鑑賞帳</h1><div class="hrows">${BOXES.map(b => `<a class="hrow" href="#box-${b}"><i>${micon(HICON[b])}</i><span>${BOXL[b]}</span>${c[b][1] ? `<b class="unb" aria-label="${sub[b]} ${c[b][1]}件">${c[b][1]}</b>` : ""}<em></em></a>`).join("")}</div>
    <div class="hrows"><a class="hrow" id="recLog" href="../hibi/?kind=${encodeURIComponent("映像,本")}"><i>${micon("cal")}</i><span>見た・読んだの記録</span><em>日々記録帳</em></a></div>`;
}
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("#recLog"); if (!a) return; e.preventDefault(); location.replace(a.getAttribute("href")); });   // アプリを移るときは、履歴に残さない
function drawBhead() {
  const el = $("#bhead"); if (!el) return;
  const ft = $("#bfoot");
  if (!BOX || view !== "queue") { el.hidden = true; el.innerHTML = ""; if (ft) ft.textContent = ""; return; }
  const c = boxCounts()[BOX], lst = F.qstatus || "queue";
  const lab = BOX === "queue" ? QST.find(x => x[0] === lst)[1] : BOXL[BOX];
  const n = BOX === "queue" ? works.filter(w => w.status === lst && ffWork(w) && fShow(canWork(w) && !isBadW(w), isBadW(w))).length : c[0];
  const srt = BOX === "queue" ? (QSORT.find(x => x[0] === (lst === "queue" ? F.qsort : F.qsort === "aff" ? "score" : F.qsort)) || QSORT[1])[1] : BOX === "follow" ? "見る順" : "";
  el.hidden = false;
  const un = { follow: "未視聴", cand: "新着", queue: "今すぐ見られる" }[BOX], u = BOX === "queue" && lst !== "queue" ? 0 : c[1];
  const sub = [`${n || 0}作品`, un && u ? `${un} ${u}` : "", srt].filter(Boolean).join(" ・ ");
  el.innerHTML = SELM ? `<div class="btt"><h2>${SEL.size}件選択</h2><small>${esc(lab)} ・ 行を押して選び、左下の「…」で動かします</small></div><button class="bpill bx" type="button" id="bsx" aria-label="選ぶのをやめる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`
    : `<a class="bback" href="#" aria-label="一覧の表へ戻る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></a><div class="btt"><h2>${esc(lab)}</h2><small>${esc(sub)}</small></div><button class="bpill" type="button" id="bsel">選択</button>`;
  el.classList.toggle("selhd", SELM); if (ft) ft.textContent = sub;   // 2026-12-13（本人の決定）: スマホでは件数は一覧の下に。「選択」は上の段の「…」の中（skNavItems）
  const bs = el.querySelector("#bsel"); if (bs) bs.onclick = () => selMode(true);
  const bx = el.querySelector("#bsx"); if (bx) bx.onclick = () => selMode(false);
}
function showBoxVis() {
  app.dataset.box = BOX; document.documentElement.classList.toggle("skhome", view === "queue" && !BOX);
  const hb = $("#homeBox"), dbx = $("#dailyBox"), qh = $("#qhead"), lb = $("#listBox");
  if (hb) hb.hidden = !!BOX; if (dbx) dbx.hidden = !(BOX === "follow" || BOX === "cand"); if (qh) qh.hidden = true; if (lb) lb.hidden = !(BOX === "queue" || BOX === "rec");
}
function setBox(b) { swapBox(b); history.replaceState(null, "", b ? "#box-" + b : location.pathname + location.search); showBoxVis(); firstDraw = true; drawDaily(); drawList(); scTo(0); }
window.addEventListener("mt:home", () => { if (location.hash && location.hash !== "#") location.hash = ""; });   // 上のアプリの並びで作品鑑賞帳をもう一度押すと、表に戻る
function drawRecList(box) {
  const items = recs.items.filter(x => fShow(false, recBad.has(x.title)) && (!FF.kinds.length || FF.kinds.includes(x.kind))), canGen = !recBusy && sampleState === "ready" && loaded;
  if (!recs.items.length && !recBusy && !recTried && sampleState === "ready" && loaded) { recTried = true; genRecs(); }
  box.innerHTML = `<div class="rechead"><span class="note">好みの傾向と高評価の作品から、AIが選んだ作品です。</span><button class="linkbtn" type="button" id="recMore2" ${canGen ? "" : "disabled"}>${recBusy ? "考え中…" : "別のおすすめ"}</button></div>` +
    (items.length ? `<div class="flist">${items.map(x => { const op = openRows.has("r:" + x.title); return swWrap("r", x.title, { key: "r:" + x.title, emo: KEMO[x.kind], t1: esc(x.title), t2: esc(KL[x.kind] || ""), t3: "右になぞると観たいに入ります", open: op, more: `<a class="ext" href="${esc(searchUrl(x.title, x.kind))}" target="_blank" rel="noopener noreferrer">ネットで検索</a>` }, false, recBad.has(x.title)); }).join("")}</div>`
      : `<p class="note">${recBusy ? "好みと高評価の作品から選んでいます…（最大1分ほどかかります）" : recs.items.length ? "フィルタに合う作品はありません。" : sampleState === "off" ? "AIを呼び出せないので、おすすめを出せません。" : "「別のおすすめ」を押すと出ます。"}</p>`) +
    (recMsg ? `<p class="${recMsg.endsWith("登録しました。") ? "ok" : "msg"}">${esc(recMsg)}</p>` : "");
  const m = box.querySelector("#recMore2"); if (m) m.onclick = () => genRecs();
}
function noteMsg(msg) {   // 「元に戻す」の無いお知らせ（同じ帯を使う）
  let el = document.getElementById("undoBar");
  if (!el) { el = document.createElement("div"); el.id = "undoBar"; el.className = "undo"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(msg)}</span>`; el.hidden = false; clearTimeout(undoT); undoT = setTimeout(() => { el.hidden = true; }, 3500);
}
const flipStore = (set, key, id) => { const on = !set.has(id); if (on) set.add(id); else set.delete(id); store.set(key, [...set]); return on; };
async function setBadItem(d, i, on) {
  const items = itemsOf(daily[d]).map(x => ({ ...x })), it = items[i]; if (!it || !db) return;
  const ln = { ...(it.links && typeof it.links === "object" ? it.links : {}) }; if (on) ln.bad = true; else delete ln.bad; it.links = ln;
  await saveDay(d, items);
}
async function followCand(id) {
  const c = cands.find(x => x.id === id); if (!c) return;
  const others = [...picked].filter(x => x !== id); others.forEach(x => picked.delete(x)); picked.add(id);
  try { await confirmPicks(c.day); noteMsg(`「${c.title}」を追いかけに入れました`); }
  catch { noteMsg("入れられませんでした。もう一度試してください"); }
  finally { others.forEach(x => { if (cands.some(y => y.id === x)) picked.add(x); }); savePicked(); }
}
async function swAct(sk, sid, dir) {
  if (!db) return;
  if (dir === "r") {   // いまいちの行を右になぞったら、まずいまいちを外す（左になぞったときと同じ）
    const bad = sk === "f" ? (() => { const [d, i] = sid.split(":"); return isBadItem(itemsOf(daily[d])[+i]); })() : sk === "c" ? candBad.has(sid) : sk === "q" ? isBadW(works.find(x => x.id === sid) || {}) : recBad.has(sid);
    if (bad) dir = "l";
  }
  if (sk === "f") {
    const [d, i0] = sid.split(":"), i = +i0, s = itemsOf(daily[d])[i]; if (!s) return;
    if (dir === "l") { const on = !isBadItem(s), p = setBadItem(d, i, on); showUndo(on ? `「${s.title}」をいまいちにしました` : "いまいちを外しました", async () => { await p.catch(() => {}); await setBadItem(d, i, !on); }); return p; }
    const lt = Number(s.latest) || 0;
    if (lt) { if (seenEpOf(s) >= lt) return noteMsg("最新話まで見ています"); return markNext(d, i); }
    const was = isSeen(d, s); await toggleSeen(d, i); if (!was) showUndo("見たにしました", () => toggleSeen(d, i));
    return;
  }
  if (sk === "c") {
    if (dir === "l") { const on = flipStore(candBad, "cand-bad", sid); drawDaily(); drawHome(); return showUndo(on ? "いまいちにしました" : "いまいちを外しました", () => { flipStore(candBad, "cand-bad", sid); drawDaily(); }); }
    return followCand(sid);
  }
  if (sk === "q") {
    const w = works.find(x => x.id === sid); if (!w) return;
    if (dir === "l") {
      const tags = (w.tags || []).slice(), on = !tags.includes(BAD_TAG), nt = on ? tags.concat(BAD_TAG) : tags.filter(t => t !== BAD_TAG);
      const p = db.doc("works/" + w.id).update({ tags: nt, updatedAt: now() });
      showUndo(on ? `「${w.title}」をいまいちにしました` : "いまいちを外しました", async () => { await p.catch(() => {}); await db.doc("works/" + w.id).update({ tags, updatedAt: now() }); }); return p;
    }
    const prev = { status: w.status, progress: w.progress || "", finishedAt: w.finishedAt || "", period: w.period || "" };
    const p = db.doc("works/" + w.id).update({ status: "watched", progress: "", finishedAt: now(), period: today().slice(0, 7), updatedAt: now() });
    showUndo(`「${w.title}」を見たにしました`, async () => { await p.catch(() => {}); await db.doc("works/" + w.id).update({ ...prev, updatedAt: now() }); }); return p;
  }
  if (sk === "r") {
    if (dir === "l") { const on = flipStore(recBad, "rec-bad", sid); drawList(); return showUndo(on ? "いまいちにしました" : "いまいちを外しました", () => { flipStore(recBad, "rec-bad", sid); drawList(); }); }
    const x = recs.items.find(y => y.title === sid); if (!x) return;
    if (!works.some(w => sameTitle(w.title, x.title))) await db.collection("works").add(newWork({ title: x.title, kind: x.kind, status: "queue", source: "おすすめ" }));
    recs.items = recs.items.filter(y => y.title !== x.title); saveRecs(); drawList(); noteMsg(`「${x.title}」を観たいに入れました`);
  }
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-mt]"); if (!b || Date.now() - swClickAt < 400) return;
  if (SELM) { const r = b.closest(".swr"), k = r.dataset.sk + "|" + r.dataset.sid; if (SEL.has(k)) SEL.delete(k); else SEL.add(k); r.classList.toggle("on", SEL.has(k)); drawBhead(); return; }
  const key = b.dataset.mt, top0 = b.getBoundingClientRect().top, find = () => Array.from(document.querySelectorAll("[data-mt]")).find(x => x.dataset.mt === key);
  if (key.startsWith("q:")) { const id = key.slice(2); openCard = openCard === id ? null : id; formDirty = false; drawList(); }
  else { if (openRows.has(key)) openRows.delete(key); else openRows.add(key); userScrolled = true; if (key.startsWith("r:")) drawList(); else drawDaily(); }
  keepPos(find, top0);
});
// 行を左右になぞる（さんぽっどキャストと同じ）。大きくなぞって離すと、その動きをする。途中で戻すと何もしない
let SWG = null, swClickAt = 0;
const swPaint = (r, x) => { const f = r.querySelector(".swf"); if (f) f.style.transform = x ? `translateX(${x}px)` : ""; r.classList.toggle("gr", x > 0); r.classList.toggle("gl", x < 0); r.classList.toggle("full", Math.abs(x) > Math.min(110, r.offsetWidth * .3)); };
document.addEventListener("pointerdown", e => {
  const r = e.target.closest && e.target.closest(".swr"); if (!r || SWG || SELM || (e.pointerType === "mouse" && e.button)) return;
  if (e.target.closest("input, textarea, select, .mmx")) return;
  SWG = { r, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, on: false };
}, true);
document.addEventListener("pointermove", e => {
  const g = SWG; if (!g || e.pointerId !== g.id) return; let dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
  if (!g.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { SWG = null; return; }
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    g.on = true; g.x0 = e.clientX; dx = 0; g.r.classList.remove("bk"); try { g.r.setPointerCapture(e.pointerId); } catch (z) {}
  }
  g.x = dx; swPaint(g.r, dx);
}, true);
const swEnd = (e, cancel) => {
  const g = SWG; if (!g || e.pointerId !== g.id) return; SWG = null; if (!g.on) return; swClickAt = Date.now();
  const go = !cancel && Math.abs(g.x) > Math.min(110, g.r.offsetWidth * .3), dir = g.x > 0 ? "r" : "l";
  g.r.classList.add("bk"); swPaint(g.r, 0); g.r.classList.add(dir === "r" ? "gr" : "gl"); setTimeout(() => { if (g.r.isConnected) g.r.classList.remove("bk", "gr", "gl", "full"); }, 280);
  if (go) setTimeout(() => { swAct(g.r.dataset.sk, g.r.dataset.sid, dir).catch(() => noteMsg("保存できませんでした。もう一度試してください")); }, 180);
};
document.addEventListener("pointerup", e => swEnd(e, false), true);
document.addEventListener("pointercancel", e => swEnd(e, true), true);
document.addEventListener("click", e => { if (Date.now() - swClickAt < 400 && e.target.closest && e.target.closest(".swr")) { e.preventDefault(); e.stopPropagation(); } }, true);


// ===== 2026-12-12: 「選択」（メールと同じ。ユーザー決定）。行を押して選び、左下の「…」で、まとめて見た・いまいちなどにする =====
function selOff() { SELM = false; SEL.clear(); document.documentElement.classList.remove("selm"); const m = document.getElementById("selMenu"); if (m) m.remove(); }
function selMode(on) { if (on) { SELM = true; SEL.clear(); document.documentElement.classList.add("selm"); } else selOff(); drawDaily(); drawList(); drawBar(); }
const SELACT = {
  follow: [["seen", "最新まで見たにする"], ["bad", "いまいちにする"], ["unbad", "いまいちを外す"]],
  cand: [["follow", "追いかけに入れる"], ["bad", "いまいちにする"], ["unbad", "いまいちを外す"]],
  queue: [["watched", "見たにする"], ["bad", "いまいちにする"], ["unbad", "いまいちを外す"]],
  rec: [["add", "観たいに入れる"], ["bad", "いまいちにする"], ["unbad", "いまいちを外す"]]
};
function openSelMenu() {
  let m = document.getElementById("selMenu"); if (m) { m.remove(); return; }
  m = document.createElement("div"); m.id = "selMenu";
  const n = SEL.size, acts = SELACT[BOX] || [];
  m.innerHTML = `<div class="smbk"></div><div class="smp" role="menu"><p>${n ? `${n}件の作品` : "まだ選んでいません。行を押して選んでください。"}</p>${n ? acts.map(([k, l]) => `<button type="button" role="menuitem" data-sa="${k}" class="${k === "bad" ? "red" : ""}">${l}</button>`).join("") : ""}</div>`;
  document.body.appendChild(m);
  m.onclick = e => { const b = e.target.closest("[data-sa]"); m.remove(); if (b) runSel(b.dataset.sa); };
}
async function runSel(act) {
  const keys = [...SEL].map(k => k.split("|")), n = keys.length, lab = ((SELACT[BOX] || []).find(x => x[0] === act) || [])[1] || "";
  selMode(false); if (!n || !db) return;
  noteMsg(`${n}件を処理しています…`);
  try {
    for (const [sk, sid] of keys) {
      if (sk === "f") {
        const [d, i0] = sid.split(":"), i = +i0, s0 = itemsOf(daily[d])[i]; if (!s0) continue;
        if (act === "bad" || act === "unbad") { if (isBadItem(s0) !== (act === "bad")) await setBadItem(d, i, act === "bad"); }
        else if (act === "seen") { const lt = Number(s0.latest) || 0; if (lt) { if (seenEpOf(s0) < lt) await setSeenEp(d, i, lt); } else if (!isSeen(d, s0)) await toggleSeen(d, i); }
      } else if (sk === "c") {
        if (act === "follow") await followCand(sid);
        else if (candBad.has(sid) !== (act === "bad")) flipStore(candBad, "cand-bad", sid);
      } else if (sk === "q") {
        const w = works.find(x => x.id === sid); if (!w) continue;
        if (act === "watched") { if (w.status !== "watched") await db.doc("works/" + w.id).update({ status: "watched", progress: "", finishedAt: now(), period: today().slice(0, 7), updatedAt: now() }); }
        else { const tags = (w.tags || []).slice(), has = tags.includes(BAD_TAG); if (has !== (act === "bad")) await db.doc("works/" + w.id).update({ tags: act === "bad" ? tags.concat(BAD_TAG) : tags.filter(t => t !== BAD_TAG), updatedAt: now() }); }
      } else if (sk === "r") {
        if (act === "add") { const x = recs.items.find(y => y.title === sid); if (!x) continue; if (!works.some(w => sameTitle(w.title, x.title))) await db.collection("works").add(newWork({ title: x.title, kind: x.kind, status: "queue", source: "おすすめ" })); recs.items = recs.items.filter(y => y.title !== x.title); saveRecs(); }
        else if (recBad.has(sid) !== (act === "bad")) flipStore(recBad, "rec-bad", sid);
      }
    }
    noteMsg(`${n}件を${{ seen: "最新まで見たに", bad: "いまいちに", unbad: "いまいちから外", follow: "追いかけに入れ", watched: "見たに", add: "観たいに入れ" }[act] || lab}しました`);
  } catch (e) { noteMsg("途中で保存できませんでした。もう一度試してください"); }
  drawDaily(); drawList();
}

window.skNavItems = () => BOX && view === "queue" && !SELM ? [["選択", () => selMode(true)]] : null;
parseHash(); renderView();
}

clientMain();
