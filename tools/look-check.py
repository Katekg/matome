#!/usr/bin/env python3
# 全アプリ共通の「見た目と動きの決まり」を、コードから点検する（2026-12-13 本人の希望）。
# 決まりそのものは、メモ「アプリを作るときの決まり.md」の「見た目と動きの点検表」。
# 使い方：python3 tools/look-check.py   （問題がなければ「問題なし」、あれば一覧を出して終わりの値 1）
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APPS = ['shiori', 'kondate', 'kakeibo', 'hibi', 'sakuhin', 'squat', 'shomo', 'sanpo']
out = []

def files():
    for d in APPS:
        p = os.path.join(ROOT, d)
        for f in sorted(os.listdir(p)):
            if f.endswith(('.html', '.js')):
                yield os.path.join(d, f)
    for f in ('index.html', 'shim.js'):
        yield f

def code_lines(path):
    for n, line in enumerate(open(os.path.join(ROOT, path), encoding='utf-8', errors='ignore'), 1):
        s = line.strip()
        if s.startswith(('//', '/*', '*', '<!--')):
            continue
        yield n, re.sub(r'(?<![:"\'])//.*$', '', line)

shim = open(os.path.join(ROOT, 'shim.js'), encoding='utf-8').read()

# 1. 絵文字は使わず線の絵にする。shim.js の EMOJI の表に無い絵文字が、コードに残っていないか（人の顔も含む・2026-12-13 本人の決定）
i = shim.index('var EMOJI = {'); j = shim.index('};', i)
mapped = {m.replace('️', '') for m in re.findall(r"'([^']+)':", shim[i:j])}
PIC = re.compile('[\U0001F300-\U0001FAFF☀-⛿⌚⌛⏩-⏺✅❌❗❤⭐⭕]')
KEEP = set('★☆♪♡♥☰') | {chr(c) for c in range(0x1F3FB, 0x1F400)}
seen = {}
for f in files():
    if f == 'shim.js':
        continue
    for n, line in code_lines(f):
        for m in PIC.finditer(line):
            ch = m.group()
            if ch in mapped or ch in KEEP or line[m.start():m.end() + 1] in mapped:   # 顔＋肌の色（🧑🏻 など）は2文字で1つ
                continue
            seen.setdefault(ch, []).append(f + ':' + str(n))
for ch, where in seen.items():
    out.append('絵文字のまま出る：%s（%s）→ shim.js の ICONS に線の絵、EMOJI に対応を足す' % (ch, '、'.join(where[:3]) + ('…' if len(where) > 3 else '')))

# 2. 下から出る画面：上の真ん中の横線（.mtShG）と、左上の×・下へなぞって閉じる仕組み
for key, what in [('mtShG', '下から出る画面の上の真ん中の横線'), ('function sheetSwipe', '下へなぞって閉じる仕組み'), ('mtShX', '下から出る画面の左上の×')]:
    if key not in shim:
        out.append('shim.js に「%s」が無い' % what)

# 3. 上下のボタンの高さ 52px と、下の位置の式 max(8px, ホームバー − 16px)
if "BH = '52px'" not in shim:
    out.append('shim.js の下のボタンの高さ（BH）が 52px ではない')
if "BQ = 'max(8px,calc(env(safe-area-inset-bottom,0px) - 16px))'" not in shim:
    out.append('shim.js の下のボタンの位置（BQ）が max(8px, ホームバー − 16px) ではない')

# 理由があって、位置や大きさを動かしてよい所（2026-12-13 点検で確かめた）
OK_TRANS = [
    '.cprog i {',        # 献立：細い進み具合の棒。小さいので軽い
    '.bar i, .mbar i {', # 家計・消耗品：細い棒グラフ。小さいので軽い
    '.pb i{',            # スクワット：細い進み具合の棒
    '#skb i {',          # 作品鑑賞帳：右はしの細いスクロールの印
    '.ml.out{',          # さんぽ：消した行を縮めて消す（1回だけ）
    '.sheet-body.ms {',  # 献立：食事の画面（地図の形）が大きくなる動き。献立の担当の作り
]

# 4. 動きを軽く：なぞる・ホイールの受け手は passive を書く（書かないと、指の動きのたびに画面が待たされることがある）。
#    位置や大きさ（top/left/height/width/margin）を transition で動かさず、transform／opacity で動かす
for f in files():
    t = open(os.path.join(ROOT, f), encoding='utf-8', errors='ignore').read()
    for m in re.finditer(r"addEventListener\(\s*['\"](touchstart|touchmove|wheel)['\"]", t):
        seg = t[m.end(): m.end() + 3000]   # 受け手の中に別の addEventListener があっても、終わりの { passive } まで見る
        if 'passive' not in seg:
            out.append('なぞる・ホイールの受け手に passive の書き方が無い：%s:%d' % (f, t.count('\n', 0, m.start()) + 1))
    for n, line in code_lines(f):
        if any(k in line for k in OK_TRANS):
            continue
        if re.search(r'transition\s*:\s*(top|left|height|width|margin)[\s,]', line):
            out.append('位置や大きさを transition で動かしている（transform にすると軽い）：%s:%d' % (f, n))

if out:
    print('点検で見つかったこと（%d件）' % len(out))
    for x in out:
        print('・' + x)
    sys.exit(1)
print('問題なし')
