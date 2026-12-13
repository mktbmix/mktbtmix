import re, os, sys

TARGET = 'print.html'
SRC = 'print.html'

EDITS = [
    # 1) render-time normalisation: متعدد no longer forces landscape
    ("orient: (c.sizing === 'booklet' || c.sizing === 'multiple') ? 'landscape' : ((c.orient === 'portrait') ? 'portrait' : 'landscape'),",
     "orient: (c.sizing === 'booklet') ? 'landscape' : ((c.orient === 'portrait') ? 'portrait' : 'landscape'),"),
    # 2) per-file card: orientation stays unlocked in متعدد
    ("var lockCard = booklet || (c.sizing === 'multiple');",
     "var lockCard = booklet;"),
    ("seg.title = booklet ? 'الكتيب بيتطبع أفقي إجباري' : (lockCard ? 'المتعدد بيتطبع أفقي إجباري' : '');",
     "seg.title = booklet ? 'الكتيب بيتطبع أفقي إجباري' : '';"),
    # 3) section 2: same, both the shown value and the lock
    ("if (key === 'orient' && (bulkCommon('sizing') === 'booklet' || bulkCommon('sizing') === 'multiple')) cur = 'landscape';",
     "if (key === 'orient' && bulkCommon('sizing') === 'booklet') cur = 'landscape';"),
    ("var lockO = (bulkCommon('sizing') === 'booklet' || bulkCommon('sizing') === 'multiple');",
     "var lockO = (bulkCommon('sizing') === 'booklet');"),
    ("if (lockO) seg.title = (bulkCommon('sizing') === 'booklet') ? 'الكتيب بيتطبع أفقي إجباري' : 'المتعدد بيتطبع أفقي إجباري';",
     "if (lockO) seg.title = 'الكتيب بيتطبع أفقي إجباري';"),
]


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'var lockCard = booklet;' in src and "if (lockO) seg.title = 'الكتيب بيتطبع أفقي إجباري';" in src:
        print('already patched, nothing to do')
        return 0
    for old, new in EDITS:
        n = src.count(old)
        assert n == 2, 'expected 2 copies of %r, found %d' % (old[:50], n)
        src = src.replace(old, new)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): orientation unlocked in متعدد, still starts landscape' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
