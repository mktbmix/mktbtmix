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
.ovwrap{display:flex;flex-direction:column;align-items:center;width:100%;max-width:100vw;overflow-x:hidden;position:relative;}
.ovwrap *{min-width:0;}
.ovwrap .file,.ovwrap .pcard,.ovwrap .preview,.ovwrap .status,.ovwrap .fails,.ovwrap .mergenote{max-width:100%;box-sizing:border-box;}
.ovwrap .preview{width:100%;max-width:100%;contain:paint;overflow-x:auto;}
.ovwrap .preview canvas,.ovwrap .preview img,.ovwrap .preview iframe{width:100%!important;max-width:100%!important;height:auto;}
.ovwrap .nm,.ovwrap .fhead .nm,.ovwrap .file .nm{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
</style>
<script id="ovfix-js">
(function(){
  if (document.querySelector('.ovwrap')) return;
  var w = document.createElement('div');
  w.className = 'ovwrap';
  while (document.body.firstChild) w.appendChild(document.body.firstChild);
  document.body.appendChild(w);

  function diag(){
    var vw = window.innerWidth;
    var sw = document.documentElement.scrollWidth;
    var items = [];
    Array.prototype.forEach.call(document.querySelectorAll('body *'), function(el){
      var r = el.getBoundingClientRect();
      var cs0 = getComputedStyle(el);
      if (cs0.overflowX === 'auto' || cs0.overflowX === 'scroll') return;  // شرايط بتتمرر أفقيًا بشكل مقصود
      var over = Math.max(r.right - vw, el.scrollWidth - el.clientWidth);
      if (r.width && over > 4) items.push({ el:el, over:over });
    });
    items.sort(function(a,b){ return b.over - a.over; });
    if (!items.length) return null;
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

  var box = document.createElement('div');
  box.id = 'ovdiag';
  box.style.cssText = 'direction:rtl;text-align:right;white-space:pre-wrap;word-break:break-word;font:11px/1.6 monospace;background:#fff7ed;color:#dc2626;border:1.5px solid #dc2626;border-radius:10px;padding:8px;margin:10px 10px 20px;max-width:100%;box-sizing:border-box;';
  box.hidden = true;
  w.appendChild(box);

  var last = '';
  function show(){
    var msg = diag();
    if (!msg){ if (!box.hidden){ box.hidden = true; box.textContent = ''; last = ''; } return; }
    if (msg !== last){ box.textContent = msg; last = msg; }
    box.hidden = false;
  }
  setInterval(show, 1500);
  window.addEventListener('resize', show);
  document.addEventListener('change', show, true);
  document.addEventListener('click', show, true);
  show();
})();
</script>
<!--ovfix-end-->"""


def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()
    src = re.sub(r"<!--ovfix-start-->.*?<!--ovfix-end-->\n?", "", src, flags=re.S)
    k = src.rfind('</body>')
    if k < 0:
        sys.exit('no </body>')
    src = src[:k] + BLOCK + '\n' + src[k:]
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: containment + overflow diagnostic')


if __name__ == '__main__':
    main()
