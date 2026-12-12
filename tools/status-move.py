#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: the status line belongs with the upload, not with sending.

Hamdi pointed at the light strip under the download and WhatsApp buttons and said
it belongs with the file upload. The status line, its progress bar and the
failed-files list move from section 5 into section 1, just under the drop zone,
inside the files card. Same ids, same behaviour, only relocated. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

BLOCK = ('<div class="status" id="status"></div>\n'
         '<div class="bar" id="bar"><i></i></div>\n'
         '<div class="fails" id="fails"></div>\n')


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    m = re.search(r'\n?' + re.escape(BLOCK.rstrip('\n')) + r'\n', src)
    if not m:
        if 'id="status"' in src:
            print('print.html: status already moved')
            return
        sys.exit('print.html: status block not found')
    src = src[:m.start()] + '\n' + src[m.end():]

    anchor = '<input type="file" id="fileInput" accept="application/pdf,.pdf,image/*" multiple hidden>'
    if src.count(anchor) != 1:
        sys.exit('print.html: file input anchor not found')
    moved = ('<input type="file" id="fileInput" accept="application/pdf,.pdf,image/*" multiple hidden>\n'
             '    ' + BLOCK.replace('\n', '\n    ').rstrip() + '\n')
    src = src.replace(anchor + '\n', moved, 1)

    css = '<style id="statusmove">#status,#bar,#fails{pointer-events:none;}</style>\n'
    if 'id="statusmove"' not in src:
        src = src.replace('</body>', css + '</body>', 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: status line moved under the drop zone')
    else:
        print('print.html: nothing changed')


if __name__ == '__main__':
    main()
