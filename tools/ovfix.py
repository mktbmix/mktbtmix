# -*- coding: utf-8 -*-
"""Item 7: visible waiting.

- the preview box starts with a «جاري تجهيز المعاينة…» line and counts the pages
  it has drawn
- the WhatsApp button and «بدء الطباعة دفعة واحدة» disable and say «جاري التجهيز…»
  while their job runs, and always get their label back (success or failure)
Idempotent.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'

CARD_OLD = """  h += '<div class="preview"></div>';"""
CARD_NEW = """  h += '<div class="preview"><p class="fhint pvload">\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0639\u0627\u064a\u0646\u0629\u2026</p></div>';"""

PREV_OLD = """    card.classList.add('updating');
    if (!grid.childElementCount){
      var ph = el('p','fhint');
      ph.textContent = '\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0639\u0627\u064a\u0646\u0629\u2026';
      grid.appendChild(ph);
    }"""
PREV_NEW = """    card.classList.add('updating');
    var loadEl = grid.querySelector('.pvload');
    if (!loadEl && !grid.childElementCount){
      loadEl = el('p','fhint pvload');
      loadEl.textContent = '\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0639\u0627\u064a\u0646\u0629\u2026';
      grid.appendChild(loadEl);
    }
    var pvDone = 0;"""

DRAW_OLD = """        return drawSide(cv, side, o).then(function(info){
          if (token !== state.token) return;"""
DRAW_NEW = """        return drawSide(cv, side, o).then(function(info){
          if (token !== state.token) return;
          if (loadEl && loadEl.parentNode){
            pvDone++;
            loadEl.textContent = '\u062c\u0627\u0631\u064a \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0639\u0627\u064a\u0646\u0629\u2026 (' + pvDone + ' \u0645\u0646 ' + cells.length + ')';
          }"""

BUSY_OLD = """function setBusy(b){
  $('#btnDl').disabled = b;
  $('#btnOpen').disabled = b;
  var w = $('#btnWa'); if (w) w.disabled = b;
}"""
BUSY_NEW = """function btnBusy(el, on, label){
  if (!el) return;
  if (on){
    if (el.getAttribute('data-orig') == null) el.setAttribute('data-orig', el.textContent);
    el.disabled = true;
    if (label) el.textContent = label;
  } else {
    el.disabled = false;
    var o = el.getAttribute('data-orig');
    if (o != null){ el.textContent = o; el.removeAttribute('data-orig'); }
  }
}
function setBusy(b){
  $('#btnDl').disabled = b;
  $('#btnOpen').disabled = b;
  btnBusy($('#btnWa'), b, '\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u062c\u0647\u064a\u0632\u2026');
}"""

PSEQ_ON_OLD = """  var btn = $('#pseqPrint');
  if (btn) btn.disabled = true;"""
PSEQ_ON_NEW = """  var btn = $('#pseqPrint');
  btnBusy(btn, true, '\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u062c\u0647\u064a\u0632\u2026');"""

PSEQ_OFF_OLD = """      pseq.busy = false;
      if (btn) btn.disabled = false;"""
PSEQ_OFF_NEW = """      pseq.busy = false;
      btnBusy(btn, false);"""


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'btnBusy' in src:
        print('already patched, nothing to do')
        return 0
    pairs = [(CARD_OLD, CARD_NEW, 2), (PREV_OLD, PREV_NEW, 2), (DRAW_OLD, DRAW_NEW, 2),
             (BUSY_OLD, BUSY_NEW, 2), (PSEQ_ON_OLD, PSEQ_ON_NEW, 1), (PSEQ_OFF_OLD, PSEQ_OFF_NEW, 1)]
    for old, new, want in pairs:
        n = src.count(old)
        assert n == want, 'expected %d copies of %r, found %d' % (want, old[:40], n)
        src = src.replace(old, new)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): visible waiting' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
