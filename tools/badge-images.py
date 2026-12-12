#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: the loaded badge counts images inside a single image file.

When the upload is a group of images and nothing else, they become one PDF, and
the badge should say so in his words: «تم تحميل ملف واحد (3 صورة)» with the real
count inside the brackets. Mixed batches and PDF-only batches keep the current
wording. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_REC = """  var rec = { id: ++state.seq, name:('عدد ' + files.length + ' صورة'), pages:0, pdf:null, error:null, cfg:newCfg() };"""
NEW_REC = """  var rec = { id: ++state.seq, name:('عدد ' + files.length + ' صورة'), imgCount:files.length, pages:0, pdf:null, error:null, cfg:newCfg() };"""

OLD_BADGE = """      var ok = state.files.filter(function(f){ return !f.error; }).length;
      var bad = total - ok;
      var t = ok ? ('تم تحميل ' + arPl(ok, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')) : 'مفيش ملف اتقرأ';"""
NEW_BADGE = """      var okList = state.files.filter(function(f){ return !f.error; });
      var ok = okList.length;
      var bad = total - ok;
      var t;
      if (ok === 1 && okList[0].imgCount > 1){
        t = 'تم تحميل ملف واحد (' + okList[0].imgCount + ' صورة)';
      } else {
        t = ok ? ('تم تحميل ' + arPl(ok, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')) : 'مفيش ملف اتقرأ';
      }"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if 'imgCount' in src:
        print('print.html: image count in the badge already applied')
        return
    for old in (OLD_REC, OLD_BADGE):
        if src.count(old) != 1:
            sys.exit('print.html: expected block not found')
    src = src.replace(OLD_REC, NEW_REC, 1).replace(OLD_BADGE, NEW_BADGE, 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: badge shows the image count for an images-only batch')


if __name__ == '__main__':
    main()
