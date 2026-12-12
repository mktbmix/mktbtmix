#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Containment fix + overflow diagnostic for print.html.
Idempotent: the block is replaced between its own markers."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

BLOCK = """<!--ovfix-start-->
<style id="ovfix-css">
html,body{width:100%;max-width:100%;overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%;}
.ovwrap{display:flex;flex:1 1 100%;flex-direction:column;align-items:center;width:100%;max-width:100vw;min-width:0;overflow-x:hidden;position:relative;}
.ovwrap *{min-width:0;}
.ovwrap .file,.ovwrap .pcard,.ovwrap .preview,.ovwrap .status,.ovwrap .fails,.ovwrap .mergenote{max-width:100%;box-sizing:border-box;}
.ovwrap .preview{width:100%;max-width:100%;contain:paint;overflow-x:auto;}
.ovwrap .preview canvas,.ovwrap .preview img,.ovwrap .preview iframe{width:100%!important;max-width:100%!important;height:auto;}
.ovwrap .seg button,.ovwrap .seg button.on,.ovwrap .seg button.off{min-width:0;max-width:100%;white-space:normal!important;overflow-wrap:anywhere;word-break:break-word;padding-left:4px!important;padding-right:4px!important;font-size:11px;line-height:1.25;}
.ovwrap .pseq-count{margin:8px auto 2px;max-width:100%;box-sizing:border-box;}
.ovwrap .status,.ovwrap .status *,.ovwrap .mergenote,.ovwrap .mergenote *,.ovwrap .wnote,.ovwrap .fails,.ovwrap .fails *,.ovwrap .hint,.ovwrap .pcard,.ovwrap .pcard *{white-space:normal!important;overflow-wrap:anywhere!important;word-break:break-word!important;min-width:0!important;max-width:100%!important;}
.ovwrap .nm,.ovwrap .fhead .nm,.ovwrap .file .nm,.ovwrap .status .nm{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;word-break:break-word;overflow:visible;text-overflow:clip;display:inline-block;}
</style>
<script id="ovfix-js">
(function(){
  if (document.querySelector('.ovwrap')) return;
  var w = document.createElement('div');
  w.className = 'ovwrap';
  while (document.body.firstChild) w.appendChild(document.body.firstChild);
  document.body.appendChild(w);

  /* تنبيه عائم: بيظهر بس لو فيه عنصر فعلاً أعرض من مكانه، ومش بيزق المحتوى */
  var box = document.createElement('div');
  box.id = 'ovdiag';
  box.setAttribute('dir', 'rtl');
  box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:none;' +
    'max-height:45vh;overflow:auto;white-space:pre-wrap;word-break:break-word;' +
    'font:11px/1.6 monospace;text-align:right;background:#fff7ed;color:#dc2626;' +
    'border-top:1.5px solid #dc2626;padding:8px 10px 10px;box-sizing:border-box;';
  var close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.style.cssText = 'position:absolute;top:2px;left:4px;background:none;border:0;color:#dc2626;font-size:18px;line-height:1;padding:2px 6px;';
  close.onclick = function(){ box.style.display = 'none'; };
  var txt = document.createElement('div');
  box.appendChild(close);
  box.appendChild(txt);
  document.body.appendChild(box);

  function diag(){
    var vw = window.innerWidth;
    var sw = document.documentElement.scrollWidth;
    var items = [];
    Array.prototype.forEach.call(document.querySelectorAll('.ovwrap *'), function(el){
      if (el.id === 'ovdiag') return;
      var cs0 = getComputedStyle(el);
      if (cs0.overflowX !== 'visible') return;         // عناصر بتقص أو بتتمرر مش سبب لمشكلة الصفحة
      if (!cs0.display || cs0.display === 'none') return;
      var r = el.getBoundingClientRect();
      if (!r.width) return;
      var over = Math.max(r.right - vw, el.scrollWidth - el.clientWidth);
      if (over > 12) items.push({ el:el, over:over });
    });
    if (!items.length) return null;
    items.sort(function(a,b){ return b.over - a.over; });
    var head = (sw > vw + 1)
      ? ('الصفحة أعرض من الشاشة: ' + sw + 'px من ' + vw + 'px')
      : ('الصفحة مضبوطة (' + sw + 'px) بس فيه عناصر أعرض من مكانها:');
    var lines = items.slice(0,5).map(function(x){
      var el = x.el, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      var cls = (el.className || '').toString().trim().split(/\\s+/).slice(0,2).join('.');
      return el.tagName.toLowerCase() + (cls ? '.' + cls : '') +
             ' | w=' + Math.round(r.width) + ' right=' + Math.round(r.right) +
             ' scrollW=' + el.scrollWidth + ' cssW=' + cs.width + ' minW=' + cs.minWidth;
    });
    return head + '\\n' + lines.join('\\n');
  }

  var last = '';
  function show(){
    var msg = diag();
    if (!msg){ box.style.display = 'none'; last = ''; return; }
    if (msg !== last){ txt.textContent = msg; last = msg; }
    box.style.display = 'block';
  }
  setInterval(show, 2000);
  window.addEventListener('resize', show);
  document.addEventListener('change', show, true);
  show();
})();
</script>
<!--ovfix-end-->"""


def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()
    src = re.sub(r"<style\b[^>]*\bid=[\"']buildstamp[\"'][^>]*>.*?</style>\s*", "\n", src, flags=re.S | re.I)
    src = re.sub(r"<div\b[^>]*\bid=[\"']buildstamp[\"'][^>]*>.*?</div>\s*", "\n", src, flags=re.S | re.I)
    src = re.sub(r"<!--ovfix-start-->.*?<!--ovfix-end-->\n?", "", src, flags=re.S)
    # شيل السطر التعريفي والتنويه الأخضر اللي تحت العنوان
    src = re.sub(r'<p class="sub">.*?</p>\s*', '', src, count=1, flags=re.S)
    src = re.sub(r'<p class="auto-line">.*?</p>\s*', '', src, count=1, flags=re.S)

    k = src.rfind('</body>')
    if k < 0:
        sys.exit('no </body>')
    src = src[:k] + BLOCK + '\n' + src[k:]
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: containment + overflow diagnostic')


if __name__ == '__main__':
    main()
