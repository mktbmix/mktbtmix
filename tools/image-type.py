#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: decide the file type from its bytes, not its extension.

Hamdi's phone saved the page as «... (1).jpeg». The image check only knew .jpg,
.png, .webp and .bmp, so a real JPEG fell through to the PDF reader and the card
said «الملف مش PDF». Now the first bytes decide: JPEG, PNG, WebP, GIF and BMP are
images whatever the file is called, including .jpeg/.jpe/.jfif, uppercase names
and names with no extension. A file that really is neither a PDF nor an image
still gets the clear message. Idempotent."""

import io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_ISIMG = "function isImg(f){ return /^image\\//i.test(f.type || '') || /\\.(jpe?g|png|webp|bmp)$/i.test(f.name || ''); }"
NEW_ISIMG = """/* نوع الملف من بايتاته الأولى، مش من امتداده */
function sniffImageKind(b){
  if (b.length>2 && b[0]===0xFF && b[1]===0xD8) return 'jpg';
  if (b.length>7 && b[0]===0x89 && b[1]===0x50 && b[2]===0x4E && b[3]===0x47) return 'png';
  if (b.length>11 && b[8]===0x57 && b[9]===0x45 && b[10]===0x42 && b[11]===0x50) return 'webp';
  if (b.length>3 && b[0]===0x47 && b[1]===0x49 && b[2]===0x46) return 'gif';
  if (b.length>1 && b[0]===0x42 && b[1]===0x4D) return 'bmp';
  return '';
}
function sniffPdf(b){
  var head = '', lim = Math.min(1024, b.length);
  for (var i=0;i<lim;i++) head += String.fromCharCode(b[i]);
  return head.indexOf('%PDF') >= 0;
}
function fileKind(file){
  return file.slice(0, 1024).arrayBuffer().then(function(buf){
    var b = new Uint8Array(buf);
    if (sniffImageKind(b)) return 'image';
    if (sniffPdf(b)) return 'pdf';
    if (/^image\\//i.test(file.type || '')) return 'image';
    return 'other';
  }).catch(function(){
    return (/^image\\//i.test(file.type || '') || /\\.(jpe?g|jpeg|jpe|jfif|png|webp|bmp|gif)$/i.test(file.name || '')) ? 'image' : 'other';
  });
}
function isImg(f){ return /^image\\//i.test(f.type || '') || /\\.(jpe?g|jpeg|jpe|jfif|png|webp|bmp|gif)$/i.test(f.name || ''); }"""

OLD_PICK = """function addPicked(list){
  var arr = Array.prototype.slice.call(list || []);
  if (!arr.length) return Promise.resolve();
  var pdfs = [], imgs = [];
  arr.forEach(function(f){ (isImg(f) ? imgs : pdfs).push(f); });
  var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();
  if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });
  return chain;
}"""
NEW_PICK = """function addPicked(list){
  var arr = Array.prototype.slice.call(list || []);
  if (!arr.length) return Promise.resolve();
  return Promise.all(arr.map(fileKind)).then(function(kinds){
    var pdfs = [], imgs = [];
    arr.forEach(function(f, i){ (kinds[i] === 'image' ? imgs : pdfs).push(f); });
    var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();
    if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });
    return chain;
  });
}"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    if 'function fileKind(' in src:
        print('print.html: byte-based file type already applied')
        return
    for old in (OLD_ISIMG, OLD_PICK):
        if src.count(old) != 1:
            sys.exit('print.html: expected block not found')
    src = src.replace(OLD_ISIMG, NEW_ISIMG, 1)
    src = src.replace(OLD_PICK, NEW_PICK, 1)
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: file type decided by bytes, .jpeg and friends accepted')


if __name__ == '__main__':
    main()
