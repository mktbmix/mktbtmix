#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: restore the segment layout under the emoji labels.

The nowrap/overflow rules squeezed each segment to a few pixels. This keeps the
labels, drops those rules, and only lowers the type a little so the words fit.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW = ('<style id="labelemoji">'
       '#bulkSet .seg button,#fileList .seg button{font-size:10px;padding:4px 4px;line-height:1.35;}'
       '</style>')


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    m = re.search(r'<style id="labelemoji">.*?</style>', src, flags=re.S)
    if not m:
        sys.exit('print.html: labelemoji style not found')
    if m.group(0) == NEW:
        print('print.html: segment layout already restored')
        return
    src = src[:m.start()] + NEW + src[m.end():]
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: segments back to normal flow')
