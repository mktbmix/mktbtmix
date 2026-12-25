# -*- coding: utf-8 -*-
"""print.html: load pdf.js and pdf-lib on demand instead of blocking the first paint.

Idempotent: every step is skipped when its result is already in the file.
"""
import sys

TARGET = 'print.html'

TAGS_OLD = """<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"></script>"""

LOADER = """<script>
/* مكتبات الملفات بتتحمل أول ما يحتاجها المستخدم، مش وقت فتح الصفحة */
var __pdfLibs = null;
function loadPdfLibs(){
  if (typeof pdfjsLib !== 'undefined' && typeof PDFLib !== 'undefined') return Promise.resolve(true);
  if (__pdfLibs) return __pdfLibs;
  function one(src){
    return new Promise(function(res, rej){
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function(){ res(true); };
      s.onerror = function(){ rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  __pdfLibs = Promise.all([
    one('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js'),
    one('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js')
  ]).then(function(){
    try {
      if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions){
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      }
    } catch(e){}
    return true;
  }).catch(function(e){ __pdfLibs = null; throw e; });
  return __pdfLibs;
}
/* تحميل هادي بعد ما الصفحة تظهر، عشان أول ملف يبقى جاهز على طول */
window.addEventListener('load', function(){
  setTimeout(function(){ try { loadPdfLibs(); } catch(e){} }, 1200);
});
</script>"""

ADD_OLD = "function addPicked(list){"
ADD_NEW = """function addPicked(list){
  if (typeof pdfjsLib === 'undefined' || typeof PDFLib === 'undefined'){
    setStatus('info', 'جاري تحميل أدوات الملفات…');
    return loadPdfLibs().then(function(){
      setStatus(null);
      return addPickedNow(list);
    }, function(){
      setStatus('err', 'تعذّر تحميل مكتبات المعالجة. اتأكد من الاتصال بالإنترنت وجرّب تاني.');
      throw new Error('libs');
    });
  }
  return addPickedNow(list);
}
function addPickedNow(list){"""

GUARD_OLD = """  if (typeof pdfjsLib === 'undefined' || typeof PDFLib === 'undefined'){
    setStatus('err', 'تعذّر تحميل مكتبات المعالجة (pdf.js / pdf-lib). تأكد من الاتصال بالإنترنت وأعد تحميل الصفحة.');
    $('#btnDl').disabled = true; $('#btnOpen').disabled = true;
    return;
  }
"""


def main():
    src = open(TARGET, encoding='utf-8').read()
    before = len(src.encode('utf-8'))
    notes = []

    if TAGS_OLD in src:
        src = src.replace(TAGS_OLD, LOADER, 1)
        notes.append('blocking script tags replaced by the on-demand loader')
    elif 'function loadPdfLibs()' in src:
        notes.append('loader already in place')

    if 'function addPickedNow(list){' in src:
        notes.append('addPicked already lazy')
    else:
        assert ADD_OLD in src, 'addPicked anchor missing'
        src = src.replace(ADD_OLD, ADD_NEW, 1)
        notes.append('addPicked waits for the libs')

    if GUARD_OLD in src:
        src = src.replace(GUARD_OLD, '', 1)
        notes.append('boot-time lib guard removed')
    elif "تعذّر تحميل مكتبات المعالجة (pdf.js / pdf-lib)" not in src:
        notes.append('boot guard already gone')

    assert sum(1 for l in src.split('\n') if l.startswith('<html')) == 1, 'print.html must hold one document'
    assert src.count('</html>') == 1, 'unexpected </html> count'
    assert 'function waShare' in src and 'function addPickedNow' in src and 'function loadPdfLibs' in src

    if src == open(TARGET, encoding='utf-8').read():
        print('nothing to change')
        return 0
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes, was %d): %s' % (TARGET, len(src.encode('utf-8')), before, '; '.join(notes)))
    return 0


sys.exit(main())
