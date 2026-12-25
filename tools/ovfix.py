# -*- coding: utf-8 -*-
"""print.html: post the upload as form fields, which is what the Apps Script doPost reads.

Idempotent: skipped when the form-encoded version is already in place.
"""
import sys

TARGET = 'print.html'

OLD = """      fetch(WA_UPLOAD, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body: JSON.stringify({secret:WA_UPLOAD_SECRET, name:file.name, mime:'application/pdf', data:b64, caption:waCaption(grp)})})"""

NEW = """      var form = new URLSearchParams();
      form.set('secret', WA_UPLOAD_SECRET);
      form.set('name', file.name);
      form.set('mime', 'application/pdf');
      form.set('data', b64);
      fetch(WA_UPLOAD, {method:'POST', body: form})"""


def main():
    src = open(TARGET, encoding='utf-8').read()
    before = len(src.encode('utf-8'))
    if 'form.set(' in src and 'URLSearchParams' in src:
        print('already form-encoded')
        return 0
    assert OLD in src, 'upload fetch anchor missing'
    src = src.replace(OLD, NEW, 1)
    assert 'function waUploadFile' in src and 'function waShare' in src
    assert sum(1 for l in src.split('\n') if l.startswith('<html')) == 1, 'print.html must hold one document'
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes, was %d): upload posts form fields' % (TARGET, len(src.encode('utf-8')), before))
    return 0


sys.exit(main())
