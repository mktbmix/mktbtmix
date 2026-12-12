#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put Hamdi's new print-page title at the top of print.html.

The words are his own, verbatim. Between «ارفع ملفاتك» and «اعرف سعرك» sits a
drawn arrow pointing down (inline SVG in the page's green), not an emoji.
Only the <h1> changes; the sections, settings, print chain and counter are
untouched. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

ARROW = ('<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" '
         'style="vertical-align:-4px;margin:0 2px;color:#16a34a" fill="none" '
         'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" '
         'stroke-linejoin="round"><path d="M12 3v13"/><path d="M6 11l6 6 6-6"/></svg>')

NEW = '🖨️ ارفع ملفاتك ' + ARROW + ' اعرف سعرك 🔚 ابعت لواتس المكتبة'

H1 = re.compile(r'<h1>.*?</h1>', re.S)


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src
    if '<h1>' not in src:
        sys.exit('print.html: no <h1> found')
    src = H1.sub('<h1>' + NEW + '</h1>', src, count=1)
    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: new page title with drawn arrow')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
