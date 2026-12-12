#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: the build stamp sits on the last row, beside the admin box.

He wants it on the last line of the page next to the «شراء» box, same quiet size.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW_CSS = ("#buildstamp{display:inline-block;margin:0 10px 0 0;padding:0;font-size:10px;"
           "line-height:1.6;color:#94a3b8;opacity:.65;letter-spacing:.2px;white-space:nowrap;}")


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()

    m = re.search(r'#buildstamp\{[^}]*\}', src)
    if not m:
        sys.exit('print.html: buildstamp style not found')
    src = src[:m.start()] + NEW_CSS + src[m.end():]

    m2 = re.search(r'<div id="buildstamp">.*?</div>\n?', src, flags=re.S)
    if not m2:
        sys.exit('print.html: buildstamp element not found')
    block = m2.group(0).rstrip('\n')
    src = src[:m2.start()] + src[m2.end():]

    gate = re.search(r'<div class="pgate">(.*?)</div>', src, flags=re.S)
    if not gate:
        sys.exit('print.html: admin box not found')
    if 'id="buildstamp"' in gate.group(1):
        print('print.html: stamp already beside the admin box')
        return
    inner = gate.group(1).rstrip()
    src = src[:gate.start(1)] + inner + '\n  ' + block + '\n' + src[gate.end(1):]

    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: stamp on the last row, beside the admin box')


if __name__ == '__main__':
    main()
