# -*- coding: utf-8 -*-
"""Item 6: a second progress bar under the WhatsApp button, driven by the same
setProgress(). Idempotent.
"""
import os, re, sys

TARGET = 'print.html'
SRC = 'print.html'

MARK = re.compile(r'(<button class="btn wa" id="btnWa">[^\n]*</button>\n</div>\n)')

OLD_JS = """function setProgress(frac){
  var b = $('#bar');
  if (frac == null){ b.className = 'bar'; b.firstElementChild.style.width = '0%'; return; }
  b.className = 'bar show';
  b.firstElementChild.style.width = Math.round(frac*100) + '%';
}"""

NEW_JS = """function setProgress(frac){
  /* نفس الشريط بيظهر فوق في قسم الملفات وتحت زر واتساب */
  var bars = [document.getElementById('bar'), document.getElementById('barWa')];
  bars.forEach(function(b){
    if (!b) return;
    if (frac == null){ b.className = 'bar'; if (b.firstElementChild) b.firstElementChild.style.width = '0%'; return; }
    b.className = 'bar show';
    if (b.firstElementChild) b.firstElementChild.style.width = Math.round(frac*100) + '%';
  });
}"""


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'barWa' in src:
        print('already patched, nothing to do')
        return 0
    src, n = MARK.subn(lambda m: m.group(1) + '<div class="bar" id="barWa"><i></i></div>\n', src)
    assert n == 2, 'whatsapp button blocks: %d' % n
    assert src.count(OLD_JS) == 2, 'setProgress copies: %d' % src.count(OLD_JS)
    src = src.replace(OLD_JS, NEW_JS)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): second progress bar under the WhatsApp button' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
