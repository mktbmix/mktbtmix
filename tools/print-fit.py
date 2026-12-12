#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: preview sized off the screen height, and a quieter overflow check.

- The preview thumbnail in a file card is sized from the viewport height, so one
  file's card (name + settings + pager + preview + its total) fits a single phone
  screen without scrolling.
- The red diagnostic no longer flags elements that live inside a horizontal
  scroller (the preview strip), since those are wider than the screen on purpose.

Nothing else changes. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_RULE = '#secCards .preview>.sheet{width:82%;padding:4px;}'
NEW_RULE = ('#secCards .preview>.sheet{width:min(60%,calc((28svh - 34px) * .72));padding:4px;}')

OLD_GUARD = """      var cs0 = getComputedStyle(el);
      if (cs0.overflowX !== 'visible') return;         // عناصر بتقص أو بتتمرر مش سبب لمشكلة الصفحة"""
NEW_GUARD = OLD_GUARD + """
      if (inScroller(el)) return;                      // عناصر جوه شريط بيتسحب أفقيًا مش مشكلة صفحة"""

HELPER = """  function inScroller(el){
    var p = el.parentElement;
    while (p && p !== document.body){
      var cs = getComputedStyle(p);
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden') return true;
      p = p.parentElement;
    }
    return false;
  }
"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    if OLD_RULE in src:
        src = src.replace(OLD_RULE, NEW_RULE, 1)
    elif NEW_RULE not in src:
        sys.exit('print.html: preview size rule not found')

    if 'function inScroller(' not in src:
        i = src.find('function diag(){')
        if i < 0:
            sys.exit('print.html: diag() not found')
        src = src[:i] + HELPER + src[i:]

    if NEW_GUARD not in src:
        if OLD_GUARD not in src:
            sys.exit('print.html: diagnostic guard not found')
        src = src.replace(OLD_GUARD, NEW_GUARD, 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: preview sized by screen height, diagnostic ignores scrollers')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
