# -*- coding: utf-8 -*-
"""print.html: point WA_UPLOAD at the shop's deployed Apps Script web app.

Idempotent: skipped when the URL is already set.
"""
import sys

TARGET = 'print.html'
URL = 'https://script.google.com/macros/s/AKfycbwCgVWM-240onReFHs_2R_o7qLTTRDB7238PYTDH8mn5qItOghyQtdCLOs9Ooc86Jgt/exec'
OLD = "var WA_UPLOAD = '';"
NEW = "var WA_UPLOAD = '%s';" % URL


def main():
    src = open(TARGET, encoding='utf-8').read()
    before = len(src.encode('utf-8'))
    if URL in src:
        print('already wired')
        return 0
    assert OLD in src, 'WA_UPLOAD declaration missing'
    src = src.replace(OLD, NEW, 1)
    assert src.count(URL) == 1
    assert 'function waUploadFile' in src and 'function waShare' in src
    assert sum(1 for l in src.split('\n') if l.startswith('<html')) == 1, 'print.html must hold one document'
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes, was %d): WA_UPLOAD wired' % (TARGET, len(src.encode('utf-8')), before))
    return 0


sys.exit(main())
