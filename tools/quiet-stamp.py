#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print page: drop the «نسخة مقترحة» strip and keep the build stamp quiet.

Hamdi asked for the notice to go, and for the build stamp not to compete with the
header. The strip is removed from print.html; the stamp becomes a small fixed line
in the bottom corner instead of a block near the top.
Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

OLD_CSS = """#buildstamp{max-width:720px;margin:14px auto 4px;text-align:center;font-size:11.5px;color:#94a3b8;letter-spacing:.2px;}"""
NEW_CSS = """#buildstamp{position:fixed;bottom:4px;left:8px;margin:0;padding:0;font-size:9.5px;line-height:1.2;color:#94a3b8;opacity:.55;letter-spacing:.2px;pointer-events:none;z-index:5;}"""


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    # 1) the notice strip and its styles
    src = re.sub(r'<div id="trialbar" role="note">.*?</div>\s*', '', src, flags=re.S)
    src = re.sub(r'<style id="trialbar-css">.*?</style>\s*', '', src, flags=re.S)
    src = re.sub(r'<style id="trialbar-flexfix">.*?</style>\s*', '', src, flags=re.S)
    src = src.replace('body{padding-top:34px;}', '')

    # 2) the stamp, small and out of the way
    if OLD_CSS in src:
        src = src.replace(OLD_CSS, NEW_CSS, 1)
    elif 'id="buildstamp"' in src and NEW_CSS not in src:
        sys.exit('print.html: unexpected buildstamp style')

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: notice removed, build stamp quiet')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
