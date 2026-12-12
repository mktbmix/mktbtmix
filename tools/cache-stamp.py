#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: never let a phone run an old cached copy again.

Adds no-store cache headers to the head and a small build stamp at the bottom of
the page, so a stale copy is obvious at a glance and Hamdi can read the stamp
out when something looks wrong. Idempotent: the old stamp block is replaced."""

import io, os, re, sys
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

META = ('<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">\n'
        '<meta http-equiv="Pragma" content="no-cache">\n'
        '<meta http-equiv="Expires" content="0">\n')

CSS = ('<style id="buildstamp">'
       '#buildstamp{max-width:720px;margin:14px auto 4px;text-align:center;font-size:11.5px;'
       'color:#94a3b8;letter-spacing:.2px;}'
       '#buildstamp b{color:#cbd5e1;font-weight:700;}'
       '</style>\n')

def stamp_text():
    cairo = timezone(timedelta(hours=2))
    return datetime.now(cairo).strftime('%Y-%m-%d %H:%M')


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()

    # drop an earlier run
    src = re.sub(r'<meta http-equiv="Cache-Control"[^>]*>\n', '', src)
    src = re.sub(r'<meta http-equiv="Pragma"[^>]*>\n', '', src)
    src = re.sub(r'<meta http-equiv="Expires"[^>]*>\n', '', src)
    src = re.sub(r'<style id="buildstamp">.*?</style>\n', '', src, flags=re.S)
    src = re.sub(r'<div id="buildstamp">.*?</div>\n', '', src, flags=re.S)

    if '<meta charset="UTF-8">' not in src:
        sys.exit('print.html: charset meta not found')
    src = src.replace('<meta charset="UTF-8">\n', '<meta charset="UTF-8">\n' + META, 1)

    block = (CSS + '<div id="buildstamp">نسخة الصفحة: <b>' + stamp_text() + '</b></div>\n')
    if '</body>' not in src:
        sys.exit('print.html: </body> not found')
    src = src.replace('</body>', block + '</body>', 1)

    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: no-store headers and build stamp ' + stamp_text())


if __name__ == '__main__':
    main()
