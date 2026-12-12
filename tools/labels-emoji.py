#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: his exact section-2 labels with emoji.

ألوان 🎨 / أبيض وأسود ⚫⚪ / وش فقط 📋 / وش وضهر ↩️📄 /
بطول الصفحة كاملة 🧾 / متعدد 🔢 / حجم كراسة 📖
Applied to the shared controls in section 2 and to each file card, which uses the
same words. Buttons keep one line each: no wrap, slightly smaller type.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

BULK = [
    ('data-bact="sizing"><button type="button" data-val="fit">بطول الصفحة كامله</button>',
     'data-bact="sizing"><button type="button" data-val="fit">بطول الصفحة كاملة 🧾</button>'),
    ('data-val="multiple">متعدد</button>', 'data-val="multiple">متعدد 🔢</button>'),
    ('data-val="booklet">كتيب</button>', 'data-val="booklet">حجم كراسة 📖</button>'),
    ('data-bact="duplex"><button type="button" data-val="simplex">وجه واحد</button>',
     'data-bact="duplex"><button type="button" data-val="simplex">وش فقط 📋</button>'),
    ('data-val="duplex">وجه وظهر</button>', 'data-val="duplex">وش وضهر ↩️📄</button>'),
    ('data-bact="colour"><button type="button" data-val="color">ألوان</button>',
     'data-bact="colour"><button type="button" data-val="color">ألوان 🎨</button>'),
    ('data-val="bw">أبيض وأسود</button>', 'data-val="bw">أبيض وأسود ⚫⚪</button>'),
]

CARDS = [
    ("[['fit','بطول الصفحة كامله'],['multiple','متعدد'],['booklet','كتيب']]",
     "[['fit','بطول الصفحة كاملة 🧾'],['multiple','متعدد 🔢'],['booklet','حجم كراسة 📖']]"),
    ("[['simplex','وجه واحد'],['duplex','وجه وظهر']]",
     "[['simplex','وش فقط 📋'],['duplex','وش وضهر ↩️📄']]"),
    ("[['color','ألوان'],['bw','أبيض وأسود']]",
     "[['color','ألوان 🎨'],['bw','أبيض وأسود ⚫⚪']]"),
]

CSS = ('<style id="labelemoji">'
       '#bulkSet .seg button,#fileList .seg button{white-space:nowrap;font-size:10.5px;padding:4px 6px;}'
       '#bulkSet .seg,#fileList .seg{overflow-x:auto;-webkit-overflow-scrolling:touch;}'
       '</style>\n')


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if 'labelemoji' in src:
        print('print.html: emoji labels already applied')
        return
    changed = 0
    for a, b in BULK + CARDS:
        if src.count(a) != 1:
            sys.exit('print.html: label block not found: ' + a[:50])
        src = src.replace(a, b, 1)
        changed += 1
    src = src.replace('</body>', CSS + '</body>', 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: %d label groups updated with his emoji' % changed)


if __name__ == '__main__':
    main()
