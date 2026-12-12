#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: point the section-2 hint at section 3 by its current name.

The hint used to say «من جوه كارته في «ثالثا»», but the headings lost their
أولا/ثانيا/ثالثا words and section 3 is now «طباعة كل ملف بشكل مختلف». Same
wording otherwise. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD = 'من جوه كارته في «ثالثا».'
NEW = 'من جوه كارته في «طباعة كل ملف بشكل مختلف».'


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if OLD not in src:
        if NEW in src:
            print('print.html: hint already points at section 3')
            return
        sys.exit('print.html: section-2 hint not found')
    src = src.replace(OLD, NEW, 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: section-2 hint now names section 3')


if __name__ == '__main__':
    main()
