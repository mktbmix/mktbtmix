#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: fix the section-2 segment width after the emoji labels.

The overflow-x rule collapsed the segments to a few pixels wide. Buttons keep one
line each and a slightly smaller type, and the segment wraps instead of scrolling.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW = ('<style id="labelemoji">'
       '#bulkSet .seg button,#fileList .seg button{white-space:nowrap;font-size:10.5px;padding:4px 5px;}'
       '#bulkSet .seg,#fileList .seg{flex-wrap:wrap;}'
       '</style>')


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    m = re.search(r'<style id="labelemoji">.*?</style>', src, flags=re.S)
    if not m:
        sys.exit('print.html: labelemoji style not found')
    if m.group(0) == NEW:
        print('print.html: segment width already fixed')
        return
    src = src[:m.start()] + NEW + src[m.end():]
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: segments wrap, no scrolling')
