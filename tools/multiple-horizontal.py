#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""«متعدد» is always horizontal.

Choosing the multiple-pages sizing forces the sheet to landscape and locks the
«اتجاه الورق» control, the same way «كتيب» already does, so the pages are laid
side by side horizontally and never stacked. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

PAIRS = [
    # 1. the plan uses landscape for multiple
    ("    orient: (c.sizing === 'booklet') ? 'landscape' : ((c.orient === 'portrait') ? 'portrait' : 'landscape'),",
     "    orient: (c.sizing === 'booklet' || c.sizing === 'multiple') ? 'landscape' : ((c.orient === 'portrait') ? 'portrait' : 'landscape'),"),
    # 2. a card switching to multiple sets landscape
    ("""    if (val === 'booklet'){ f.cfg.duplex = 'duplex'; f.cfg.orient = 'landscape'; }
    else { f.cfg.orient = 'portrait'; }""",
     """    if (val === 'booklet'){ f.cfg.duplex = 'duplex'; f.cfg.orient = 'landscape'; }
    else if (val === 'multiple'){ f.cfg.orient = 'landscape'; }
    else { f.cfg.orient = 'portrait'; }"""),
    # 3. the bulk sizing switch does the same
    ("  if (key === 'sizing') state.files.forEach(function(f){ f.cfg.orient = (val === 'booklet') ? 'landscape' : 'portrait'; });",
     "  if (key === 'sizing') state.files.forEach(function(f){ f.cfg.orient = (val === 'booklet' || val === 'multiple') ? 'landscape' : 'portrait'; });"),
    # 4. card orient control is locked for multiple
    ("""    if (act === 'orient'){
      seg.classList.toggle('locked', booklet);
      seg.title = booklet ? 'الكتيب بيتطبع أفقي إجباري' : '';
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function(b){ b.disabled = booklet; });
    }""",
     """    if (act === 'orient'){
      var lockCard = booklet || (c.sizing === 'multiple');
      seg.classList.toggle('locked', lockCard);
      seg.title = booklet ? 'الكتيب بيتطبع أفقي إجباري' : (lockCard ? 'المتعدد بيتطبع أفقي إجباري' : '');
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function(b){ b.disabled = lockCard; });
    }"""),
    # 5. bulk orient control is locked too
    ("    if (key === 'orient' && bulkCommon('sizing') === 'booklet') cur = 'landscape';",
     "    if (key === 'orient' && (bulkCommon('sizing') === 'booklet' || bulkCommon('sizing') === 'multiple')) cur = 'landscape';"),
    ("""    if (key === 'orient'){
      var lockO = (bulkCommon('sizing') === 'booklet');""",
     """    if (key === 'orient'){
      var lockO = (bulkCommon('sizing') === 'booklet' || bulkCommon('sizing') === 'multiple');"""),
    ("      if (lockO) seg.title = 'الكتيب بيتطبع أفقي إجباري';",
     "      if (lockO) seg.title = (bulkCommon('sizing') === 'booklet') ? 'الكتيب بيتطبع أفقي إجباري' : 'المتعدد بيتطبع أفقي إجباري';"),
]


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src
    missing = []
    for old, new in PAIRS:
        if old in src:
            src = src.replace(old, new, 1)
        elif new not in src:
            missing.append(old.strip().splitlines()[0][:60])
    if missing:
        sys.exit('print.html: could not patch: ' + ' | '.join(missing))
    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: متعدد forced horizontal')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
