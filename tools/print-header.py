#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put Hamdi's new print-page title at the top of print.html.

The wording is his own, verbatim. Only the <h1> changes; the page's sections,
settings, print chain and counter are untouched. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW = '🖨️ ارفع ملفاتك ⬅️اعرف سعرك 🔚 ابعت لواتس المكتبة'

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
        print('print.html: new page title')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
