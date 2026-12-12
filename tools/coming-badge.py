#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""A second green badge in the files section: how many files are still coming.

Next to «تم تحميل …» sits «جاي تحميل N ملف» for the files of the current batch
that have not finished yet. It updates as each file lands and clears when the
batch is done. The progress bar behaviour is unchanged. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_EL = '<div class="drop-loaded" id="dropLoaded"></div>'
NEW_EL = ('<div class="drop-row">'
          '<div class="drop-loaded" id="dropLoaded"></div>'
          '<div class="drop-loaded" id="dropComing"></div>'
          '</div>')

CSS = '''
.drop-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:0 auto 7px;}
.drop-row .drop-loaded{margin:0;}
'''

NEW_SYNC = r'''function syncLoaded(){
  var el = $('#dropLoaded'), com = $('#dropComing');
  if (el){
    var total = state.files.length;
    if (!total){
      el.textContent = '';
      el.classList.remove('on');
    } else {
      var ok = state.files.filter(function(f){ return !f.error; }).length;
      var bad = total - ok;
      var t = ok ? ('تم تحميل ' + arPl(ok, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')) : 'مفيش ملف اتقرأ';
      if (bad) t += ' · ' + bad + ' مش صالح';
      el.textContent = t;
      el.classList.add('on');
    }
  }
  if (com){
    var pend = (loadQ.total > loadQ.done) ? (loadQ.total - loadQ.done) : 0;
    if (pend){
      com.textContent = 'جاي تحميل ' + arPl(pend, 'ملف واحد', 'ملفين', 'ملفات', 'ملف');
      com.classList.add('on');
    } else {
      com.textContent = '';
      com.classList.remove('on');
    }
  }
}'''


def func_span(src, name):
    i = src.find('function ' + name + '(')
    if i < 0:
        return None
    j = src.find('{', i)
    depth = 0
    k = j
    while k < len(src):
        c = src[k]
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return (i, k + 1)
        k += 1
    return None


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    src = re.sub(r'<style id="comingbar">.*?</style>\s*', '', src, flags=re.S)

    if OLD_EL in src:
        src = src.replace(OLD_EL, NEW_EL, 1)
    elif 'id="dropComing"' not in src:
        sys.exit('print.html: loaded badge not found')

    src = src.replace('</body>', '<style id="comingbar">' + CSS + '</style>\n</body>', 1)

    span = func_span(src, 'syncLoaded')
    if not span:
        sys.exit('print.html: syncLoaded() not found')
    src = src[:span[0]] + NEW_SYNC + src[span[1]:]

    # keep the coming badge in step with the batch counters
    src = src.replace("""  arr.forEach(function(f){ loadQ.totalBytes += (f && f.size) || 0; });
  syncProg();""", """  arr.forEach(function(f){ loadQ.totalBytes += (f && f.size) || 0; });
  syncProg();
  syncLoaded();""", 1)
    src = src.replace("""  loadQ.curBytes = 0;
  syncProg();
}""", """  loadQ.curBytes = 0;
  syncProg();
  syncLoaded();
}""", 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: coming-files badge next to the loaded badge')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
