# -*- coding: utf-8 -*-
"""Remove the truncated first copy of the page so print.html renders once.

The file starts with a partial document (head, the whole body markup, then a
script that is cut off mid-way at "var SHOP_WA = ..."). Because that script
never closes, the browser swallows the second document's head as script text
and then parses the second copy's markup into the body, so the whole page
appears twice. This keeps the DOCTYPE and the complete second document.

Idempotent: exits without writing when only one document is left.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'


def main():
    src = open(SRC, encoding='utf-8').read()
    lines = src.split('\n')
    starts = [i for i, l in enumerate(lines) if l.startswith('<html lang="ar"')]
    if len(starts) == 1:
        print('already single document, nothing to do')
        return 0
    assert len(starts) == 2, 'expected 2 document starts, found %d' % len(starts)
    assert lines[0].startswith('<!DOCTYPE'), 'no doctype on line 1'
    cut = starts[1]
    assert 'SHOP_WA' in lines[cut - 2], 'unexpected boundary before the second document: %r' % lines[cut - 2][:60]
    out = '\n'.join([lines[0]] + lines[cut:])
    body = out.split('\n')
    assert sum(1 for l in body if l.startswith('<html')) == 1, 'still two documents'
    assert out.count('</html>') == 1, 'unexpected </html> count'
    assert 'var SHOP_WA' in out and 'function setProgress' in out and 'function swapGroup' in out
    open(TARGET, 'w', encoding='utf-8').write(out)
    print('wrote %s (%d bytes, was %d): one document' % (TARGET, len(out.encode('utf-8')), len(src.encode('utf-8'))))
    return 0


sys.exit(main())
