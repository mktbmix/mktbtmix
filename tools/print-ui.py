#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: collapsible section 3, smaller previews, darker section tints.

- Section «ثالثا» gets a toggle next to its heading: the words «اضغط هنا» and the
  same drawn down arrow used in the page title. It hides/shows the file cards and
  the arrow flips up while the section is open. Closed by default.
- The preview sheets in the file cards get smaller, so more than one is visible.
- Section backgrounds get a bit darker and each file card alternates between two
  tints, so a file's previews read as one group and moving to the next file shows.

Nothing else changes: print chain, counter, header line, settings, prices.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

HEAD = 'ثالثا: طريقة طباعة كل ملف بشكل مستقل'

TOG = ('<button type="button" class="sec-tog" aria-expanded="false" aria-controls="fileList">'
       'اضغط هنا '
       '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" '
       'stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'
       '<path d="M12 4v13"/><path d="M6 11l6 6 6-6"/></svg></button>')

CSS = '''
.sec{background:#eef2f7;border-color:#cfd8e3;}
#secCards>h2{flex-wrap:wrap;}
#secCards .sec-tog{margin-inline-start:auto;display:inline-flex;align-items:center;gap:6px;
  background:#e2e8f0;border:1.5px solid #cbd5e1;color:#0f172a;border-radius:99px;
  padding:5px 12px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;}
#secCards .sec-tog svg{color:#16a34a;transition:transform .18s ease;}
#secCards:not(.collapsed) .sec-tog svg{transform:rotate(180deg);}
#secCards.collapsed #fileList{display:none;}
#secCards .files>.file:nth-child(odd){background:#e2e8f0;border-color:#c7d2e0;}
#secCards .files>.file:nth-child(even){background:#eef2f7;border-color:#d3dbe6;}
#secCards .preview>.sheet{width:min(100%,300px);}
@media(max-width:520px){
  #secCards .preview>.sheet{width:82%;padding:4px;}
}
'''

JS = '''
(function(){
  var sec = document.getElementById('secCards');
  if (!sec) return;
  var btn = sec.querySelector('.sec-tog');
  if (!btn) return;
  btn.addEventListener('click', function(){
    var closed = sec.classList.toggle('collapsed');
    btn.setAttribute('aria-expanded', closed ? 'false' : 'true');
  });
})();
'''


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    # clear an earlier run of this patch
    src = re.sub(r'<style id="printui">.*?</style>\s*', '', src, flags=re.S)
    src = re.sub(r'<script id="printui-js">.*?</script>\s*', '', src, flags=re.S)

    # section 3: id + collapsed class + toggle button in the heading
    pat = re.compile(r'<section class="sec"(\s*)>\s*<h2><span class="n">3</span>' + re.escape(HEAD) + r'</h2>')
    m = pat.search(src)
    if not m:
        if 'id="secCards"' not in src:
            sys.exit('print.html: section 3 heading not found')
    else:
        src = src[:m.start()] + (
            '<section class="sec collapsed" id="secCards">'
            '<h2><span class="n">3</span>' + HEAD + TOG + '</h2>'
        ) + src[m.end():]

    block = ('<style id="printui">' + CSS + '</style>\n'
             '<script id="printui-js">' + JS + '</script>\n')
    if '</body>' not in src:
        sys.exit('print.html: </body> not found')
    src = src.replace('</body>', block + '</body>', 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: section 3 toggle, smaller previews, darker sections')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
