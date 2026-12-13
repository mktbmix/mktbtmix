#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""News page: the programming model-papers item, as the last entry.

Approved by Hamdi. Added as the last card, above «العودة للرئيسية», in the same
style as the existing items, with «ديسمبر 2026» and no day (the ministry page and
its own link disagree on the date). Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'news.html')

ITEM = """
    <div class="item">
      <h2> 🆕          لأول مرة، وزارة التربية والتعليم تتيح نماذج استرشادية لمادة البرمجة لطلاب الصف الأول الثانوي       </h2>
    <br>
    النماذج تنزل حصريًا على قناة مدرستنا 3 لتدريب الطلاب على أساليب الحل في امتحانات ديسمبر 2026 — البث قبل 10 دقائق من رأس كل ساعة يوميًا على تردد 12206 V
    <br>
     <a class="link" href="https://moe.gov.eg/ar/what-s-on/news/dec10-2026-1/" target="_blank">
     🔹 رابط الخبر على موقع الوزارة: </a>
       </div>
"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if 'نماذج استرشادية' in src:
        print('news.html: item already present')
        return
    m = re.search(r'\s*</div>\s*</div>\s*<a class="back"', src)
    if not m:
        sys.exit('news.html: anchor above the back link not found')
    src = src[:m.start()] + ITEM + src[m.start():]
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('news.html: programming item added as the last entry')


if __name__ == '__main__':
    main()
