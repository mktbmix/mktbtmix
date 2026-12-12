#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: the build stamp is the last line of the page, in normal flow.

Hamdi does not want it pinned to the corner; it belongs at the very end, below
everything, still small and quiet. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW_CSS = ("#buildstamp{display:block;margin:18px auto 6px;padding:0 12px;text-align:center;"
           "font-size:10px;line-height:1.5;color:#94a3b8;opacity:.6;letter-spacing:.2px;}")


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if NEW_CSS in src:
        print('print.html: stamp already in normal flow')
        return
    m = re.search(r'#buildstamp\{[^}]*\}', src)
    if not m:
        sys.exit('print.html: buildstamp style not found')
    src = src[:m.start()] + NEW_CSS + src[m.end():]
    # keep it as the last thing before </body>
    m2 = re.search(r'<div id="buildstamp">.*?</div>\n', src, flags=re.S)
    if m2:
        block = m2.group(0)
        src = src[:m2.start()] + src[m2.end():]
        src = src.replace('</body>', block + '</body>', 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: stamp is the last line of the page')


if __name__ == '__main__':
    main()
