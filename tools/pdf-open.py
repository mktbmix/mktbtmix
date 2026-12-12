#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: say why a file did not open, and accept locked PDFs.

The page used to answer every failure with one line, «الملف مش PDF صالح», and it
threw that line away: the card kept its old layout and only the preview showed
«تعذّر فتح الملف». So a customer with a real book got no reason at all.

Now:
- the card shows the actual reason in red (not a PDF, locked with a password,
  damaged, unreadable image);
- a PDF locked with a password asks for the password once and opens;
- a PDF with a broken xref is rebuilt once with pdf-lib and read again, which is
  the usual failure in older school-book files.

Nothing else changes: no size limit, no page limit, no text layer required, so a
normal scanned book still passes exactly as before. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_READ = """      return readWithProgress(file).then(function(buf){
        var task = pdfjsLib.getDocument({ data:new Uint8Array(buf) });
        return task.promise;
      }).then(function(pdf){
        rec.pdf = pdf; rec.pages = pdf.numPages;
      }).catch(function(){
        rec.error = 'الملف مش PDF صالح';
        rec.pages = 0;
      }).then(function(){"""

NEW_READ = """      return readWithProgress(file).then(function(buf){
        return openAsPdf(buf, file);
      }).then(function(pdf){
        rec.pdf = pdf; rec.pages = pdf.numPages;
      }).catch(function(err){
        rec.error = openReason(err);
        rec.pages = 0;
      }).then(function(){"""

TAIL_OLD = """        refresh(); syncCard(rec);"""
TAIL_NEW = """        renderCards(); syncCardsAll(); refresh();"""

HINT_OLD = """      hp.textContent = g.error ? 'تعذّر فتح الملف' : 'مفيش أوجه بالإعداد الحالي';"""
HINT_NEW = """      hp.textContent = g.error ? String(g.error) : 'مفيش أوجه بالإعداد الحالي';"""

HELPERS = r'''/* ---------- what the file really is, and why it did not open ---------- */
function fileHead(bytes, n){
  var out = '', lim = Math.min(n || 1024, bytes.length);
  for (var i=0;i<lim;i++) out += String.fromCharCode(bytes[i]);
  return out;
}
/* الامتداد لوحده مش دليل: بنقرا أول بايتات الملف */
function sniffKind(bytes){
  return (fileHead(bytes, 1024).indexOf('%PDF') >= 0) ? 'pdf' : 'other';
}
/* ملف قديم بنية xref مكسورة: بنعيد بناءه بـ pdf-lib ونقراه تاني */
function repairPdf(bytes){
  return PDFLib.PDFDocument.load(bytes, { ignoreEncryption:true, throwOnInvalidObject:false, updateMetadata:false })
    .then(function(doc){ return doc.save(); })
    .then(function(out){ return new Uint8Array(out); })
    .catch(function(){ return null; });
}
function openAsPdf(buf){
  var bytes = new Uint8Array(buf);
  if (sniffKind(bytes) !== 'pdf') return Promise.reject({ name:'NotPdf' });
  return pdfjsLib.getDocument({ data: bytes }).promise.catch(function(err){
    if (err && err.name === 'PasswordException'){
      var pass = null;
      try { pass = window.prompt('الملف مقفول بكلمة سر. اكتب كلمة المرور:'); } catch(e){}
      if (!pass) throw { name:'NeedPassword' };
      return pdfjsLib.getDocument({ data: bytes, password: pass }).promise;
    }
    return repairPdf(bytes).then(function(fixed){
      if (!fixed) throw err;
      return pdfjsLib.getDocument({ data: fixed }).promise.catch(function(){ throw err; });
    });
  });
}
/* رسالة بتقول السبب الحقيقي بدل «مش PDF صالح» لكل حاجة */
function openReason(err){
  var n = (err && err.name) ? String(err.name) : '';
  if (n === 'NotPdf') return 'الملف مش PDF — ارفع ملف PDF أو صورة JPG/PNG';
  if (n === 'NeedPassword') return 'الملف مقفول بكلمة سر ومحتاج كلمة المرور';
  if (n === 'PasswordException') return 'كلمة المرور غلط — ارفع الملف تاني واكتبها صح';
  if (n === 'InvalidPDFException') return 'الملف تالف أو ناقص — جرّب ترفعه تاني';
  if (n === 'MissingPDFException') return 'الملف فاضي أو ناقص';
  if (err && err.message) return 'مش قادر أفتح الملف: ' + String(err.message).slice(0, 120);
  return 'مش قادر أفتح الملف';
}

'''


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    if 'function openAsPdf(' in src:
        print('print.html: file-open reasons already applied')
    else:
        if src.count(OLD_READ) != 1:
            sys.exit('print.html: addFiles read block not found')
        src = src.replace(OLD_READ, NEW_READ, 1)
        if src.count(TAIL_OLD) != 1:
            sys.exit('print.html: addFiles tail not found')
        src = src.replace(TAIL_OLD, TAIL_NEW, 1)
        if src.count(HINT_OLD) != 1:
            sys.exit('print.html: preview hint not found')
        src = src.replace(HINT_OLD, HINT_NEW, 1)
        anchor = 'function addFiles(fileList){'
        if src.count(anchor) != 1:
            sys.exit('print.html: addFiles not found')
        src = src.replace(anchor, HELPERS + anchor, 1)

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: real file-open reasons, password prompt, xref repair')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
