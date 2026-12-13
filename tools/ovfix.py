# -*- coding: utf-8 -*-
"""Item 5: at phone widths drop the «تحجيم الصفحة» row label and give the
pages-per-sheet control its normal size back. Idempotent.
"""
import os, re, sys

TARGET = 'print.html'
SRC = 'print.html'

NEW_CSS = """<style id="szrowcss">
/* «عدد الصفحات في الورقة» جوه سطر «تحجيم الصفحة» */
.fr.szrow{margin-top:0;}
.fr.szrow .sznup{margin-top:0;display:flex;align-items:center;gap:6px;flex:0 1 auto;min-width:0;}
.fr.szrow .sznup .fl-inline{margin-inline-end:0;font-size:11.5px;white-space:nowrap;}
.fr.szrow .sznup select{flex:0 1 auto;max-width:150px;min-width:0;height:30px;padding:0 10px;font-size:11.5px;}
.fld.sznup[hidden]{display:none!important;}
@media(max-width:520px){
  /* على الموبايل: عنوان السطر بيتشال، والحجم يرجع طبيعي */
  .fr.szrow{display:flex;flex-wrap:wrap;gap:4px 8px;}
  .fr.szrow > .fl{display:none;}
  .fr.szrow .sznup{order:1;flex:1 1 auto;justify-content:flex-start;gap:6px;}
  .fr.szrow .sznup .fl-inline{font-size:11.5px;}
  .fr.szrow .sznup select{font-size:11.5px;height:29px;max-width:150px;padding:0 10px;}
  .fr.szrow .seg{order:2;flex:1 1 100%;}
}
</style>
"""


def main():
    src = open(SRC, encoding='utf-8').read()
    if '.fr.szrow > .fl{display:none;}' in src:
        print('already patched, nothing to do')
        return 0
    pat = re.compile(r'<style id="szrowcss">.*?</style>\n', re.S)
    hits = pat.findall(src)
    assert len(hits) == 1, 'szrowcss block: %d' % len(hits)
    src = pat.sub(lambda m: NEW_CSS, src, count=1)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): label hidden on phones, normal sizes' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
