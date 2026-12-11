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
.ovwrap .nm,.ovwrap .fhead .nm,.ovwrap .file .nm,.ovwrap .status .nm{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;word-break:break-word;overflow:visible;text-overflow:clip;display:inline-block;}
</style>
<script id="ovfix-js">
(function(){
  if (document.querySelector('.ovwrap')) return;
  var w = document.createElement('div');
  w.className = 'ovwrap';
  while (document.body.firstChild) w.appendChild(document.body.firstChild);
  document.body.appendChild(w);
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
