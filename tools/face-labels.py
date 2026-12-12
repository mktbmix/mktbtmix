#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Face-and-back preview labels: وجه 1 / ظهر 1 / وجه 2 / ظهر 2 …

In duplex mode each page of a sheet is labelled by its face: the front of sheet N
is «وجه N» and the back is «ظهر N». Single-sided keeps «وجه N» as it was.
Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

HELPER = '''/* اسم الوجه في المعاينة: وجه وظهر بيتبادلوا على نفس الورقة */
function faceName(side, cfg){
  if (cfg && cfg.duplex !== 'simplex' && side && side.kind === 'side'){
    var n = Math.ceil(side.sheet / 2);
    return ((side.sheet % 2) ? 'وجه ' : 'ظهر ') + n;
  }
  return 'وجه ' + side.sheet;
}

'''

OLD_CAP = "      cap.textContent = (side.kind === 'side') ? ('وجه ' + side.sheet + (side.pad ? ' — فاضي' : '')) : ('الورقة ' + side.sheet + ' — ' + side.label);"
NEW_CAP = "      cap.textContent = (side.kind === 'side') ? (faceName(side, g.cfg) + (side.pad ? ' — فاضي' : '')) : ('الورقة ' + side.sheet + ' — ' + side.label);"

OLD_POS = "        if (side.kind === 'side') return { pos:'وجه ' + side.sheet + ' من ' + g.sides.length, face:(side.pad ? ' — فاضي' : '') };"
NEW_POS = ("        if (side.kind === 'side'){\n"
           "          var duplex = (g.cfg.duplex !== 'simplex');\n"
           "          var total = duplex ? Math.ceil(g.sides.length / 2) : g.sides.length;\n"
           "          return { pos: faceName(side, g.cfg) + ' من ' + total, face:(side.pad ? ' — فاضي' : '') };\n"
           "        }")


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    if 'function faceName(' not in src:
        i = src.find('function renderPreview(')
        if i < 0:
            sys.exit('print.html: renderPreview() not found')
        src = src[:i] + HELPER + src[i:]

    if OLD_CAP in src:
        src = src.replace(OLD_CAP, NEW_CAP, 1)
    elif NEW_CAP not in src:
        sys.exit('print.html: preview caption line not found')

    if OLD_POS in src:
        src = src.replace(OLD_POS, NEW_POS, 1)
    elif 'faceName(side, g.cfg) + \' من \'' not in src:
        sys.exit('print.html: pager label line not found')

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: duplex preview labels وجه/ظهر')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
