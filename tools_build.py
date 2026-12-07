#!/usr/bin/env python3
"""本番の6アプリの画面（~/Projects/<repo>）を、まとめアプリのフォルダに取り込む。
画面のコードは変えない。変えるのは2か所だけ：<head> の直後に shim.js を読む1行を足す／manifest を共通のものに向ける。
使い方: python3 tools_build.py [アプリ名 ...]   （名前を省くと6つ全部）"""
import os, re, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE)
APPS = {'hibi': 'hibi', 'squat': 'squat-news', 'shiori': 'shiori', 'sakuhin': 'sakuhin', 'kakeibo': 'kakeibo', 'kondate': 'kondate'}
SKIP = {'sw.js', 'manifest.json', 'dev.html', 'README.md', '.nojekyll'}
for app in (sys.argv[1:] or APPS):
    src = os.path.join(SRC, APPS[app]); dst = os.path.join(HERE, app)
    shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
    for f in sorted(os.listdir(src)):
        p = os.path.join(src, f)
        if f.startswith('.') or f in SKIP or not os.path.isfile(p): continue
        shutil.copy2(p, os.path.join(dst, f))
    ip = os.path.join(dst, 'index.html'); s = open(ip, encoding='utf-8').read()
    s, n1 = re.subn(r'(<head[^>]*>)', lambda m: m.group(1) + '<script src="../shim.js" data-app="%s"></script>' % app, s, count=1)
    s, n2 = re.subn(r'href="manifest\.json"', 'href="../manifest.json"', s, count=1)
    assert n1 == 1 and n2 == 1, (app, n1, n2)
    open(ip, 'w', encoding='utf-8').write(s)
    print(app, 'ok', sorted(os.listdir(dst)))
