#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: the drop-zone hint in Hamdi's own words.

«اسحب جميع ملفاتك هنا أو اضغط للاختيار - PDF او صور jpeg، jpg و png»
The bold on «اضغط للاختيار» stays; only the words change. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD = 'اسحب ملفات PDF هنا أو <b>اضغط للاختيار</b> — تقدر تختار كذا ملف مرة واحدة'
NEW = 'اسحب جميع ملفاتك هنا أو <b>اضغط للاختيار</b> - PDF او صور jpeg، jpg و png'


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if OLD not in src:
        if NEW in src:
            print('print.html: drop hint already updated')
            return
        sys.exit('print.html: drop hint not found')
    src = src.replace(OLD, NEW, 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: drop hint in his words')


if __name__ == '__main__':
    main()
