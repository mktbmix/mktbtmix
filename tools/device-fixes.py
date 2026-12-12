#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: name the step that failed, and survive older Android Chrome.

Hamdi's phone rejects an image that the desktop browser accepts. The page gave
one line per failure with no detail, so nothing could be told apart. Now:
- every rejection names the step, the file, the MIME type the phone reported,
  the first bytes we saw, and the build stamp, so one screenshot is enough;
- HEIC/HEIF/AVIF (iPhone photos saved as .jpeg) are recognised and answered with
  their own message instead of «مش PDF»;
- Blob.arrayBuffer and canvas.toBlob get fallbacks, so an older Chrome that
  lacks either still works;
- a decode failure inside a photo batch says which photo and why.

Idempotent."""

import io, os, re, sys
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

BUILD = datetime.now(timezone(timedelta(hours=2))).strftime('%Y-%m-%d %H:%M')

OLD_KIND = """function fileKind(file){
  return file.slice(0, 1024).arrayBuffer().then(function(buf){
    var b = new Uint8Array(buf);
    if (sniffImageKind(b)) return 'image';
    if (sniffPdf(b)) return 'pdf';
    if (/^image\\//i.test(file.type || '')) return 'image';
    return 'other';
  }).catch(function(){
    return (/^image\\//i.test(file.type || '') || /\\.(jpe?g|jpeg|jpe|jfif|png|webp|bmp|gif)$/i.test(file.name || '')) ? 'image' : 'other';
  });
}"""

NEW_KIND = """/* آخر تشخيص لكل ملف: بيظهر في الرسالة الحمرا عشان صورة من الموبايل تكفي */
var lastDiag = {};
function hexHead(b){
  var out = [];
  for (var i=0;i<Math.min(12,b.length);i++) out.push(('0'+b[i].toString(16)).slice(-2));
  return out.join(' ');
}
function looksHeic(b){
  if (b.length < 12) return false;
  var tag = String.fromCharCode(b[4],b[5],b[6],b[7]);
  if (tag !== 'ftyp') return false;
  var brand = String.fromCharCode(b[8],b[9],b[10],b[11]).toLowerCase();
  return /^(heic|heix|hevc|hevx|heim|heis|hevm|hevs|mif1|msf1|avif|avis)$/.test(brand);
}
function readHead(file){
  return new Promise(function(res){
    var slice;
    try { slice = file.slice(0, 1024); } catch(e){ res(new Uint8Array(0)); return; }
    if (slice.arrayBuffer){
      slice.arrayBuffer().then(function(buf){ res(new Uint8Array(buf)); }, function(){ frHead(slice, res); });
      return;
    }
    frHead(slice, res);
  });
}
function frHead(blob, res){
  try {
    var fr = new FileReader();
    fr.onload = function(){ res(new Uint8Array(fr.result)); };
    fr.onerror = function(){ res(new Uint8Array(0)); };
    fr.readAsArrayBuffer(blob);
  } catch(e){ res(new Uint8Array(0)); }
}
function fileKind(file){
  var name = String(file.name || ''), type = String(file.type || '');
  var imgExt = /\\.(jpe?g|jpeg|jpe|jfif|png|webp|bmp|gif|heic|heif|avif)$/i.test(name);
  return readHead(file).then(function(b){
    var d = { build:BUILD, name:name, type:(type || 'بدون'), size:(file.size || 0), head:hexHead(b), kind:'' };
    if (looksHeic(b)) { d.kind = 'heic'; lastDiag[name] = d; return 'image'; }
    if (sniffImageKind(b)) { d.kind = 'image'; lastDiag[name] = d; return 'image'; }
    if (sniffPdf(b)) { d.kind = 'pdf'; lastDiag[name] = d; return 'pdf'; }
    if (/^image\\//i.test(type) || imgExt) { d.kind = 'image-guess'; lastDiag[name] = d; return 'image'; }
    d.kind = 'other'; lastDiag[name] = d; return 'other';
  }).catch(function(){
    lastDiag[name] = { build:BUILD, name:name, type:(type || 'بدون'), size:(file.size || 0), head:'?', kind:'error' };
    return (/^image\\//i.test(type) || imgExt) ? 'image' : 'other';
  });
}"""

OLD_REASON = """  if (n === 'NotPdf') return 'الملف مش PDF — ارفع ملف PDF أو صورة JPG/PNG';"""
NEW_REASON = """  if (n === 'NotPdf'){
    var d = (err && err.diag) ? err.diag : null;
    if (!d) return 'الملف مش PDF — ارفع ملف PDF أو صورة JPG/PNG · نسخة ' + BUILD;
    return 'مش PDF ولا صورة معروفة · النوع: ' + d.kind + ' · الموبايل قال: ' + d.type
         + ' · أول بايتات: ' + d.head + ' · ' + Math.round((d.size||0)/1024) + ' كيلو · نسخة ' + BUILD;
  }"""

OLD_PDF_REJECT = """  if (sniffKind(bytes) !== 'pdf') return Promise.reject({ name:'NotPdf' });"""
NEW_PDF_REJECT = """  if (sniffKind(bytes) !== 'pdf'){
    return Promise.reject({ name:'NotPdf', diag:(lastDiag[(arguments[1] && arguments[1].name) || ''] || null) });
  }"""

OLD_IMGEL = """    img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('صورة مش مقروءة')); };"""
NEW_IMGEL = """    img.onerror = function(){
      URL.revokeObjectURL(url);
      var d = lastDiag[String(file.name || '')] || {};
      rej(new Error('الصورة مش مقروءة: ' + (d.kind || '?') + ' · الموبايل قال: ' + (d.type || '?')
        + ' · أول بايتات: ' + (d.head || '?') + ' · نسخة ' + BUILD));
    };"""

OLD_BATCH = """    rec.error = 'تعذّر تحويل الصور';"""
NEW_BATCH = """    rec.error = 'تعذّر تحويل الصور — ' + ((err && err.message) ? err.message : 'خطوة غير معروفة');"""

OLD_TOBLOB = """          return new Promise(function(res){ c.toBlob(function(b){ res(b); }, 'image/jpeg', 0.82); });"""
NEW_TOBLOB = """          return new Promise(function(res){
            if (!c.toBlob){
              try {
                var data = c.toDataURL('image/jpeg', 0.82).split(',')[1];
                var bin = atob(data), arr = new Uint8Array(bin.length);
                for (var q=0;q<bin.length;q++) arr[q] = bin.charCodeAt(q);
                res(new Blob([arr], { type:'image/jpeg' }));
              } catch(e){ res(null); }
              return;
            }
            c.toBlob(function(b){ res(b); }, 'image/jpeg', 0.82);
          });"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if 'function readHead(' in src:
        print('print.html: device diagnostics already applied')
        return
    for old, new in ((OLD_KIND, NEW_KIND), (OLD_REASON, NEW_REASON), (OLD_PDF_REJECT, NEW_PDF_REJECT),
                     (OLD_IMGEL, NEW_IMGEL), (OLD_BATCH, NEW_BATCH), (OLD_TOBLOB, NEW_TOBLOB)):
        if src.count(old) != 1:
            sys.exit('print.html: expected block not found: ' + old[:40])
        src = src.replace(old, new, 1)
    src = src.replace('var lastDiag = {};', "var BUILD = '" + BUILD + "';\nvar lastDiag = {};", 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: step diagnostics and device fallbacks, build ' + BUILD)


if __name__ == '__main__':
    main()
