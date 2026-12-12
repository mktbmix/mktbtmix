#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Upload progress across the whole batch, not per file.

One bar in the files section, a line «تم تحميل X من N ملف · NN%», and the
percentage weighted by each file's byte size so it climbs smoothly from 1% to
100% as the files are read one after another. It reaches 100% only when every
file of the batch is done, then settles to the «تم تحميل N ملف» line.

Everything else on the page is untouched. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

MARK = '/*uploadbar-v1*/'

NEW_READER = MARK + r'''
function readWithProgress(file){
  return new Promise(function(resolve, reject){
    var fr = new FileReader();
    fr.onprogress = function(e){ if (e && e.lengthComputable) loadTick(file, e.loaded); };
    fr.onload = function(){ resolve(fr.result); };
    fr.onerror = function(){ reject(fr.error || new Error('read failed')); };
    fr.readAsArrayBuffer(file);
  });
}'''

NEW_START = r'''function loadStart(files){
  var arr = Array.prototype.slice.call(files || []);
  if (!arr.length) return;
  if (loadQ.done >= loadQ.total){ loadQ.total = 0; loadQ.done = 0; loadQ.bytes = 0; loadQ.totalBytes = 0; loadQ.curBytes = 0; }
  if (loadQ.hideT){ clearTimeout(loadQ.hideT); loadQ.hideT = null; }
  if (!loadQ.total) loadQ.t0 = Date.now();
  loadQ.total += arr.length;
  arr.forEach(function(f){ loadQ.totalBytes += (f && f.size) || 0; });
  syncProg();
}'''

NEW_TICK = r'''function loadTick(file, loaded){
  loadQ.curBytes = loaded || 0;
  syncProg();
}'''

NEW_END = r'''function loadEnd(file){
  loadQ.done++;
  loadQ.bytes += (file && file.size) || 0;
  loadQ.curBytes = 0;
  syncProg();
}'''

NEW_SYNC = r'''function syncProg(){
  var el = $('#dropProg'), fill = $('#dropProgFill'), txt = $('#dropProgTxt');
  if (!el || !fill) return;
  if (!loadQ.total){
    el.classList.remove('on');
    fill.style.width = '0%';
    if (txt){ txt.textContent = ''; txt.classList.remove('on'); }
    return;
  }
  var done = loadQ.done >= loadQ.total;
  var pct;
  if (done){
    pct = 100;
  } else {
    var bytes = loadQ.bytes + loadQ.curBytes;
    if (loadQ.totalBytes > 0){ pct = Math.round(bytes * 100 / loadQ.totalBytes); }
    else { pct = Math.round((loadQ.done + 0.5) * 100 / loadQ.total); }
    if (pct < 1) pct = 1;
    if (pct > 99) pct = 99;
  }
  fill.style.width = pct + '%';
  el.classList.add('on');
  if (txt){
    txt.textContent = 'تم تحميل ' + Math.min(loadQ.done, loadQ.total) + ' من ' + loadQ.total + ' ملف · ' + pct + '%';
    txt.classList.add('on');
  }
  if (done){
    if (loadQ.hideT) clearTimeout(loadQ.hideT);
    loadQ.hideT = setTimeout(function(){
      el.classList.remove('on');
      fill.style.width = '0%';
      if (txt){ txt.classList.remove('on'); txt.textContent = ''; }
      loadQ.total = 0; loadQ.done = 0; loadQ.bytes = 0; loadQ.totalBytes = 0; loadQ.curBytes = 0;
      loadQ.hideT = null;
    }, 1800);
  }
}'''

CSS = '''
#dropProgTxt{display:none;margin:0 auto 9px;max-width:520px;text-align:center;
  font-size:12px;font-weight:700;color:#0f172a;background:#e2e8f0;border:1.5px solid #cbd5e1;
  border-radius:99px;padding:3px 10px;}
#dropProgTxt.on{display:block;}
'''

PVCSS = """
#secCards .file.updating .preview{position:relative;}
#secCards .file.updating .preview::before{
  content:'';position:absolute;left:0;right:0;top:0;height:4px;border-radius:99px;z-index:2;
  background:linear-gradient(90deg,#e2e8f0 0%,#22c55e 40%,#3dff2f 60%,#e2e8f0 100%);
  background-size:200% 100%;animation:pvbar 1.1s linear infinite;}
@keyframes pvbar{0%{background-position:100% 0}100%{background-position:-100% 0}}
#secCards .file.updating .preview .fhint{color:#0f172a;font-weight:700;}
"""

MARKUP_OLD = '<div class="drop-prog" id="dropProg"><i id="dropProgFill"></i></div>'
MARKUP_NEW = MARKUP_OLD + '\n    <div class="drop-prog-txt" id="dropProgTxt"></div>'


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

    # clear an earlier run
    src = re.sub(r'<style id="upbar">.*?</style>\s*', '', src, flags=re.S)
    src = re.sub(r'<style id="pvbar">.*?</style>\s*', '', src, flags=re.S)
    src = re.sub(r'<div class="drop-prog-txt" id="dropProgTxt"></div>\s*', '', src, count=1)

    # markup + css
    if MARKUP_OLD not in src:
        sys.exit('print.html: progress bar markup not found')
    src = src.replace(MARKUP_OLD, MARKUP_NEW, 1)
    src = src.replace('</body>', '<style id="upbar">' + CSS + '</style>\n'
                                 '<style id="pvbar">' + PVCSS + '</style>\n</body>', 1)

    # drop the spoken ordinals; the numbered badges carry the order
    ord_re = re.compile(r'(<span class="n">\d+</span>)\s*(?:[\u0623\u0627]\u0648\u0644\u0627|\u062b\u0627\u0646\u064a\u0627|\u062b\u0627\u0644\u062b\u0627|\u0631\u0627\u0628\u0639\u0627|\u062e\u0627\u0645\u0633\u0627|\u0633\u0627\u062f\u0633\u0627)\s*:\s*')
    src = ord_re.sub(r'\1 ', src)

    # addFiles: batch start, byte-wise reading, per-file end
    if 'loadStart(arr.length);' in src:
        src = src.replace('loadStart(arr.length);', 'loadStart(arr);', 1)
    old_read = """      return file.arrayBuffer().then(function(buf){
        var task = pdfjsLib.getDocument({ data:new Uint8Array(buf) });
        task.onProgress = function(d){ if (d && d.total) loadTick(Math.min(1, d.loaded / d.total)); };
        return task.promise;"""
    new_read = """      return readWithProgress(file).then(function(buf){
        var task = pdfjsLib.getDocument({ data:new Uint8Array(buf) });
        return task.promise;"""
    if old_read in src:
        src = src.replace(old_read, new_read, 1)
    elif 'readWithProgress(file)' not in src:
        sys.exit('print.html: file reading block not found')
    if 'loadEnd();' in src:
        src = src.replace('loadEnd();', 'loadEnd(file);', 1)

    # the counters themselves
    for name, new in (('loadStart', NEW_START), ('loadTick', NEW_TICK),
                      ('loadEnd', NEW_END), ('syncProg', NEW_SYNC)):
        span = func_span(src, name)
        if not span:
            sys.exit('print.html: %s() not found' % name)
        src = src[:span[0]] + new + src[span[1]:]

    if MARK not in src:
        i = src.find('function loadStart(')
        if i < 0:
            sys.exit('print.html: anchor for the reader helper not found')
        src = src[:i] + NEW_READER + '\n\n' + src[i:]

    # the batch counters live in loadQ; make sure the new fields exist
    if 'loadQ = { total:0, done:0, frac:0, t0:0, hideT:null }' in src:
        src = src.replace('loadQ = { total:0, done:0, frac:0, t0:0, hideT:null }',
                          'loadQ = { total:0, done:0, bytes:0, totalBytes:0, curBytes:0, t0:0, hideT:null }', 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: progress bars + section headings without ordinals')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
